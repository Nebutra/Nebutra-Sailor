"use client";

/**
 * Local-prototype image lookup. public/ip/index.json is produced by
 * scripts/sync-local-ip.py from officially-sourced art and is gitignored;
 * without it every lookup falls back so the app still runs.
 */
import { useEffect, useState } from "react";

interface IpIndex {
  works: Record<string, string>;
  characters: Record<string, string>;
}

let cache: IpIndex | null = null;

export function useIp(): IpIndex {
  const [ip, setIp] = useState<IpIndex>(cache ?? { works: {}, characters: {} });
  useEffect(() => {
    if (cache) return;
    fetch("/ip/index.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: IpIndex | null) => {
        cache = d ?? { works: {}, characters: {} };
        setIp(cache);
      })
      .catch(() => undefined);
  }, []);
  return ip;
}

export const workImage = (ip: IpIndex, id: string) => ip.works[id] ?? `/works/${id}.webp`;
export const characterImage = (ip: IpIndex, id: string) => ip.characters[id] ?? null;
