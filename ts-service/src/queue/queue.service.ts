import { randomUUID } from 'crypto';

import { Injectable, Logger } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';

export interface EnqueuedJob<TPayload = unknown> {
  id: string;
  name: string;
  payload: TPayload;
  enqueuedAt: string;
}

export type JobProcessor<TPayload = unknown> = (
  job: Job<TPayload>,
) => Promise<void>;

@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);
  private readonly queues = new Map<string, Queue>();
  private readonly workers = new Map<string, Worker>();

  private getRedisConnection() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    const url = new URL(redisUrl);
    return {
      host: url.hostname,
      port: Number(url.port) || 6379,
    };
  }

  private getOrCreateQueue(queueName: string): Queue {
    let queue = this.queues.get(queueName);
    if (!queue) {
      queue = new Queue(queueName, {
        connection: this.getRedisConnection(),
      });
      this.queues.set(queueName, queue);
    }
    return queue;
  }

  async enqueue<TPayload>(
    name: string,
    payload: TPayload,
    queueName = 'default',
  ): Promise<EnqueuedJob<TPayload>> {
    const queue = this.getOrCreateQueue(queueName);
    const jobId = randomUUID();

    await queue.add(name, payload, { jobId });

    this.logger.log(`Enqueued job ${jobId} (${name}) to queue ${queueName}`);

    return {
      id: jobId,
      name,
      payload,
      enqueuedAt: new Date().toISOString(),
    };
  }

  registerWorker<TPayload>(
    queueName: string,
    processor: JobProcessor<TPayload>,
  ): void {
    if (this.workers.has(queueName)) {
      return;
    }

    const worker = new Worker<TPayload>(
      queueName,
      async (job: Job<TPayload>) => {
        this.logger.log(`Processing job ${job.id} (${job.name}) from ${queueName}`);
        await processor(job);
        this.logger.log(`Completed job ${job.id} (${job.name})`);
      },
      { connection: this.getRedisConnection() },
    );

    worker.on('failed', (job, error) => {
      this.logger.error(
        `Job ${job?.id} (${job?.name}) failed: ${error.message}`,
      );
    });

    this.workers.set(queueName, worker);
    this.logger.log(`Registered worker for queue: ${queueName}`);
  }

  async onModuleDestroy(): Promise<void> {
    for (const [name, worker] of this.workers) {
      await worker.close();
      this.logger.log(`Closed worker for queue: ${name}`);
    }
    for (const [name, queue] of this.queues) {
      await queue.close();
      this.logger.log(`Closed queue: ${name}`);
    }
  }
}
