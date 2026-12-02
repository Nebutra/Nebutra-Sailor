"use client";

/**
 * Interaction state × size/density, for one component.
 *
 * The third axis, light and dark, is the tab's own preview-theme bar: this
 * matrix lives inside it, so choosing Split renders the whole grid in both
 * themes side by side.
 */

import { cn } from "@nebutra/ui/utils";
import type * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import { ComponentSection } from "./component-section";

export interface MatrixAxis {
  id: string;
  label: string;
}

const ROW_LABELS_ZH: Record<string, string> = {
  Size: "尺寸",
  Density: "密度",
  Tone: "色调",
  Variant: "变体",
  Side: "方向",
  Direction: "方向",
  Orientation: "方向",
  Appearance: "外观",
  Mode: "模式",
};

const COL_LABELS_ZH: Record<string, string> = {
  Default: "默认",
  Disabled: "禁用",
  Loading: "加载中",
  Invalid: "校验错误",
  Error: "异常",
  Empty: "空值",
  Filled: "已填写",
  "Read-only": "只读",
  Checked: "已选中",
  Unchecked: "未选中",
  Indeterminate: "半选",
  Active: "激活",
  Inactive: "未激活",
  Selected: "已选",
};

export function ComponentStatesMatrix({
  columns,
  rows,
  render,
  rowsLabel,
  note,
  cellClassName,
}: {
  /** Interaction states, left to right. */
  columns: readonly MatrixAxis[];
  /** Sizes or density steps, top to bottom. */
  rows: readonly MatrixAxis[];
  render: (row: string, column: string) => React.ReactNode;
  /** Header over the row labels: "Size", "Density". */
  rowsLabel: string;
  note?: React.ReactNode;
  cellClassName?: string;
}) {
  const { isZh, t } = useDesignLocale();
  const localizedRowsLabel = isZh ? (ROW_LABELS_ZH[rowsLabel] ?? rowsLabel) : rowsLabel;

  return (
    <ComponentSection
      note={
        <p>
          {note ??
            t(
              "Every cell is the live component — hover, press, and Tab focus are all testable directly.",
              "每个单元格均为真实可交互组件，支持直接悬停、按压与 Tab 键聚焦测试。",
            )}{" "}
          {t(
            <>
              Use <strong className="font-medium text-foreground">Split</strong> above to inspect
              both themes at once.
            </>,
            <>
              切换上方 <strong className="font-medium text-foreground">双栏对比</strong>{" "}
              可同屏检视深浅双主题。
            </>,
          )}
        </p>
      }
      title="States"
      titleZh="状态矩阵"
    >
      {/* Keep absolutely positioned assistive text inside the scroll container. */}
      <div className="relative min-w-0 max-w-full overflow-x-auto rounded-lg border border-hairline bg-card shadow-xs">
        <table className="w-full min-w-max border-collapse">
          <thead>
            <tr className="border-hairline border-b bg-muted/30">
              <th
                className="sticky start-0 z-[1] bg-background px-4 py-2 text-start font-medium text-muted-foreground text-xs"
                scope="col"
              >
                {localizedRowsLabel}
              </th>
              {columns.map((column) => (
                <th
                  className="px-4 py-2 text-start font-medium text-muted-foreground text-xs"
                  key={column.id}
                  scope="col"
                >
                  {isZh ? (COL_LABELS_ZH[column.label] ?? column.label) : column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-hairline border-b last:border-b-0" key={row.id}>
                <th
                  className="sticky start-0 z-[1] bg-card px-4 py-4 text-start align-middle font-medium font-mono text-foreground text-xs"
                  scope="row"
                >
                  {row.label}
                </th>
                {columns.map((column) => (
                  <td className={cn("px-4 py-4 align-middle", cellClassName)} key={column.id}>
                    <div className="flex min-w-max items-center">{render(row.id, column.id)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ComponentSection>
  );
}
