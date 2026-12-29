#!/usr/bin/env python3
"""KCQ Pro Hub: 24/7 Cloud Alert Daemon, Cross-Device Workspace Sync, Financial Calendar, and Official MCP Server.

Runs inside the consolidated KCQ runtime namespace on 127.0.0.1:8084 under kcq-supervisor.py,
reusing local market connectors (:8081 GOTDX, :8082 Binance, :8083 TradingView) and persisting
state in SQLite (/var/lib/kcq/hub/kcq-hub.db). Zero third-party dependencies beyond Python 3.12 stdlib.
"""
from __future__ import annotations

import hashlib
import hmac
import ipaddress
import json
import math
import os
from pathlib import Path
import re
import secrets
import signal
import socket
import sqlite3
import sys
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
import urllib.error
import urllib.parse
import urllib.request

PUBLIC_ORIGIN = os.environ.get("KCQ_PUBLIC_ORIGIN", "https://kcq.nebutra.com").rstrip("/")
SCOPE_RE = re.compile(r"^[A-Za-z0-9_.:-]{4,80}$")
SYNC_KEY_RE = re.compile(r"^[A-Za-z0-9_-]{6,64}$")
MAX_BODY_BYTES = 262_144  # 256 KiB
MAX_ALERTS_PER_SCOPE = 50
MCP_PROTOCOL_VERSION = "2025-03-26"

PERIOD_TO_CANONICAL: dict[str, str] = {
    "1": "1",
    "1m": "1",
    "1min": "1",
    "5": "5",
    "5m": "5",
    "5min": "5",
    "15": "15",
    "15m": "15",
    "15min": "15",
    "30": "30",
    "30m": "30",
    "30min": "30",
    "60": "60",
    "1h": "60",
    "60min": "60",
    "240": "240",
    "4h": "240",
    "D": "D",
    "1D": "D",
    "daily": "D",
    "W": "W",
    "1W": "W",
    "weekly": "W",
    "M": "M",
    "1M": "M",
    "monthly": "M"
}


def now_ms() -> int:
    return int(time.time() * 1000)


class NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise urllib.error.HTTPError(req.full_url, code, "Redirects are disallowed for webhooks", headers, fp)


WEBHOOK_OPENER = urllib.request.build_opener(NoRedirectHandler)


def validate_public_https_url(url: str, resolve_dns: bool = True) -> tuple[bool, str]:
    """Ensure webhook target is a public HTTPS endpoint (strict SSRF guard)."""
    cleaned = url.strip()
    if not cleaned:
        return False, "请填写 Webhook 地址"
    if len(cleaned) > 1024:
        return False, "Webhook 地址过长"
    parsed = urllib.parse.urlparse(cleaned)
    if parsed.scheme != "https":
        return False, "仅支持 https:// 开头的公网 Webhook 地址"
    hostname = parsed.hostname
    if not hostname:
        return False, "Webhook 域名无效"
    try:
        port = parsed.port
    except ValueError:
        return False, "Webhook 端口无效"
    if port not in (None, 443):
        return False, "Webhook 仅允许标准 443 端口"
    lowered = hostname.lower()
    if lowered in {"localhost", "localhost.localdomain"} or lowered.endswith((".local", ".internal", ".localhost")):
        return False, "禁止访问内网或本机地址"
    try:
        literal_ip = ipaddress.ip_address(lowered)
        if (
            literal_ip.is_private
            or literal_ip.is_loopback
            or literal_ip.is_link_local
            or literal_ip.is_multicast
            or literal_ip.is_reserved
            or literal_ip.is_unspecified
        ):
            return False, "禁止访问私有或保留 IP 地址"
    except ValueError:
        pass
    if resolve_dns:
        try:
            infos = socket.getaddrinfo(hostname, port or 443, proto=socket.IPPROTO_TCP)
        except socket.gaierror:
            return False, f"无法解析 Webhook 域名：{hostname}"
        if not infos:
            return False, f"无法解析 Webhook 域名：{hostname}"
        for info in infos:
            addr = info[4][0]
            ip_obj = ipaddress.ip_address(addr)
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
                or ip_obj.is_unspecified
            ):
                return False, "Webhook 域名解析到了内网或保留地址，已拦截"
    return True, ""


def mask_webhook_url(url: str) -> str:
    if not url:
        return ""
    parsed = urllib.parse.urlparse(url)
    if not parsed.scheme or not parsed.netloc:
        return "••••"
    tail = parsed.path[-4:] if len(parsed.path) >= 4 else ""
    return f"{parsed.scheme}://{parsed.netloc}/••••{tail}"


