import { SITE_ORIGIN } from "@/lib/site";
import { registryIndex, registryItem, registryRouteFiles } from "@/lib/templates-registry";
import TEMPLATE_SOURCES from "@/lib/templates-source.generated.json";

/**
 * The templates as a shadcn registry: `/r/registry.json` and `/r/<template>.json`,
 * for `npx shadcn@latest add <url>` (see `lib/templates-registry.ts`).
 *
 * Every file is prerendered from generateStaticParams out of the bundled
 * sources; with dynamicParams off, any other name is a 404. The URLs inside an
 * item point at this site, except under `next dev`, where they point back at
 * the dev server so an `add` from localhost resolves the app frame there too.
 *
 * No `dynamic = "force-static"`: generateStaticParams already prerenders a
 * handler that reads no request data, which this one only does under next dev,
 * and force-static would hand next dev a stand-in URL on the wrong port.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return registryRouteFiles().map((item) => ({ item }));
}

const HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
  // The CLI fetches from anywhere; a browser tool may too.
  "Access-Control-Allow-Origin": "*",
};

const SOURCES: Readonly<Record<string, string>> = TEMPLATE_SOURCES;

export async function GET(request: Request, { params }: { params: Promise<{ item: string }> }) {
  const { item } = await params;
  if (!item.endsWith(".json")) return new Response("Not found", { status: 404 });
  const name = item.slice(0, -".json".length);
  const origin = process.env.NODE_ENV === "development" ? new URL(request.url).origin : SITE_ORIGIN;
  const body =
    name === "registry" ? registryIndex(SOURCES, origin) : registryItem(name, SOURCES, origin);
  if (!body) return new Response("Not found", { status: 404 });
  return Response.json(body, { headers: HEADERS });
}
