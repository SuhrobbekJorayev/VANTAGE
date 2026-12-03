"""Minimal HTTP health endpoint for Render and Instatus.

The bot uses long polling, so it does not otherwise bind a port.  Render Web
Services expect a listening port; this tiny stdlib server keeps the service
healthy and gives Instatus a URL to monitor.  It runs in a daemon thread and
never touches the asyncio event loop.
"""

from __future__ import annotations

import logging
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

logger = logging.getLogger(__name__)

HEALTH_PATHS = frozenset({"/", "/health", "/healthz"})


class _HealthHandler(BaseHTTPRequestHandler):
    server_version = "VantageBotHealth/1.0"

    def _respond(self, include_body: bool) -> None:
        path = self.path.split("?", 1)[0]
        if path not in HEALTH_PATHS:
            self.send_error(404)
            return

        body = b"ok"
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if include_body:
            self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802 - stdlib naming
        self._respond(include_body=True)

    def do_HEAD(self) -> None:  # noqa: N802 - stdlib naming
        self._respond(include_body=False)

    def log_message(self, format: str, *args: object) -> None:
        logger.debug("%s - %s", self.address_string(), format % args)


def start_health_server(port: int) -> ThreadingHTTPServer:
    """Bind ``0.0.0.0:port`` and serve health checks in a daemon thread."""
    server = ThreadingHTTPServer(("0.0.0.0", port), _HealthHandler)
    thread = threading.Thread(
        target=server.serve_forever,
        name="vantage-bot-health",
        daemon=True,
    )
    thread.start()
    return server