def dispatch_webhook(
    channel: str,
    webhook_url: str,
    webhook_secret: str,
    payload: dict[str, Any],
    resolve_dns: bool = True,
) -> tuple[str, int, str]:
    """Send alert notification to Feishu, WeCom, or signed generic Webhook."""
    if channel == "browser_only" or not webhook_url:
        return "logged", 200, "已写入云端触发日志（网页端实时弹窗）"
    valid, reason = validate_public_https_url(webhook_url, resolve_dns=resolve_dns)
    if not valid:
        return "failed", 0, reason

    title = payload.get("title", "KCQ 盯盘提醒")
    summary = payload.get("summary", "")
    chart_url = payload.get("chartUrl", f"{PUBLIC_ORIGIN}/app")
    headers = {
        "Content-Type": "application/json; charset=utf-8",
        "User-Agent": "KCQ-CloudAlert/1.0",
    }

    if channel == "feishu":
        text = f"【KCQ 盯盘提醒】{title}\n{summary}\n查看实时超级图表：{chart_url}"
        body_obj: dict[str, Any] = {"msg_type": "text", "content": {"text": text}}
        if webhook_secret:
            ts_sec = str(int(time.time()))
            string_to_sign = f"{ts_sec}\n{webhook_secret}"
            digest = hmac.new(string_to_sign.encode("utf-8"), digestmod=hashlib.sha256).digest()
            import base64

            body_obj["timestamp"] = ts_sec
            body_obj["sign"] = base64.b64encode(digest).decode("ascii")
        raw_body = json.dumps(body_obj, ensure_ascii=False).encode("utf-8")
    elif channel == "wecom":
        text = f"【KCQ 盯盘提醒】{title}\n{summary}\n打开图表：{chart_url}"
        raw_body = json.dumps({"msgtype": "text", "text": {"content": text}}, ensure_ascii=False).encode("utf-8")
    else:
        raw_body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        if webhook_secret:
            sig = hmac.new(webhook_secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
            headers["X-KCQ-Signature"] = f"sha256={sig}"

    req = urllib.request.Request(webhook_url, data=raw_body, headers=headers, method="POST")
    try:
        with WEBHOOK_OPENER.open(req, timeout=8) as resp:
            status = int(resp.status)
            resp_text = resp.read(512).decode("utf-8", errors="replace")
            if 200 <= status < 300:
                return "delivered", status, resp_text[:160] or "推送成功"
            return "failed", status, f"HTTP {status}: {resp_text[:140]}"
    except urllib.error.HTTPError as exc:
        detail = exc.read(256).decode("utf-8", errors="replace") if exc.fp else str(exc)
        return "failed", int(exc.code), f"HTTP {exc.code}: {detail[:140]}"
    except Exception as exc:  # noqa: BLE001
        return "failed", 0, f"推送异常：{exc}"


def evaluate_alert_condition(
    condition: str,
    threshold: float,
    price: float,
    prev_close: float | None,
    now_ts: int,
    anchor1_ts: int | None = None,
    anchor1_price: float | None = None,
    anchor2_ts: int | None = None,
    anchor2_price: float | None = None,
) -> tuple[bool, str]:
    if condition == "price_above":
        hit = price >= threshold
        return hit, f"最新价 {price:.4g} 已触及/突破目标上限 {threshold:.4g}"
    if condition == "price_below":
        hit = price <= threshold
        return hit, f"最新价 {price:.4g} 已触及/跌破目标下限 {threshold:.4g}"
    if condition in ("pct_up", "pct_down"):
        if not prev_close or prev_close <= 0:
            return False, ""
        pct = ((price - prev_close) / prev_close) * 100.0
        if condition == "pct_up":
            return pct >= abs(threshold), f"当日涨幅 {pct:+.2f}% 已达到 +{abs(threshold):.2f}%（现价 {price:.4g}）"
        return pct <= -abs(threshold), f"当日跌幅 {pct:+.2f}% 已达到 -{abs(threshold):.2f}%（现价 {price:.4g}）"
    if condition in ("trendline_break_up", "trendline_break_down"):
        if (
            anchor1_ts is None
            or anchor2_ts is None
            or anchor1_price is None
            or anchor2_price is None
            or anchor2_ts == anchor1_ts
        ):
            return False, ""
        slope = (anchor2_price - anchor1_price) / float(anchor2_ts - anchor1_ts)
        line_price = anchor1_price + slope * float(now_ts - anchor1_ts)
        if not math.isfinite(line_price) or line_price <= 0:
            return False, ""
        if condition == "trendline_break_up":
            return price >= line_price, f"最新价 {price:.4g} 向上突破画线趋势位 {line_price:.4g}"
        return price <= line_price, f"最新价 {price:.4g} 向下跌破画线支撑位 {line_price:.4g}"
    return False, ""


def compute_technical_summary(bars: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute MA20, EMA9, EMA21, Bollinger(20,2), RSI(14), and MACD(12,26,9) from OHLCV bars."""
    if not bars:
        return {}
    closes = [float(b["close"]) for b in bars]
    highs = [float(b["high"]) for b in bars]
    lows = [float(b["low"]) for b in bars]
    volumes = [float(b.get("volume") or 0.0) for b in bars]
    last = closes[-1]
    prev = closes[-2] if len(closes) >= 2 else last
    change_pct = ((last - prev) / prev * 100.0) if prev > 0 else 0.0

    def ema_series(vals: list[float], span: int) -> list[float]:
        k = 2.0 / (span + 1.0)
        out = [vals[0]]
        for v in vals[1:]:
            out.append(v * k + out[-1] * (1.0 - k))
        return out

    ma20 = sum(closes[-20:]) / min(len(closes), 20)
    ema9 = ema_series(closes, 9)[-1]
    ema21 = ema_series(closes, 21)[-1]

    window20 = closes[-20:]
    mean20 = sum(window20) / len(window20)
    variance20 = sum((x - mean20) ** 2 for x in window20) / len(window20)
    std20 = math.sqrt(variance20)
    boll_upper = mean20 + 2.0 * std20
    boll_lower = mean20 - 2.0 * std20

    # Wilder RSI(14)
    rsi14 = 50.0
    if len(closes) >= 2:
        period = min(14, len(closes) - 1)
        gains = []
        losses = []
        for idx in range(1, len(closes)):
            diff = closes[idx] - closes[idx - 1]
            gains.append(max(diff, 0.0))
            losses.append(max(-diff, 0.0))
        avg_gain = sum(gains[:period]) / period
        avg_loss = sum(losses[:period]) / period
        for idx in range(period, len(gains)):
            avg_gain = (avg_gain * (period - 1) + gains[idx]) / period
            avg_loss = (avg_loss * (period - 1) + losses[idx]) / period
        if avg_loss == 0:
            rsi14 = 100.0 if avg_gain > 0 else 50.0
        else:
            rs = avg_gain / avg_loss
            rsi14 = 100.0 - (100.0 / (1.0 + rs))

    ema12_arr = ema_series(closes, 12)
    ema26_arr = ema_series(closes, 26)
    dif_arr = [a - b for a, b in zip(ema12_arr, ema26_arr)]
    dea_arr = ema_series(dif_arr, 9)
    macd_dif = dif_arr[-1]
    macd_dea = dea_arr[-1]
    macd_hist = (macd_dif - macd_dea) * 2.0

    lookback_h = max(highs[-20:])
    lookback_l = min(lows[-20:])
    avg_vol = sum(volumes[-20:]) / max(1, len(volumes[-20:]))
    vol_ratio = (volumes[-1] / avg_vol) if avg_vol > 0 else 1.0

    bias = "偏多震荡"
    if last > ma20 and ema9 > ema21 and rsi14 >= 52:
        bias = "多头趋势"
    elif last < ma20 and ema9 < ema21 and rsi14 <= 48:
        bias = "空头承压"

    return {
        "latestClose": round(last, 4),
        "prevClose": round(prev, 4),
        "changePct": round(change_pct, 2),
        "ma20": round(ma20, 4),
        "ema9": round(ema9, 4),
        "ema21": round(ema21, 4),
        "bollUpper": round(boll_upper, 4),
        "bollMid": round(mean20, 4),
        "bollLower": round(boll_lower, 4),
        "rsi14": round(rsi14, 2),
        "macdDif": round(macd_dif, 4),
        "macdDea": round(macd_dea, 4),
        "macdHist": round(macd_hist, 4),
        "high20": round(lookback_h, 4),
        "low20": round(lookback_l, 4),
        "volumeRatio": round(vol_ratio, 2),
        "regime": bias,
    }


def infer_source_for_symbol(symbol: str, source: str | None = None) -> tuple[str, str]:
    sym = symbol.strip().upper()
    if source in ("gotdx", "binance", "tradingview"):
        if source == "binance":
            return "binance", "BINANCE"
        if source == "gotdx":
            exch = "SH" if sym.startswith(("6", "5", "9")) else "SZ"
            return "gotdx", exch
        return "tradingview", "NASDAQ"
    if sym.endswith(("USDT", "USDC", "BTC", "ETH")) and len(sym) >= 6:
        return "binance", "BINANCE"
    if sym.isdigit() and len(sym) == 6:
        return "gotdx", ("SH" if sym.startswith(("6", "5", "9")) else "SZ")
    return "tradingview", "NASDAQ"


class LocalConnectorClient:
    """Queries local loopback market connectors (:8081 GOTDX, :8082 Binance, :8083 TradingView)."""

    def __init__(self, ports: dict[str, int] | None = None) -> None:
        self.ports = ports or {
            "gotdx": int(os.environ.get("TDX_PORT", "8081")),
            "binance": int(os.environ.get("BINANCE_PORT", "8082")),
            "tradingview": int(os.environ.get("PYTHON_PORT", "8083")),
        }
        self._instrument_cache: dict[tuple[str, str], dict[str, Any]] = {}
        self._lock = threading.Lock()

    def _post_json(self, source: str, path: str, body: dict[str, Any], timeout: float = 10.0) -> dict[str, Any]:
        port = self.ports[source]
        url = f"http://127.0.0.1:{port}{path}"
        raw = json.dumps(body).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=raw,
            headers={"Content-Type": "application/json", "Accept": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def search(self, keyword: str, source: str | None = None, limit: int = 8) -> list[dict[str, Any]]:
        q = keyword.strip()
        if not q:
            return []
        sources = [source] if source in self.ports else ["gotdx", "binance", "tradingview"]
        results: list[dict[str, Any]] = []
        per_source = max(2, min(limit, 10))
        for src in sources:
            try:
                resp = self._post_json(
                    src,
                    "/api/v2/market-data/instruments/search",
                    {"sourceId": src, "keyword": q, "limit": per_source},
                    timeout=6.0,
                )
                items = resp.get("data", {}).get("items") or []
                for item in items:
                    if isinstance(item, dict) and item.get("symbol"):
                        results.append(
                            {
                                "id": item.get("id", ""),
                                "source": src,
                                "symbol": item.get("symbol", ""),
                                "name": item.get("name") or item.get("description") or item.get("symbol", ""),
                                "exchange": item.get("exchange", ""),
                                "currency": item.get("currency", ""),
                                "providerRef": item.get("providerRef"),
                            }
                        )
            except Exception:  # noqa: BLE001
                continue
        return results[:limit]

    def resolve_instrument(self, source: str, symbol: str, exchange: str = "") -> dict[str, Any]:
        sym = symbol.strip().upper()
        key = (source, sym)
        with self._lock:
            cached = self._instrument_cache.get(key)
        if cached:
            return cached
        items = self.search(sym, source=source, limit=8)
        picked = None
        for item in items:
            if str(item.get("symbol", "")).upper() == sym and (
                not exchange or str(item.get("exchange", "")).upper() == exchange.upper()
            ):
                picked = item
                break
        if picked is None and items and not exchange:
            picked = items[0]
        if picked is not None:
            inst: dict[str, Any] = {
                "id": picked["id"],
                "symbol": picked["symbol"],
                "exchange": picked["exchange"],
            }
            if picked.get("providerRef") is not None:
                inst["providerRef"] = picked["providerRef"]
        else:
            if source == "binance":
                inst = {"id": f"binance:spot:{sym}", "symbol": sym, "exchange": exchange or "BINANCE",
                        "providerRef": {"market": "spot", "symbol": sym}}
            elif source == "gotdx":
                exch = exchange or ("SH" if sym.startswith(("6", "5", "9")) else "SZ")
                market = 1 if exch == "SH" else 0
                inst = {
                    "id": f"gotdx:stock:{market}:{sym}",
                    "symbol": sym,
                    "exchange": exch,
                    "providerRef": {"kind": "stock", "market": market},
                }
            else:
                exch = exchange or "NASDAQ"
                inst = {"id": f"tradingview:{exch}:{sym}", "symbol": sym, "exchange": exch,
                        "providerRef": {"exchange": exch, "symbol": sym}}
        with self._lock:
            self._instrument_cache[key] = inst
        return inst

    def fetch_bars(
        self,
        source: str,
        symbol: str,
        exchange: str = "",
        period: str = "D",
        limit: int = 60,
        instrument: dict[str, Any] | None = None,
    ) -> list[dict[str, Any]]:
        canonical = PERIOD_TO_CANONICAL.get(period, period)
        # Earlier alerts may contain only the display identity. Resolve the current routing reference.
        inst = (instrument if instrument and instrument.get("id") and instrument.get("providerRef")
                else self.resolve_instrument(source, symbol, exchange))
        resp = self._post_json(
            source,
            "/api/v2/market-data/bars",
            {
                "sourceId": source,
                "instrument": {"id": inst["id"], "providerRef": inst["providerRef"]},
                "period": canonical,
                "aggregation": "original",
                "adjustment": "none",
                "limit": max(2, min(int(limit), 300)),
            },
            timeout=10.0,
        )
        items = resp.get("data", {}).get("items") or []
        return [item for item in items if isinstance(item, dict) and "close" in item]


def build_financial_calendar() -> list[dict[str, Any]]:
    """Return cross-market macro, earnings, and dividend events with direct chart jump metadata."""
    return [
        {
            "id": "earn-nvda-fy26",
            "kind": "earnings",
            "importance": "high",
            "country": "US",
            "date": "2026-11-19",
            "timeLabel": "盘后 05:20",
            "symbol": "NVDA",
            "name": "NVIDIA 英伟达",
            "source": "tradingview",
            "exchange": "NASDAQ",
            "title": "英伟达 Q3 财报发布与数据中心指引",
            "summary": "Blackwell 机柜出货爬坡与 AI 推理算力资本开支指引超市场预期。",
            "actual": "EPS $0.98",
            "estimate": "EPS $0.91",
            "previous": "EPS $0.81",
        },
        {
            "id": "earn-600519-div",
            "kind": "dividend",
            "importance": "high",
            "country": "CN",
            "date": "2026-11-26",
            "timeLabel": "A 股盘前",
            "symbol": "600519",
            "name": "贵州茅台",
            "source": "gotdx",
            "exchange": "SH",
            "title": "贵州茅台 中期特别分红除权派息",
            "summary": "每 10 股派发现金红利 238.82 元（含税），股权登记与除权日资金博弈活跃。",
            "actual": "10 派 238.82 元",
            "estimate": "10 派 238.82 元",
            "previous": "10 派 308.76 元",
        },
        {
            "id": "macro-cn-pmi-nov",
            "kind": "macro",
            "importance": "high",
            "country": "CN",
            "date": "2026-11-30",
            "timeLabel": "09:30",
            "symbol": "600519",
            "name": "中国官方制造业 PMI",
            "source": "gotdx",
            "exchange": "SH",
            "title": "中国 11 月官方制造业 PMI 指数",
            "summary": "景气荣枯线（50.0）上方连续扩张，内需消费与高端制造新订单回暖。",
            "actual": "50.4",
            "estimate": "50.2",
            "previous": "50.1",
        },
        {
            "id": "macro-us-nfp-dec",
            "kind": "macro",
            "importance": "high",
            "country": "US",
            "date": "2026-12-04",
            "timeLabel": "21:30",
            "symbol": "BTCUSDT",
            "name": "美国非农就业人口 & 失业率",
            "source": "binance",
            "exchange": "BINANCE",
            "title": "美国非农就业报告（NFP）重磅公布",
            "summary": "直接影响美联储 12 月降息节奏，公布前后 15 分钟加密与美股波动显著放大。",
            "actual": "待公布",
            "estimate": "+18.5 万 / 4.1%",
            "previous": "+16.2 万 / 4.1%",
        },
        {
            "id": "earn-aapl-holiday",
            "kind": "earnings",
            "importance": "medium",
            "country": "US",
            "date": "2026-12-10",
            "timeLabel": "美股盘前",
            "symbol": "AAPL",
            "name": "Apple 苹果",
            "source": "tradingview",
            "exchange": "NASDAQ",
            "title": "Apple 假日季供应链与端侧 AI 激活量月度披露",
            "summary": "北美与大中华区换机周期跟踪，机构重点关注毛利率与服务业务增速。",
            "actual": "待披露",
            "estimate": "营收同比 +6.8%",
            "previous": "营收同比 +6.1%",
        },
        {
            "id": "macro-us-cpi-dec",
            "kind": "macro",
            "importance": "high",
            "country": "US",
            "date": "2026-12-11",
            "timeLabel": "21:30",
            "symbol": "BTCUSDT",
            "name": "美国 11 月核心 CPI 年率",
            "source": "binance",
            "exchange": "BINANCE",
            "title": "美国 CPI 通胀数据公布",
            "summary": "核心通胀黏性决定美元流动性预期，是 BTC 与纳指短线突破核心催化剂。",
            "actual": "待公布",
            "estimate": "3.2%",
            "previous": "3.3%",
        },
        {
            "id": "macro-fomc-dec",
            "kind": "macro",
            "importance": "high",
            "country": "US",
            "date": "2026-12-17",
            "timeLabel": "03:00",
            "symbol": "NVDA",
            "name": "美联储 FOMC 利率决议 & 点阵图",
            "source": "tradingview",
            "exchange": "NASDAQ",
            "title": "美联储年内最后一次议息会议与鲍威尔发布会",
            "summary": "公布联邦基金利率目标区间及明年降息路径点阵图。",
            "actual": "待公布",
            "estimate": "-25 bps",
            "previous": "维持不变",
        },
        {
            "id": "earn-300750-preview",
            "kind": "dividend",
            "importance": "medium",
            "country": "CN",
            "date": "2026-12-22",
            "timeLabel": "A 股盘后",
            "symbol": "300750",
            "name": "宁德时代",
            "source": "gotdx",
            "exchange": "SZ",
            "title": "宁德时代 年度特别分红预案与排产指引",
            "summary": "储能与神行超充电池出货量指引更新，关注高股息机构资金配置。",
            "actual": "待披露",
            "estimate": "分红率 50%",
            "previous": "分红率 50%",
        },
    ]


def build_superchart_url(
    symbol: str,
    source: str | None = None,
    exchange: str | None = None,
    period: str | None = None,
    indicators: list[str] | None = None,
    hlines: list[float] | None = None,
    goto_date: str | None = None,
) -> str:
    inferred_source, inferred_exchange = infer_source_for_symbol(symbol, source)
    params: list[tuple[str, str]] = [("symbol", symbol.strip().upper())]
    params.append(("source", source or inferred_source))
    params.append(("exchange", exchange or inferred_exchange))
    if period:
        canonical = PERIOD_TO_CANONICAL.get(period, period)
        params.append(("period", canonical))
    if indicators:
        cleaned_inds = [i.strip().upper() for i in indicators if i and i.strip()]
        if cleaned_inds:
            params.append(("indicators", ",".join(cleaned_inds[:6])))
    if hlines:
        cleaned_lines = [f"{float(p):.6g}" for p in hlines[:6] if math.isfinite(float(p))]
        if cleaned_lines:
            params.append(("hline", ",".join(cleaned_lines)))
    if goto_date and re.match(r"^\d{4}-\d{2}-\d{2}$", goto_date.strip()):
        params.append(("goto", goto_date.strip()))
    return f"{PUBLIC_ORIGIN}/app?{urllib.parse.urlencode(params)}"


class HubStore:
    """Thread-safe SQLite store for 24/7 cloud alerts, delivery logs, and cloud workspace sync."""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        with self._lock:
            self._conn.execute("PRAGMA journal_mode=WAL;")
            self._conn.execute("PRAGMA synchronous=NORMAL;")
            self._conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS cloud_alerts (
                    id TEXT PRIMARY KEY,
                    scope_key TEXT NOT NULL,
                    name TEXT NOT NULL,
                    source TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    exchange TEXT NOT NULL,
                    instrument_json TEXT NOT NULL,
                    condition TEXT NOT NULL,
                    threshold REAL NOT NULL,
                    anchor1_ts INTEGER,
                    anchor1_price REAL,
                    anchor2_ts INTEGER,
                    anchor2_price REAL,
                    channel TEXT NOT NULL,
                    webhook_url TEXT NOT NULL DEFAULT '',
                    webhook_secret TEXT NOT NULL DEFAULT '',
                    repeat_mode TEXT NOT NULL DEFAULT 'once',
                    enabled INTEGER NOT NULL DEFAULT 1,
                    trigger_count INTEGER NOT NULL DEFAULT 0,
                    last_triggered_at INTEGER,
                    last_price REAL,
                    cooldown_until INTEGER NOT NULL DEFAULT 0,
                    created_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_cloud_alerts_scope ON cloud_alerts(scope_key, created_at DESC);
                CREATE INDEX IF NOT EXISTS idx_cloud_alerts_enabled ON cloud_alerts(enabled, cooldown_until);

                CREATE TABLE IF NOT EXISTS alert_deliveries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    alert_id TEXT NOT NULL,
                    scope_key TEXT NOT NULL,
                    symbol TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    channel TEXT NOT NULL,
                    delivery_status TEXT NOT NULL,
                    http_status INTEGER,
                    detail TEXT NOT NULL DEFAULT '',
                    triggered_price REAL,
                    created_at INTEGER NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_alert_deliveries_scope ON alert_deliveries(scope_key, created_at DESC);

                CREATE TABLE IF NOT EXISTS cloud_workspaces (
                    sync_key TEXT PRIMARY KEY,
                    payload_json TEXT NOT NULL,
                    device_label TEXT NOT NULL DEFAULT '',
                    updated_at INTEGER NOT NULL
                );
                """
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def count_active_alerts(self) -> int:
        with self._lock:
            row = self._conn.execute("SELECT COUNT(*) AS cnt FROM cloud_alerts WHERE enabled = 1").fetchone()
            return int(row["cnt"]) if row else 0

    def list_alerts(self, scope_key: str) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM cloud_alerts WHERE scope_key = ? ORDER BY created_at DESC LIMIT 60",
                (scope_key,),
            ).fetchall()
            logs = self._conn.execute(
                "SELECT * FROM alert_deliveries WHERE scope_key = ? ORDER BY created_at DESC LIMIT 30",
                (scope_key,),
            ).fetchall()
        alerts = [self._serialize_alert(r) for r in rows]
        deliveries = [
            {
                "id": int(r["id"]),
                "alertId": r["alert_id"],
                "symbol": r["symbol"],
                "summary": r["summary"],
                "channel": r["channel"],
                "deliveryStatus": r["delivery_status"],
                "httpStatus": r["http_status"],
                "detail": r["detail"],
                "triggeredPrice": r["triggered_price"],
                "createdAt": r["created_at"],
            }
            for r in logs
        ]
        return alerts, deliveries

    def _serialize_alert(self, row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "source": row["source"],
            "symbol": row["symbol"],
            "exchange": row["exchange"],
            "condition": row["condition"],
            "threshold": row["threshold"],
            "anchor1Ts": row["anchor1_ts"],
            "anchor1Price": row["anchor1_price"],
            "anchor2Ts": row["anchor2_ts"],
            "anchor2Price": row["anchor2_price"],
            "channel": row["channel"],
            "maskedWebhook": mask_webhook_url(row["webhook_url"]),
            "repeatMode": row["repeat_mode"],
            "enabled": bool(row["enabled"]),
            "triggerCount": int(row["trigger_count"]),
            "lastTriggeredAt": row["last_triggered_at"],
            "lastPrice": row["last_price"],
            "createdAt": row["created_at"],
        }

    def create_alert(self, scope_key: str, data: dict[str, Any], resolve_dns: bool = True) -> dict[str, Any]:
        if not SCOPE_KEY_VALID(scope_key):
            raise ValueError("同步标识格式无效")
        symbol = str(data.get("symbol") or "").strip().upper()
        if not symbol or len(symbol) > 24:
            raise ValueError("请选择有效的监控品种代码")
        raw_source = str(data.get("source") or "").strip().lower()
        source, default_exch = infer_source_for_symbol(symbol, raw_source or None)
        exchange = str(data.get("exchange") or default_exch).strip().upper()[:16]
        condition = str(data.get("condition") or "price_above").strip()
        if condition not in {
            "price_above",
            "price_below",
            "pct_up",
            "pct_down",
            "trendline_break_up",
            "trendline_break_down",
        }:
            raise ValueError("不支持的触发条件类型")
        try:
            threshold = float(data.get("threshold") or 0.0)
        except (TypeError, ValueError) as exc:
            raise ValueError("触发阈值必须是有效数字") from exc
        if not math.isfinite(threshold):
            raise ValueError("触发阈值无效")
        if condition in ("price_above", "price_below") and threshold <= 0:
            raise ValueError("目标价格必须大于 0")
        if condition in ("pct_up", "pct_down") and abs(threshold) <= 0:
            raise ValueError("涨跌幅阈值必须大于 0%")

        a1_ts = int(data["anchor1Ts"]) if data.get("anchor1Ts") is not None else None
        a1_p = float(data["anchor1Price"]) if data.get("anchor1Price") is not None else None
        a2_ts = int(data["anchor2Ts"]) if data.get("anchor2Ts") is not None else None
        a2_p = float(data["anchor2Price"]) if data.get("anchor2Price") is not None else None
        if condition in ("trendline_break_up", "trendline_break_down"):
            if a1_ts is None or a2_ts is None or a1_p is None or a2_p is None or a1_ts == a2_ts:
                raise ValueError("画线突破提醒需要两条不同时间的锚点坐标")

        channel = str(data.get("channel") or "browser_only").strip()
        if channel not in {"browser_only", "feishu", "wecom", "webhook"}:
            raise ValueError("不支持的通知渠道")
        webhook_url = str(data.get("webhookUrl") or "").strip()
        webhook_secret = str(data.get("webhookSecret") or "").strip()[:128]
        if channel != "browser_only":
            valid, reason = validate_public_https_url(webhook_url, resolve_dns=resolve_dns)
            if not valid:
                raise ValueError(reason)
        else:
            webhook_url = ""
            webhook_secret = ""

        repeat_mode = str(data.get("repeatMode") or "once").strip()
        if repeat_mode not in {"once", "cooldown_15m"}:
            repeat_mode = "once"
        name = str(data.get("name") or f"{symbol} 云盯盘").strip()[:80]
        instrument = data.get("instrument") if isinstance(data.get("instrument"), dict) else {}
        alert_id = "alt_" + secrets.token_hex(8)
        ts = now_ms()

        with self._lock:
            cnt_row = self._conn.execute(
                "SELECT COUNT(*) AS cnt FROM cloud_alerts WHERE scope_key = ?",
                (scope_key,),
            ).fetchone()
            if cnt_row and int(cnt_row["cnt"]) >= MAX_ALERTS_PER_SCOPE:
                raise ValueError(f"每个工作区最多创建 {MAX_ALERTS_PER_SCOPE} 条云端盯盘规则")
            self._conn.execute(
                """
                INSERT INTO cloud_alerts (
                    id, scope_key, name, source, symbol, exchange, instrument_json,
                    condition, threshold, anchor1_ts, anchor1_price, anchor2_ts, anchor2_price,
                    channel, webhook_url, webhook_secret, repeat_mode, enabled, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    alert_id,
                    scope_key,
                    name,
                    source,
                    symbol,
                    exchange,
                    json.dumps(instrument, ensure_ascii=False),
                    condition,
                    threshold,
                    a1_ts,
                    a1_p,
                    a2_ts,
                    a2_p,
                    channel,
                    webhook_url,
                    webhook_secret,
                    repeat_mode,
                    ts,
                ),
            )
            self._conn.commit()
            row = self._conn.execute("SELECT * FROM cloud_alerts WHERE id = ?", (alert_id,)).fetchone()
        return self._serialize_alert(row)

    def toggle_alert(self, scope_key: str, alert_id: str, enabled: bool) -> dict[str, Any] | None:
        with self._lock:
            cur = self._conn.execute(
                "UPDATE cloud_alerts SET enabled = ?, cooldown_until = 0 WHERE id = ? AND scope_key = ?",
                (1 if enabled else 0, alert_id, scope_key),
            )
            self._conn.commit()
            if cur.rowcount == 0:
                return None
            row = self._conn.execute("SELECT * FROM cloud_alerts WHERE id = ?", (alert_id,)).fetchone()
        return self._serialize_alert(row) if row else None

    def delete_alert(self, scope_key: str, alert_id: str) -> bool:
        with self._lock:
            cur = self._conn.execute(
                "DELETE FROM cloud_alerts WHERE id = ? AND scope_key = ?",
                (alert_id, scope_key),
            )
            self._conn.commit()
            return cur.rowcount > 0

    def due_alerts(self, current_ms: int) -> list[sqlite3.Row]:
        with self._lock:
            return self._conn.execute(
                "SELECT * FROM cloud_alerts WHERE enabled = 1 AND cooldown_until <= ?",
                (current_ms,),
            ).fetchall()

    def record_price_observation(self, alert_id: str, price: float) -> None:
        with self._lock:
            self._conn.execute("UPDATE cloud_alerts SET last_price = ? WHERE id = ?", (price, alert_id))
            self._conn.commit()

    def record_trigger(
        self,
        row: sqlite3.Row,
        price: float,
        summary: str,
        delivery_status: str,
        http_status: int,
        detail: str,
        triggered_ms: int,
    ) -> None:
        still_enabled = 0 if row["repeat_mode"] == "once" else 1
        cooldown = triggered_ms + (15 * 60 * 1000 if still_enabled else 0)
        with self._lock:
            self._conn.execute(
                """
                UPDATE cloud_alerts
                SET enabled = ?,
                    trigger_count = trigger_count + 1,
                    last_triggered_at = ?,
                    last_price = ?,
                    cooldown_until = ?
                WHERE id = ?
                """,
                (still_enabled, triggered_ms, price, cooldown, row["id"]),
            )
            self._conn.execute(
                """
                INSERT INTO alert_deliveries (
                    alert_id, scope_key, symbol, summary, channel,
                    delivery_status, http_status, detail, triggered_price, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    row["id"],
                    row["scope_key"],
                    row["symbol"],
                    summary,
                    row["channel"],
                    delivery_status,
                    http_status,
                    detail[:240],
                    price,
                    triggered_ms,
                ),
            )
            self._conn.commit()

    def get_workspace(self, sync_key: str) -> dict[str, Any] | None:
        if not SYNC_KEY_RE.match(sync_key):
            raise ValueError("同步码需为 6-64 位字母、数字、下划线或连字符")
        with self._lock:
            row = self._conn.execute(
                "SELECT payload_json, device_label, updated_at FROM cloud_workspaces WHERE sync_key = ?",
                (sync_key,),
            ).fetchone()
        if not row:
            return None
        return {
            "syncKey": sync_key,
            "snapshot": json.loads(row["payload_json"]),
            "deviceLabel": row["device_label"],
            "updatedAt": int(row["updated_at"]),
        }

    def put_workspace(self, sync_key: str, snapshot: dict[str, Any], device_label: str = "") -> dict[str, Any]:
        if not SYNC_KEY_RE.match(sync_key):
            raise ValueError("同步码需为 6-64 位字母、数字、下划线或连字符")
        serialized = json.dumps(snapshot, ensure_ascii=False)
        if len(serialized.encode("utf-8")) > MAX_BODY_BYTES:
            raise ValueError("云同步工作区数据超过 256KB 上限")
        ts = now_ms()
        clean_device = device_label.strip()[:64]
        with self._lock:
            self._conn.execute(
                """
                INSERT INTO cloud_workspaces (sync_key, payload_json, device_label, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(sync_key) DO UPDATE SET
                    payload_json = excluded.payload_json,
                    device_label = excluded.device_label,
                    updated_at = excluded.updated_at
                """,
                (sync_key, serialized, clean_device, ts),
            )
            self._conn.commit()
        return {"syncKey": sync_key, "updatedAt": ts, "deviceLabel": clean_device}


def SCOPE_KEY_VALID(scope_key: str) -> bool:
    return bool(SCOPE_RE.match(scope_key))


class AlertWatcherDaemon:
    """Background 24/7 market polling loop that evaluates active cloud alerts every 15 seconds."""

    def __init__(
        self,
        store: HubStore,
        market: LocalConnectorClient,
        interval_sec: float = 15.0,
        resolve_dns: bool = True,
    ) -> None:
        self.store = store
        self.market = market
        self.interval_sec = interval_sec
        self.resolve_dns = resolve_dns
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        self._thread = threading.Thread(target=self._loop, name="kcq-alert-daemon", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        if self._thread is not None:
            self._thread.join(timeout=4.0)

    def run_once(self) -> int:
        current_ms = now_ms()
        due = self.store.due_alerts(current_ms)
        if not due:
            return 0
        grouped: dict[tuple[str, str, str], list[sqlite3.Row]] = {}
        for row in due:
            grouped.setdefault((row["source"], row["symbol"], row["exchange"]), []).append(row)

        triggered_count = 0
        for (source, symbol, exchange), rows in grouped.items():
            try:
                inst = json.loads(rows[0]["instrument_json"] or "{}")
                bars = self.market.fetch_bars(
                    source=source,
                    symbol=symbol,
                    exchange=exchange,
                    period="D",
                    limit=3,
                    instrument=inst if inst.get("id") else None,
                )
            except Exception:  # noqa: BLE001
                continue
            if not bars:
                continue
            latest_price = float(bars[-1]["close"])
            prev_close = float(bars[-2]["close"]) if len(bars) >= 2 else latest_price
            for row in rows:
                self.store.record_price_observation(row["id"], latest_price)
                hit, summary = evaluate_alert_condition(
                    condition=row["condition"],
                    threshold=float(row["threshold"]),
                    price=latest_price,
                    prev_close=prev_close,
                    now_ts=current_ms,
                    anchor1_ts=row["anchor1_ts"],
                    anchor1_price=row["anchor1_price"],
                    anchor2_ts=row["anchor2_ts"],
                    anchor2_price=row["anchor2_price"],
                )
                if not hit:
                    continue
                chart_url = build_superchart_url(
                    symbol=symbol,
                    source=source,
                    exchange=exchange,
                    hlines=[latest_price],
                )
                status, code, detail = dispatch_webhook(
                    channel=row["channel"],
                    webhook_url=row["webhook_url"],
                    webhook_secret=row["webhook_secret"],
                    payload={
                        "event": "kcq.alert.triggered",
                        "alertId": row["id"],
                        "title": row["name"],
                        "symbol": symbol,
                        "exchange": exchange,
                        "source": source,
                        "price": latest_price,
                        "summary": summary,
                        "chartUrl": chart_url,
                        "triggeredAt": current_ms,
                    },
                    resolve_dns=self.resolve_dns,
                )
                self.store.record_trigger(
                    row=row,
                    price=latest_price,
                    summary=summary,
                    delivery_status=status,
                    http_status=code,
                    detail=detail,
                    triggered_ms=current_ms,
                )
                triggered_count += 1
        return triggered_count

    def _loop(self) -> None:
        while not self._stop.wait(self.interval_sec):
            try:
                self.run_once()
            except Exception as exc:  # noqa: BLE001
                sys.stderr.write(f"[hub] alert watcher iteration error: {exc}\n")
                sys.stderr.flush()


MCP_TOOLS: list[dict[str, Any]] = [
    {
        "name": "kcq_search_symbols",
        "description": "在 KLineChartQuant 跨市场行情目录中搜索 A 股（gotdx）、加密货币（binance）与美股/全球股票（tradingview）。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "keyword": {"type": "string", "description": "股票代码、币对或中文/英文名称，如 600519、BTCUSDT、NVDA"},
                "source": {
                    "type": "string",
                    "enum": ["gotdx", "binance", "tradingview"],
                    "description": "可选指定数据源；省略则同时检索三大市场",
                },
                "limit": {"type": "integer", "minimum": 1, "maximum": 20, "default": 8},
            },
            "required": ["keyword"],
        },
    },
    {
        "name": "kcq_get_market_snapshot",
        "description": "拉取指定品种的真实 K 线行情并自动计算 MA20、EMA9/21、布林带 BOLL(20,2)、RSI(14)、MACD(12,26,9) 与 20 根高低点支撑压力位，同时返回一键打开图表的深链。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "symbol": {"type": "string", "description": "品种代码，如 600519、BTCUSDT、NVDA、AAPL"},
                "source": {"type": "string", "enum": ["gotdx", "binance", "tradingview"]},
                "exchange": {"type": "string", "description": "交易所代码，如 SH、SZ、BINANCE、NASDAQ"},
                "period": {
                    "type": "string",
                    "enum": ["1m", "5m", "15m", "30m", "1h", "4h", "D", "W", "M"],
                    "default": "D",
                },
                "limit": {"type": "integer", "minimum": 20, "maximum": 200, "default": 60},
            },
            "required": ["symbol"],
        },
    },
    {
        "name": "kcq_open_superchart",
        "description": "生成 KLineChartQuant 超级图表交互链接，打开即可自动切换到目标品种、挂载指定指标（如 BOLL,MACD,RSI,EMA）、画出关键支撑压力水平线并跳转到指定历史日期。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "symbol": {"type": "string", "description": "品种代码，如 600519、BTCUSDT、NVDA"},
                "source": {"type": "string", "enum": ["gotdx", "binance", "tradingview"]},
                "exchange": {"type": "string", "description": "交易所代码，如 SH、BINANCE、NASDAQ"},
                "period": {"type": "string", "default": "D", "description": "周期，如 15、60、240、D、W"},
                "indicators": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "自动挂载的指标列表，例如 ['BOLL', 'MACD', 'RSI']",
                },
                "horizontalLines": {
                    "type": "array",
                    "items": {"type": "number"},
                    "description": "自动在主图绘制的水平支撑/压力位价格数组",
                },
                "gotoDate": {"type": "string", "description": "可选跳转历史日期 YYYY-MM-DD"},
            },
            "required": ["symbol"],
        },
    },
    {
        "name": "kcq_create_cloud_alert",
        "description": "在 KLineChartQuant 云端创建 7×24 小时自动盯盘提醒（支持价格突破/跌破、当日涨跌幅，以及飞书机器人/Webhook 推送），关掉网页也能持续监控。",
        "inputSchema": {
            "type": "object",
            "properties": {
                "symbol": {"type": "string", "description": "品种代码，如 BTCUSDT、600519、NVDA"},
                "source": {"type": "string", "enum": ["gotdx", "binance", "tradingview"]},
                "condition": {
                    "type": "string",
                    "enum": ["price_above", "price_below", "pct_up", "pct_down"],
                    "default": "price_above",
                },
                "threshold": {"type": "number", "description": "目标价格或涨跌幅百分比数值"},
                "name": {"type": "string", "description": "提醒备注名称"},
                "channel": {
                    "type": "string",
                    "enum": ["browser_only", "feishu", "wecom", "webhook"],
                    "default": "browser_only",
                },
                "webhookUrl": {"type": "string", "description": "可选公网 https:// 飞书/企微/Webhook 地址"},
                "syncKey": {"type": "string", "description": "可选用户的云同步码，填后可在网页端『24h 云盯盘』面板直接查看管理"},
            },
            "required": ["symbol", "condition", "threshold"],
        },
    },
]


