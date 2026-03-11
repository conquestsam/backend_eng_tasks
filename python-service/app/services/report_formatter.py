from pathlib import Path

from jinja2 import Environment, FileSystemLoader

from app.models.briefing import Briefing

_TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "templates"
_env = Environment(loader=FileSystemLoader(str(_TEMPLATE_DIR)), autoescape=True)


def render_briefing_html(briefing: Briefing) -> str:
    """Render a briefing as a styled HTML report."""
    template = _env.get_template("briefing_report.html")
    return template.render(briefing=briefing)
