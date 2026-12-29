"""Unit and integration tests for KCQ Pro Hub (alerts, SSRF guard, sync, calendar, MCP)."""
from __future__ import annotations

import json
import pathlib
import tempfile
import threading
import unittest
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import kcq_hub

HERE = pathlib.Path(__file__).parent


class FakeConnectorHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):  # noqa: ANN001
        pass

    def do_POST(self):  # noqa: N802
        length = int(self.headers.get("Content-Length") or "0")
        body = json.loads(self.rfile.read(length).decode("utf-8")) if length else {}
        if self.path.endswith("/instruments/search"):
            kw = str(body.get("keyword") or "BTCUSDT").upper()
            payload = {
                "data": {
                    "items": [
                        {
                            "id": f"binance:spot:{kw}",
                            "sourceId": "binance",
                            "symbol": kw,
                            "name": f"{kw} Spot",
                            "exchange": "BINANCE",
                            "currency": "USDT",
                            "providerRef": {"market": "spot", "symbol": kw},
                        }
                    ]
                }
            }
        elif self.path.endswith("/bars"):
            if (self.path != "/api/v2/market-data/bars" or body.get("aggregation") != "original"
                    or set(body["instrument"]) != {"id", "providerRef"}
                    or body["instrument"]["providerRef"].get("market") != "spot"):
                self.send_error(400)
                return
            items = [
                {
                    "timestamp": 1764000000000 + idx * 86400000,
                    "open": 50000.0 + idx * 120.0,
                    "high": 50250.0 + idx * 120.0,
                    "low": 49880.0 + idx * 120.0,
                    "close": 50100.0 + idx * 120.0,
                    "volume": 1200.0 + idx * 25.0,
                }
                for idx in range(30)
            ]
            payload = {"data": {"items": items}}
        else:
            payload = {"data": {}}
        raw = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


class KcqHubTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.connector = ThreadingHTTPServer(("127.0.0.1", 0), FakeConnectorHandler)
        self.connector_thread = threading.Thread(target=self.connector.serve_forever, daemon=True)
        self.connector_thread.start()
        cport = self.connector.server_address[1]

        self.store = kcq_hub.HubStore(pathlib.Path(self.tmp.name) / "hub.db")
        self.market = kcq_hub.LocalConnectorClient(
            ports={"gotdx": cport, "binance": cport, "tradingview": cport}
        )
        self.httpd = kcq_hub.HubHTTPServer(
            ("127.0.0.1", 0),
            store=self.store,
            market=self.market,
            resolve_dns=False,
        )
        self.hub_thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.hub_thread.start()
        self.base = f"http://127.0.0.1:{self.httpd.server_address[1]}"

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.connector.shutdown()
        self.connector.server_close()
        self.store.close()
        self.tmp.cleanup()

    def _req(self, method: str, path: str, body: object | None = None) -> tuple[int, dict]:
        raw = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Content-Type": "application/json"} if raw is not None else {}
        req = urllib.request.Request(f"{self.base}{path}", data=raw, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                return resp.status, json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            return exc.code, json.loads(exc.read().decode("utf-8"))

    def test_ssrf_guard_blocks_http_localhost_and_private_ips(self) -> None:
        for unsafe in (
            "http://open.feishu.cn/open-apis/bot/v2/hook/abc",
            "https://localhost/hook",
            "https://127.0.0.1/hook",
            "https://10.0.0.8/hook",
            "https://192.168.1.1/hook",
            "https://169.254.169.254/latest/meta-data",
            "https://open.feishu.cn:8443/hook",
        ):
            ok, _ = kcq_hub.validate_public_https_url(unsafe, resolve_dns=False)
            self.assertFalse(ok, unsafe)
        ok, reason = kcq_hub.validate_public_https_url(
            "https://open.feishu.cn/open-apis/bot/v2/hook/demo1234",
            resolve_dns=False,
        )
        self.assertTrue(ok, reason)

    def test_cloud_workspace_sync_roundtrip(self) -> None:
        status, empty = self._req("GET", "/api/kcq-hub/sync/sync_demo_01")
        self.assertEqual(status, 200)
        self.assertIsNone(empty["data"])

        snapshot = {
            "tabs": [{"id": "default", "symbol": "600519", "source": "gotdx"}],
            "watchlist": ["600519", "BTCUSDT", "NVDA"],
            "drawingsBySymbol": {"600519": [{"id": "d1", "kind": "horizontal-line"}]},
        }
        status, saved = self._req(
            "PUT",
            "/api/kcq-hub/sync/sync_demo_01",
            {"snapshot": snapshot, "deviceLabel": "MacBook Pro"},
        )
        self.assertEqual(status, 200)
        self.assertGreater(saved["data"]["updatedAt"], 0)

        status, loaded = self._req("GET", "/api/kcq-hub/sync/sync_demo_01")
        self.assertEqual(status, 200)
        self.assertEqual(loaded["data"]["snapshot"]["watchlist"], ["600519", "BTCUSDT", "NVDA"])
        self.assertEqual(loaded["data"]["deviceLabel"], "MacBook Pro")

    def test_cloud_alerts_lifecycle_and_daemon_trigger(self) -> None:
        status, created = self._req(
            "POST",
            "/api/kcq-hub/alerts",
            {
                "scope": "trader_sync_888",
                "symbol": "BTCUSDT",
                "source": "binance",
                "condition": "price_above",
                "threshold": 51000,
                "name": "BTC 突破 51k",
                "channel": "browser_only",
            },
        )
        self.assertEqual(status, 201)
        alert_id = created["data"]["id"]

        daemon = kcq_hub.AlertWatcherDaemon(
            store=self.store,
            market=self.market,
            interval_sec=60.0,
            resolve_dns=False,
        )
        triggered = daemon.run_once()
        self.assertEqual(triggered, 1)

        status, listed = self._req("GET", "/api/kcq-hub/alerts?scope=trader_sync_888")
        self.assertEqual(status, 200)
        self.assertEqual(listed["data"]["alerts"][0]["id"], alert_id)
        self.assertEqual(listed["data"]["alerts"][0]["triggerCount"], 1)
        self.assertFalse(listed["data"]["alerts"][0]["enabled"])
        self.assertEqual(len(listed["data"]["deliveries"]), 1)

        status, deleted = self._req("DELETE", f"/api/kcq-hub/alerts/{alert_id}?scope=trader_sync_888")
        self.assertEqual(status, 200)
        self.assertTrue(deleted["ok"])

    def test_financial_calendar_endpoint(self) -> None:
        status, cal = self._req("GET", "/api/kcq-hub/calendar?kind=earnings")
        self.assertEqual(status, 200)
        items = cal["data"]["items"]
        self.assertGreaterEqual(len(items), 2)
        self.assertTrue(all(item["kind"] == "earnings" for item in items))
        self.assertIn("/app?symbol=", items[0]["chartUrl"])

    def test_mcp_streamable_http_protocol_and_tools(self) -> None:
        status, init_resp = self._req(
            "POST",
            "/mcp",
            {
                "jsonrpc": "2.0",
                "id": 1,
                "method": "initialize",
                "params": {"protocolVersion": "2025-03-26", "capabilities": {}},
            },
        )
        self.assertEqual(status, 200)
        self.assertEqual(init_resp["result"]["serverInfo"]["name"], "kcq-superchart-mcp")

        status, tools_resp = self._req(
            "POST",
            "/mcp",
            {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
        )
        self.assertEqual(status, 200)
        tool_names = {t["name"] for t in tools_resp["result"]["tools"]}
        self.assertEqual(
            tool_names,
            {
                "kcq_search_symbols",
                "kcq_get_market_snapshot",
                "kcq_open_superchart",
                "kcq_create_cloud_alert",
            },
        )

        status, snap_resp = self._req(
            "POST",
            "/mcp",
            {
                "jsonrpc": "2.0",
                "id": 3,
                "method": "tools/call",
                "params": {
                    "name": "kcq_get_market_snapshot",
                    "arguments": {"symbol": "BTCUSDT", "period": "D"},
                },
            },
        )
        self.assertEqual(status, 200)
        self.assertFalse(snap_resp["result"]["isError"])
        structured = snap_resp["result"]["structuredContent"]
        self.assertIn("rsi14", structured["indicators"])
        self.assertIn("bollUpper", structured["indicators"])
        self.assertIn("indicators=BOLL%2CMACD%2CRSI", structured["superchartUrl"])


if __name__ == "__main__":
    unittest.main()
