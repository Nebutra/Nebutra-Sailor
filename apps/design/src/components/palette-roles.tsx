"use client";

import { WarningFill } from "@nebutra/icons";
import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  ColorPickerPopover,
  Input,
  Toggle,
} from "@nebutra/ui/primitives";
import * as React from "react";
import { formatOklch, hexToOklch, type Oklch, oklchToHex } from "@/lib/color/oklch";
import { parseColor } from "@/lib/color/parse";
import type { LockableRoleId, SemanticPalette, SemanticRole } from "@/lib/color/semantic";
import { Chip } from "../app/(tokens)/tokens/_components/primitives";
import { SwatchStrip } from "./palette-swatches";

const ROLE_NAME: Record<string, string> = {
  success: "Success",
  warning: "Warning",
  danger: "Danger",
};

function seedLabel(seed: Oklch): string {
  return `L ${seed.l.toFixed(2)} · C ${seed.c.toFixed(3)} · H ${seed.h.toFixed(0)}°`;
}

/** Hex when the lock is exactly a hex, `oklch()` when it is not. */
function fieldText(seed: Oklch): string {
  const hex = oklchToHex(seed);
  const back = hexToOklch(hex);
  const exact = Math.abs(back.l - seed.l) < 1e-6 && Math.abs(back.c - seed.c) < 1e-6;
  return exact ? hex : formatOklch(seed);
}

function LockField({
  role,
  onLock,
}: {
  role: SemanticRole;
  onLock: (id: LockableRoleId, seed: Oklch | null) => void;
}) {
  const id = role.id as LockableRoleId;
  const [text, setText] = React.useState(() => fieldText(role.seed));
  const valid = parseColor(text) !== null;

  return (
    <div className="flex items-center gap-2">
      <ColorPickerPopover
        onChange={(hex) => {
          setText(hex);
          onLock(id, hexToOklch(hex));
        }}
        triggerClassName="size-8 shrink-0 rounded-md"
        value={oklchToHex(role.seed)}
      />
      <Input
        aria-invalid={valid ? undefined : true}
        aria-label={`${role.label} locked colour`}
        autoComplete="off"
        className="min-w-0 font-mono"
        onChange={(event) => {
          setText(event.target.value);
          const parsed = parseColor(event.target.value);
          if (parsed) onLock(id, parsed.oklch);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setText(fieldText(role.seed));
        }}
        size="sm"
        spellCheck={false}
        value={text}
      />
    </div>
  );
}

function RoleRow({
  role,
  onLock,
}: {
  role: SemanticRole;
  onLock: (id: LockableRoleId, seed: Oklch | null) => void;
}) {
  const lockable = role.id !== "brand";
  return (
    <li className="grid gap-x-6 gap-y-3 border-border border-b py-4 last:border-b-0 lg:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)_14rem] lg:items-center">
      <div className="min-w-0">
        <p className="m-0 flex items-center gap-2 font-medium text-foreground text-sm">
          {role.label}
          {role.id === "brand" ? <Chip tone="accent">seed</Chip> : null}
          {role.locked ? <Chip tone="warn">locked</Chip> : null}
        </p>
        <p className="m-0 text-muted-foreground text-xs">{role.use}</p>
        <p className="m-0 mt-1 font-mono text-muted-foreground text-2xs tabular-nums">
          <bdi>{seedLabel(role.seed)}</bdi>
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-muted-foreground text-2xs lg:sr-only">Light</span>
        <SwatchStrip label={`${role.label}, light ladder`} steps={role.light} />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-muted-foreground text-2xs lg:sr-only">Dark</span>
        <SwatchStrip label={`${role.label}, dark ladder`} steps={role.dark} />
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        {lockable ? (
          <>
            <Toggle
              checked={role.locked}
              direction="switch-first"
              labelCasing="normal"
              onCheckedChange={(checked) =>
                onLock(role.id as LockableRoleId, checked ? role.seed : null)
              }
            >
              {role.locked ? "Locked" : "Follows the brand"}
            </Toggle>
            {role.locked ? <LockField onLock={onLock} role={role} /> : null}
          </>
        ) : (
          <p className="m-0 text-muted-foreground text-xs">Set by the seed above.</p>
        )}
      </div>
    </li>
  );
}

/**
 * The whole semantic set at a glance. Each role is a full ladder of its own;
 * a role that follows the brand moves with the seed, a locked one stays put.
 */
export function PaletteRoles({
  palette,
  onLock,
}: {
  palette: SemanticPalette;
  onLock: (id: LockableRoleId, seed: Oklch | null) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      {palette.collisions.length > 0 ? (
        <Alert appearance="light" role="status" size="sm" variant="warning">
          <AlertIcon>
            <WarningFill />
          </AlertIcon>
          <AlertContent>
            <AlertTitle>A status reads as the brand</AlertTitle>
            <AlertDescription>
              {palette.collisions
                .map(
                  (collision) =>
                    `${ROLE_NAME[collision.role] ?? collision.role} sits ${collision.distance.toFixed(0)}° from the brand hue`,
                )
                .join("; ")}
              . Next to a primary button it can be mistaken for one. Lock it to a hue further away,
              or keep it and lean on icons and wording.
            </AlertDescription>
          </AlertContent>
        </Alert>
      ) : null}
      <div
        aria-hidden="true"
        className="hidden gap-x-6 border-border border-b pb-2 text-muted-foreground text-xs lg:grid lg:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)_14rem]"
      >
        <span>Role</span>
        <span>Light, 1 → 12</span>
        <span>Dark, 1 → 12</span>
        <span>Lock</span>
      </div>
      <ul className="m-0 list-none p-0">
        {palette.roles.map((role) => (
          <RoleRow key={role.id} onLock={onLock} role={role} />
        ))}
      </ul>
    </div>
  );
}
