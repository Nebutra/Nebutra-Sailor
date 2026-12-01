import { glass } from "@dicebear/collection";
import { createAvatar } from "@dicebear/core";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  type AvatarSize,
} from "@nebutra/ui/primitives/canonical";

const glassAvatarCache = new Map<string, string>();

/**
 * Deterministic local DiceBear "glass" SVG data URI aligned with apps/web:
 * zero external network calls, private seed handling, and consistent identity across reloads.
 */
export function dicebearAvatarUrl(seed: string | null | undefined): string {
  const normalized = (seed ?? "").trim().toLowerCase() || "nebutra";
  const cached = glassAvatarCache.get(normalized);
  if (cached) return cached;
  const uri = createAvatar(glass, { seed: normalized, radius: 50 }).toDataUri();
  glassAvatarCache.set(normalized, uri);
  return uri;
}

export interface IdentityAvatarProps {
  size: AvatarSize;
  src?: string | null | undefined;
  seed: string | null | undefined;
  title: string;
  decorative?: boolean;
  className?: string;
}

export function IdentityAvatar({
  size,
  src,
  seed,
  title,
  decorative = false,
  className,
}: IdentityAvatarProps) {
  const fallbackUri = dicebearAvatarUrl(seed || title);
  const trimmedSrc = src?.trim() || undefined;
  const classes = ["identity-avatar", className].filter(Boolean).join(" ");

  return (
    <Avatar
      size={size}
      title={decorative ? undefined : title}
      aria-hidden={decorative || undefined}
      className={classes}
    >
      {trimmedSrc ? <AvatarImage src={trimmedSrc} alt={decorative ? "" : title} /> : null}
      <AvatarFallback
        size={size}
        aria-label={decorative ? undefined : title}
        aria-hidden={decorative || undefined}
        className="identity-avatar-fallback"
      >
        <img
          src={fallbackUri}
          alt=""
          aria-hidden="true"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
        />
      </AvatarFallback>
    </Avatar>
  );
}
