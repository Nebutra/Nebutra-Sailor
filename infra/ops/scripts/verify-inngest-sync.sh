#!/usr/bin/env bash
# Register the gateway's Inngest app with the self-hosted server and prove it took.
#
#   bash infra/ops/scripts/verify-inngest-sync.sh https://origin.nebutra.com
#
# 1. PUT <base>/api/inngest   the SDK POSTs its function list to INNGEST_BASE_URL
#                             (/fn/register); the answer is the server's own verdict.
# Fails (exit 1) on any non-200 sync, missing keys, or unreachable Inngest server.
# Prints no secret; the endpoint exposes only status metadata.
set -euo pipefail

base="${1:-${GATEWAY_URL:-}}"
if [ -z "$base" ]; then
  echo "usage: verify-inngest-sync.sh <gateway base url>" >&2
  exit 2
fi
url="${base%/}/api/inngest"
tries="${INNGEST_SYNC_TRIES:-6}"

fail() { echo "::error::$*" >&2; exit 1; }

tmp="$(mktemp)"
trap 'rm -f "$tmp"' EXIT

ok=0
for i in $(seq 1 "$tries"); do
  code="$(curl -sS -o "$tmp" -w '%{http_code}' --max-time 30 -X PUT "$url" || echo 000)"
  status="$(python3 -c 'import json,sys
try:
    d=json.load(open(sys.argv[1]))
    print("ok" if "registered" in str(d.get("message","")).lower() else d.get("message",""))
except Exception: print("")' "$tmp")"
  echo "PUT $url try $i -> http $code, ${status:-?}"
  if [ "$code" = "200" ] && [ "$status" = "ok" ]; then ok=1; break; fi
  sleep 10
done
case "${status:-}" in
  *"fetch failed"*)
    fail "Inngest sync failed against $url: the gateway could not reach the Inngest server (${status})." ;;
esac
[ "$ok" = "1" ] || fail "Inngest sync failed against $url (last http $code, status ${status:-?}). Check INNGEST_SIGNING_KEY / INNGEST_BASE_URL on the gateway."

echo "Inngest app synced."
