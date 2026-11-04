import {
  parseExportFileName,
  serializeTokens,
  tokenExportFormat,
} from "@nebutra/design-sync/serialize/formats";
import {
  EXPORT_INDEX_FILE,
  exportIndex,
  exportRouteFiles,
  languageTokenModel,
} from "../_lib/export-model";

/**
 * `/tokens/export/<language>[.<mode>].<format>`: the token exports as files,
 * for the Figma plugin, the MCP server and CLIs to fetch, and for the export
 * page's preview and download. `index.json` lists them all.
 *
 * Every file is prerendered at build time from generateStaticParams; with
 * dynamicParams off, any other name is a 404 rather than a runtime build.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return exportRouteFiles().map((file) => ({ file }));
}

const HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400",
  // A Figma plugin fetches from an iframe with a null origin.
  "Access-Control-Allow-Origin": "*",
};

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (file === EXPORT_INDEX_FILE) {
    return new Response(`${JSON.stringify(exportIndex(), null, 2)}\n`, {
      headers: { ...HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const parsed = parseExportFileName(file);
  const model = parsed ? languageTokenModel(parsed.language) : null;
  if (!parsed || !model) return new Response("Not found", { status: 404 });

  return new Response(serializeTokens(model, parsed.format, parsed.mode), {
    headers: {
      ...HEADERS,
      "Content-Type": `${tokenExportFormat(parsed.format).mime}; charset=utf-8`,
    },
  });
}
