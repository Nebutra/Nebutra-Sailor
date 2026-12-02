/**
 * Transport-boundary adapter between KCQ's unified Pine/TV timeframe literals (`1`, `5`, `D`, …)
 * and deployed V1 market connectors (`1min`, `5min`, `daily`, …), plus CORS-simple TradingView
 * symbol-logo resolution for the hosted `/market/python` route.
 */
import type { EventStream, EventStreamHandlers } from "@363045841yyt/klinechart-core/market-data";

const CANONICAL_TO_V1_PERIOD: Readonly<Record<string, string>> = {
  "1": "1min",
  "5": "5min",
  "15": "15min",
  "30": "30min",
  "60": "60min",
  "240": "4h",
  D: "daily",
  W: "weekly",
  M: "monthly",
  "3M": "quarterly",
  "12M": "yearly",
};

const V1_TO_CANONICAL_PERIOD: Readonly<Record<string, string>> = {
  "1min": "1",
  "5min": "5",
  "15min": "15",
  "30min": "30",
  "60min": "60",
  "4h": "240",
  daily: "D",
  weekly: "W",
  monthly: "M",
  quarterly: "3M",
  yearly: "12M",
};

const SCANNER_MARKETS = new Set(["china", "hongkong", "america"]);

export function toV1WirePeriod(period: string): string {
  return CANONICAL_TO_V1_PERIOD[period] ?? period;
}

export function toCanonicalPeriod(period: string): string {
  return V1_TO_CANONICAL_PERIOD[period] ?? period;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeCapabilities(capabilities: unknown): unknown {
  if (!isRecord(capabilities)) return capabilities;
  const bars = capabilities.bars;
  if (!isRecord(bars) || !Array.isArray(bars.periods)) return capabilities;
  return {
    ...capabilities,
    bars: {
      ...bars,
      periods: bars.periods.map((p) => (typeof p === "string" ? toCanonicalPeriod(p) : p)),
    },
  };
}

function normalizeResponseBody(pathname: string, body: unknown): unknown {
  if (!isRecord(body) || !isRecord(body.data)) return body;
  const { data } = body;
  if (pathname.endsWith("/probe")) {
    return {
      ...body,
      data: { ...data, capabilities: normalizeCapabilities(data.capabilities) },
    };
  }
  if (pathname.endsWith("/instruments/search") && Array.isArray(data.items)) {
    return {
      ...body,
      data: {
        ...data,
        items: data.items.map((item) =>
          isRecord(item)
            ? { ...item, capabilities: normalizeCapabilities(item.capabilities) }
            : item,
        ),
      },
    };
  }
  if (pathname.endsWith("/bars") && typeof data.period === "string") {
    return {
      ...body,
      data: { ...data, period: toCanonicalPeriod(data.period) },
    };
  }
  return body;
}

function isHostedMarketUrl(url: URL, origin: string): boolean {
  return url.origin === origin && url.pathname.startsWith("/market/");
}

export function resolveHostedSymbolLogoBase(context: {
  readonly registry: {
    get(id: string): { readonly source: { readonly defaultBaseUrl?: string } } | undefined;
    getConfig(id: string): { readonly baseUrl?: string };
  };
}): string | undefined {
  const provider = context.registry.get("tradingview");
  if (!provider) return undefined;
  const configured = context.registry.getConfig("tradingview").baseUrl;
  const base = configured ?? provider.source.defaultBaseUrl;
  return base === undefined
    ? undefined
    : `${base.replace(/\/+$/, "")}/api/v1/market-data/symbol-logos`;
}

export function wrapHostedMarketFetch(fetchImpl: typeof fetch, origin: string): typeof fetch {
  return async (input, init) => {
    const rawUrl =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(rawUrl, origin);

    const logoMatch = /^\/market\/python\/api\/v1\/market-data\/symbol-logos\/([a-z]+)$/.exec(
      url.pathname,
    );
    const scannerMarket = logoMatch?.[1];
    if (url.origin === origin && scannerMarket && SCANNER_MARKETS.has(scannerMarket)) {
      const body = typeof init?.body === "string" ? init.body : "{}";
      return fetchImpl(`https://scanner.tradingview.com/${scannerMarket}/scan`, {
        method: "POST",
        credentials: "omit",
        body,
        signal: init?.signal,
      });
    }

    let nextInit = init;
    if (
      isHostedMarketUrl(url, origin) &&
      typeof init?.body === "string" &&
      (url.pathname.endsWith("/bars") || url.pathname.endsWith("/trading-calendar"))
    ) {
      try {
        const parsed = JSON.parse(init.body) as unknown;
        if (isRecord(parsed) && typeof parsed.period === "string") {
          nextInit = {
            ...init,
            body: JSON.stringify({ ...parsed, period: toV1WirePeriod(parsed.period) }),
          };
        }
      } catch {
        // Keep malformed JSON bodies untouched.
      }
    }

    const response = await fetchImpl(input, nextInit);
    if (
      !response.ok ||
      !isHostedMarketUrl(url, origin) ||
      (!url.pathname.endsWith("/probe") &&
        !url.pathname.endsWith("/instruments/search") &&
        !url.pathname.endsWith("/bars"))
    ) {
      return response;
    }

    const body: unknown = await response
      .clone()
      .json()
      .catch(() => null);
    if (!body) return response;
    return Response.json(normalizeResponseBody(url.pathname, body), {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  };
}

export function wrapHostedEventStream(
  openEventStream: (url: string, handlers: EventStreamHandlers) => EventStream,
  origin: string,
): (url: string, handlers: EventStreamHandlers) => EventStream {
  return (rawUrl, handlers) => {
    let targetUrl = rawUrl;
    let hosted = false;
    try {
      const parsed = new URL(rawUrl, origin);
      hosted = isHostedMarketUrl(parsed, origin);
      if (hosted) {
        const period = parsed.searchParams.get("period");
        if (period) {
          parsed.searchParams.set("period", toV1WirePeriod(period));
          targetUrl = parsed.href;
        }
      }
    } catch {
      // Leave unparseable URLs untouched.
    }

    return openEventStream(targetUrl, {
      onOpen: () => handlers.onOpen(),
      onError: () => handlers.onError(),
      onData: (raw) => {
        if (!hosted || !raw.includes('"hello"')) {
          handlers.onData(raw);
          return;
        }
        try {
          const frame = JSON.parse(raw) as unknown;
          if (isRecord(frame) && frame.type === "hello" && typeof frame.period === "string") {
            handlers.onData(JSON.stringify({ ...frame, period: toCanonicalPeriod(frame.period) }));
            return;
          }
        } catch {
          // Pass non-JSON frames straight through.
        }
        handlers.onData(raw);
      },
    });
  };
}
