class BriefingNotFoundError(Exception):
    """Raised when a briefing cannot be found by its ID."""

    def __init__(self, briefing_id: int) -> None:
        self.briefing_id = briefing_id
        super().__init__(f"Briefing with id {briefing_id} not found")
