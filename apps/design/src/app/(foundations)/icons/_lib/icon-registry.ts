/**
 * Every icon the package exports, read once: the component, the drawing tree
 * it renders, how that drawing is painted, and its place in the catalog.
 *
 * Built from `Object.keys` on the package at module load, so a regenerated set
 * shows up here with no list to edit. The package also exports one type, which
 * has no runtime value and is skipped.
 */

import * as AllIcons from "@nebutra/icons";
import type * as React from "react";
import { buildCatalog, type CatalogEntry } from "./icon-catalog";
import { type Drawing, drawingOf, iconTree, type SvgNode } from "./icon-svg";

export type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement> & { size?: number }>;

export interface IconRecord {
  name: string;
  Icon: IconComponent;
  tree: SvgNode;
  drawing: Drawing;
  /**
   * Width, cap and join can be changed. Only on stroked icons, and never on a
   * brand mark, whose proportions belong to its owner.
   */
  strokeEditable: boolean;
}

const RECORDS = new Map<string, IconRecord>();
const drawn: { name: string; drawing: Drawing["kind"] }[] = [];

for (const [name, value] of Object.entries(AllIcons)) {
  const tree = iconTree(value);
  if (!tree) continue;
  const drawing = drawingOf(tree);
  RECORDS.set(name, {
    name,
    Icon: value as unknown as IconComponent,
    tree,
    drawing,
    strokeEditable: false,
  });
  drawn.push({ name, drawing: drawing.kind });
}

export const CATALOG: readonly CatalogEntry[] = buildCatalog(drawn);

export const STROKE_EDITABLE: ReadonlySet<string> = new Set(
  CATALOG.filter((entry) => entry.drawing === "stroke" && entry.category !== "brands").map(
    (entry) => entry.name,
  ),
);
for (const name of STROKE_EDITABLE) {
  const record = RECORDS.get(name);
  if (record) record.strokeEditable = true;
}

export const ICON_COUNT = RECORDS.size;

export function iconRecord(name: string): IconRecord | undefined {
  return RECORDS.get(name);
}

export function isIcon(name: string): boolean {
  return RECORDS.has(name);
}
