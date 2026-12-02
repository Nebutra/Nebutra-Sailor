import { commandEntries } from "@/lib/nav";

export const dynamic = "force-static";

export function GET() {
  return Response.json(commandEntries(), {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
