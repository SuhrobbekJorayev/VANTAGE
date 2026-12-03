"""Real local HTTP test for the Render/Instatus health endpoint."""

from __future__ import annotations

import unittest
import urllib.request

from health_server import start_health_server


class HealthServerTests(unittest.TestCase):
    def test_health_endpoint_returns_ok(self):
        server = start_health_server(0)
        port = server.server_address[1]
        try:
            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/health", timeout=5
            ) as response:
                self.assertEqual(response.status, 200)
                self.assertEqual(response.read(), b"ok")

            with urllib.request.urlopen(
                f"http://127.0.0.1:{port}/", timeout=5
            ) as response:
                self.assertEqual(response.status, 200)
        finally:
            server.shutdown()
            server.server_close()