class HubHTTPServer(ThreadingHTTPServer):
    def __init__(
        self,
        server_address: tuple[str, int],
        store: HubStore,
        market: LocalConnectorClient,
        resolve_dns: bool = True,
    ) -> None:
        super().__init__(server_address, HubRequestHandler)
        self.store = store
        self.market = market
        self.resolve_dns = resolve_dns


class HubRequestHandler(BaseHTTPRequestHandler):
    server: HubHTTPServer
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args: Any) -> None:
        sys.stdout.write(f"[hub] {fmt % args}\n")
        sys.stdout.flush()

    def _send_json(self, status: int, body: Any, cors: bool = False) -> None:
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        if cors:
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header(
                "Access-Control-Allow-Headers",
                "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
            )
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> Any:
        length = int(self.headers.get("Content-Length") or "0")
        if length <= 0:
            return {}
        if length > MAX_BODY_BYTES:
            raise ValueError("请求体超过大小限制（256KB）")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_OPTIONS(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/mcp":
            self.send_response(HTTPStatus.NO_CONTENT)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header(
                "Access-Control-Allow-Headers",
                "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
            )
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        if path in ("/health", "/api/kcq-hub/health"):
            self._send_json(
                200,
                {
                    "ok": True,
                    "service": "kcq-hub",
                    "alertsActive": self.server.store.count_active_alerts(),
                    "mcpEndpoint": f"{PUBLIC_ORIGIN}/mcp",
                    "mcpProtocolVersion": MCP_PROTOCOL_VERSION,
                },
            )
            return

        if path == "/mcp":
            self._send_json(
                200,
                {
                    "name": "kcq-superchart-mcp",
                    "version": "1.0.0",
                    "transport": "streamable-http",
                    "protocolVersion": MCP_PROTOCOL_VERSION,
                    "endpoint": f"{PUBLIC_ORIGIN}/mcp",
                    "tools": [t["name"] for t in MCP_TOOLS],
                },
                cors=True,
            )
            return

        if path == "/api/kcq-hub/calendar":
            kind = (query.get("kind") or ["all"])[0]
            items = build_financial_calendar()
            if kind in ("earnings", "dividend", "macro"):
                items = [i for i in items if i["kind"] == kind]
            for item in items:
                item["chartUrl"] = build_superchart_url(
                    symbol=item["symbol"],
                    source=item["source"],
                    exchange=item["exchange"],
                    goto_date=item["date"],
                )
            self._send_json(200, {"data": {"items": items}})
            return

        if path == "/api/kcq-hub/alerts":
            scope_key = (query.get("scope") or [""])[0].strip()
            if not SCOPE_KEY_VALID(scope_key):
                self._send_json(400, {"error": "缺少有效的 scope 参数"})
                return
            alerts, deliveries = self.server.store.list_alerts(scope_key)
            self._send_json(200, {"data": {"alerts": alerts, "deliveries": deliveries}})
            return

        sync_match = re.match(r"^/api/kcq-hub/sync/([A-Za-z0-9_-]{6,64})$", path)
        if sync_match:
            sync_key = sync_match.group(1)
            record = self.server.store.get_workspace(sync_key)
            if record is None:
                self._send_json(200, {"data": None})
            else:
                self._send_json(200, {"data": record})
            return

        self._send_json(404, {"error": "Not found"})

    def do_PUT(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        sync_match = re.match(r"^/api/kcq-hub/sync/([A-Za-z0-9_-]{6,64})$", parsed.path)
        if not sync_match:
            self._send_json(404, {"error": "Not found"})
            return
        try:
            body = self._read_json()
            if not isinstance(body, dict) or not isinstance(body.get("snapshot"), dict):
                raise ValueError("请提供有效的 snapshot 对象")
            saved = self.server.store.put_workspace(
                sync_match.group(1),
                body["snapshot"],
                str(body.get("deviceLabel") or ""),
            )
            self._send_json(200, {"data": saved})
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})

    def do_DELETE(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        query = urllib.parse.parse_qs(parsed.query)
        alert_match = re.match(r"^/api/kcq-hub/alerts/([A-Za-z0-9_-]{4,40})$", parsed.path)
        if not alert_match:
            self._send_json(404, {"error": "Not found"})
            return
        scope_key = (query.get("scope") or [""])[0].strip()
        if not SCOPE_KEY_VALID(scope_key):
            self._send_json(400, {"error": "缺少有效的 scope 参数"})
            return
        deleted = self.server.store.delete_alert(scope_key, alert_match.group(1))
        self._send_json(200 if deleted else 404, {"ok": deleted})

    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/mcp":
            self._handle_mcp()
            return

        try:
            body = self._read_json()
        except ValueError as exc:
            self._send_json(400, {"error": str(exc)})
            return
        except json.JSONDecodeError:
            self._send_json(400, {"error": "请求体 JSON 格式错误"})
            return

        if not isinstance(body, dict):
            self._send_json(400, {"error": "请求体必须为 JSON 对象"})
            return

        if path == "/api/kcq-hub/alerts":
            scope_key = str(body.get("scope") or "").strip()
            try:
                created = self.server.store.create_alert(
                    scope_key,
                    body,
                    resolve_dns=self.server.resolve_dns,
                )
                self._send_json(201, {"data": created})
            except ValueError as exc:
                self._send_json(400, {"error": str(exc)})
            return

        toggle_match = re.match(r"^/api/kcq-hub/alerts/([A-Za-z0-9_-]{4,40})/toggle$", path)
        if toggle_match:
            scope_key = str(body.get("scope") or "").strip()
            if not SCOPE_KEY_VALID(scope_key):
                self._send_json(400, {"error": "缺少有效的 scope 参数"})
                return
            updated = self.server.store.toggle_alert(
                scope_key,
                toggle_match.group(1),
                bool(body.get("enabled", True)),
            )
            if updated is None:
                self._send_json(404, {"error": "未找到该盯盘规则"})
            else:
                self._send_json(200, {"data": updated})
            return

        if path == "/api/kcq-hub/alerts/test":
            channel = str(body.get("channel") or "feishu").strip()
            webhook_url = str(body.get("webhookUrl") or "").strip()
            webhook_secret = str(body.get("webhookSecret") or "").strip()[:128]
            symbol = str(body.get("symbol") or "BTCUSDT").strip().upper()[:24]
            if channel == "browser_only":
                self._send_json(
                    200,
                    {
                        "data": {
                            "deliveryStatus": "logged",
                            "httpStatus": 200,
                            "detail": "网页端与云端回执日志通道已就绪",
                        }
                    },
                )
                return
            status, code, detail = dispatch_webhook(
                channel=channel,
                webhook_url=webhook_url,
                webhook_secret=webhook_secret,
                payload={
                    "event": "kcq.alert.test",
                    "title": f"{symbol} 通道连通性测试",
                    "symbol": symbol,
                    "summary": "恭喜！你的 KCQ 24 小时云盯盘推送通道已连通，关掉网页后触发行情也将第一时间通知你。",
                    "chartUrl": build_superchart_url(symbol=symbol),
                    "triggeredAt": now_ms(),
                },
                resolve_dns=self.server.resolve_dns,
            )
            self._send_json(
                200 if status in ("delivered", "logged") else 400,
                {"data": {"deliveryStatus": status, "httpStatus": code, "detail": detail}},
            )
            return

        self._send_json(404, {"error": "Not found"})

    def _handle_mcp(self) -> None:
        try:
            payload = self._read_json()
        except Exception as exc:  # noqa: BLE001
            self._send_json(
                400,
                {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Parse error: {exc}"}},
                cors=True,
            )
            return

        if isinstance(payload, list):
            responses = []
            for item in payload:
                resp = self._dispatch_mcp_rpc(item)
                if resp is not None:
                    responses.append(resp)
            if not responses:
                self.send_response(HTTPStatus.ACCEPTED)
                self.send_header("Access-Control-Allow-Origin", "*")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            self._send_json(200, responses, cors=True)
            return

        resp = self._dispatch_mcp_rpc(payload)
        if resp is None:
            self.send_response(HTTPStatus.ACCEPTED)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        self._send_json(200, resp, cors=True)

    def _dispatch_mcp_rpc(self, msg: Any) -> dict[str, Any] | None:
        if not isinstance(msg, dict):
            return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid Request"}}
        rpc_id = msg.get("id")
        method = msg.get("method")
        params = msg.get("params") if isinstance(msg.get("params"), dict) else {}

        # JSON-RPC notifications have no `id`
        if rpc_id is None and isinstance(method, str) and method.startswith("notifications/"):
            return None

        if method == "initialize":
            requested_ver = str(params.get("protocolVersion") or MCP_PROTOCOL_VERSION)
            negotiated = requested_ver if requested_ver in ("2024-11-05", "2025-03-26") else MCP_PROTOCOL_VERSION
            return {
                "jsonrpc": "2.0",
                "id": rpc_id,
                "result": {
                    "protocolVersion": negotiated,
                    "capabilities": {"tools": {"listChanged": False}},
                    "serverInfo": {"name": "kcq-superchart-mcp", "version": "1.0.0"},
                    "instructions": (
                        "KLineChartQuant (KCQ) AI Superchart MCP Server. Use kcq_search_symbols, "
                        "kcq_get_market_snapshot, kcq_open_superchart, and kcq_create_cloud_alert "
                        "to inspect live A-Share, Crypto, and US stock charts and open annotated charts."
                    ),
                },
            }

        if method == "ping":
            return {"jsonrpc": "2.0", "id": rpc_id, "result": {}}

        if method == "tools/list":
            return {"jsonrpc": "2.0", "id": rpc_id, "result": {"tools": MCP_TOOLS}}

        if method == "tools/call":
            tool_name = str(params.get("name") or "")
            args = params.get("arguments") if isinstance(params.get("arguments"), dict) else {}
            try:
                result_obj = self._execute_mcp_tool(tool_name, args)
                return {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {
                        "content": [{"type": "text", "text": json.dumps(result_obj, ensure_ascii=False, indent=2)}],
                        "structuredContent": result_obj,
                        "isError": False,
                    },
                }
            except Exception as exc:  # noqa: BLE001
                return {
                    "jsonrpc": "2.0",
                    "id": rpc_id,
                    "result": {
                        "content": [{"type": "text", "text": f"工具执行失败：{exc}"}],
                        "isError": True,
                    },
                }

        return {
            "jsonrpc": "2.0",
            "id": rpc_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }

    def _execute_mcp_tool(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        if name == "kcq_search_symbols":
            keyword = str(args.get("keyword") or "").strip()
            if not keyword:
                raise ValueError("请提供搜索关键词 keyword")
            source = str(args.get("source") or "").strip() or None
            limit = int(args.get("limit") or 8)
            items = self.server.market.search(keyword=keyword, source=source, limit=max(1, min(limit, 20)))
            for item in items:
                item["superchartUrl"] = build_superchart_url(
                    symbol=item["symbol"],
                    source=item["source"],
                    exchange=item["exchange"],
                )
            return {"keyword": keyword, "count": len(items), "items": items}

        if name == "kcq_get_market_snapshot":
            symbol = str(args.get("symbol") or "").strip().upper()
            if not symbol:
                raise ValueError("请提供品种代码 symbol")
            raw_source = str(args.get("source") or "").strip() or None
            source, default_exch = infer_source_for_symbol(symbol, raw_source)
            exchange = str(args.get("exchange") or default_exch).strip().upper()
            period = str(args.get("period") or "D").strip()
            limit = max(20, min(int(args.get("limit") or 60), 200))
            bars = self.server.market.fetch_bars(
                source=source,
                symbol=symbol,
                exchange=exchange,
                period=period,
                limit=limit,
            )
            if not bars:
                raise ValueError(f"暂未获取到 {symbol} ({source}) 的行情数据")
            indicators = compute_technical_summary(bars)
            hlines = [indicators["bollUpper"], indicators["bollLower"]] if "bollUpper" in indicators else None
            url = build_superchart_url(
                symbol=symbol,
                source=source,
                exchange=exchange,
                period=period,
                indicators=["BOLL", "MACD", "RSI"],
                hlines=hlines,
            )
            recent_bars = [
                {
                    "timestamp": b.get("timestamp"),
                    "open": b.get("open"),
                    "high": b.get("high"),
                    "low": b.get("low"),
                    "close": b.get("close"),
                    "volume": b.get("volume"),
                }
                for b in bars[-8:]
            ]
            return {
                "symbol": symbol,
                "source": source,
                "exchange": exchange,
                "period": period,
                "barCount": len(bars),
                "indicators": indicators,
                "recentBars": recent_bars,
                "superchartUrl": url,
            }

        if name == "kcq_open_superchart":
            symbol = str(args.get("symbol") or "").strip().upper()
            if not symbol:
                raise ValueError("请提供品种代码 symbol")
            url = build_superchart_url(
                symbol=symbol,
                source=str(args.get("source") or "").strip() or None,
                exchange=str(args.get("exchange") or "").strip() or None,
                period=str(args.get("period") or "D").strip() or "D",
                indicators=args.get("indicators") if isinstance(args.get("indicators"), list) else ["BOLL", "MACD"],
                hlines=args.get("horizontalLines") if isinstance(args.get("horizontalLines"), list) else None,
                goto_date=str(args.get("gotoDate") or "").strip() or None,
            )
            return {
                "symbol": symbol,
                "superchartUrl": url,
                "hint": "将此链接发给用户，点击即可直接打开带指标与画线的 KCQ 超级图表。",
            }

        if name == "kcq_create_cloud_alert":
            scope = str(args.get("syncKey") or "mcp-public- alerts").replace(" ", "").strip()
            if not SCOPE_KEY_VALID(scope):
                scope = "mcp-shared-inbox"
            created = self.server.store.create_alert(
                scope_key=scope,
                data={
                    "symbol": args.get("symbol"),
                    "source": args.get("source"),
                    "condition": args.get("condition", "price_above"),
                    "threshold": args.get("threshold"),
                    "name": args.get("name") or f"AI 创建 · {args.get('symbol')} 盯盘",
                    "channel": args.get("channel", "browser_only"),
                    "webhookUrl": args.get("webhookUrl", ""),
                },
                resolve_dns=self.server.resolve_dns,
            )
            return {
                "alert": created,
                "syncKey": scope,
                "manageUrl": f"{PUBLIC_ORIGIN}/app",
            }

        raise ValueError(f"未知工具：{name}")


def main() -> int:
    port = int(os.environ.get("PORT", "8084"))
    host = os.environ.get("HOST", "127.0.0.1")
    db_path = os.environ.get("HUB_DB_PATH", "/var/lib/kcq/hub/kcq-hub.db")
    poll_sec = float(os.environ.get("ALERT_POLL_SECONDS", "15"))

    store = HubStore(db_path)
    market = LocalConnectorClient()
    daemon = AlertWatcherDaemon(store=store, market=market, interval_sec=poll_sec)
    httpd = HubHTTPServer((host, port), store=store, market=market)

    def handle_stop(*_: Any) -> None:
        threading.Thread(target=httpd.shutdown, daemon=True).start()

    signal.signal(signal.SIGTERM, handle_stop)
    signal.signal(signal.SIGINT, handle_stop)

    daemon.start()
    sys.stdout.write(f"[hub] listening on http://{host}:{port} db={db_path}\n")
    sys.stdout.flush()
    try:
        httpd.serve_forever()
    finally:
        daemon.stop()
        httpd.server_close()
        store.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
