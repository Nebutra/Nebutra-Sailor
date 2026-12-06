/** Empty-chart controls share the same button contract as every account surface. */

import { Button } from "@nebutra/ui/primitives/canonical";
import { type CSSProperties, useId } from "react";
import { GLYPH_MATRIX_BANDS, MATRIX_CELLS } from "./glyph-matrix";
import type { MarketShortcutId } from "./quick-start";

export interface WorkbenchEmptyProps {
  dataLoading: boolean;
  shortcutLoading: boolean;
  dataError: string | null;
  shortcutError: string;
  chartReady: boolean;
  hasSelection: boolean;
  shortcuts: readonly { id: MarketShortcutId; label: string }[];
  onSelect: (id: MarketShortcutId) => void;
  onCancel: () => void;
  onRetry: () => void;
  onHelp: (returnFocus: HTMLElement) => void;
}

function KcqMatrixField() {
  const patternId = useId();
  return (
    <svg
      className="kcq-matrix"
      data-slot="kcq-matrix"
      viewBox={`0 0 ${MATRIX_CELLS} ${MATRIX_CELLS}`}
      width={42}
      height={42}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={patternId} width="1" height="1" patternUnits="userSpaceOnUse">
          <circle className="kcq-matrix-ground" cx="0.5" cy="0.5" r="0.14" />
        </pattern>
      </defs>
      <rect width={MATRIX_CELLS} height={MATRIX_CELLS} fill={`url(#${patternId})`} />
      {GLYPH_MATRIX_BANDS.map((d, band) => (
        <path
          key={band}
          className="kcq-matrix-band"
          style={{ ["--band" as string]: String(band) } as CSSProperties}
          d={d}
        />
      ))}
    </svg>
  );
}

export function WorkbenchEmpty(props: WorkbenchEmptyProps) {
  const transitioning =
    props.hasSelection && !props.dataError && !props.shortcutError && !props.shortcutLoading;
  const busy = props.dataLoading || props.shortcutLoading || transitioning;
  const error = busy ? "" : props.dataError || props.shortcutError;
  const hasActions =
    props.shortcutLoading || Boolean(!busy && props.dataError && props.hasSelection) || !busy;
  return (
    <div className="chart-empty" data-busy={busy ? "" : undefined}>
      <div className="chart-empty-status" role="status" aria-live="polite">
        {busy && <KcqMatrixField />}
        <h1 className={busy ? "kcq-label-shimmer" : undefined}>
          {props.dataLoading || transitioning
            ? "正在加载行情"
            : props.shortcutLoading
              ? "正在查找商品"
              : error
                ? "行情暂时不可用"
                : "选择商品，开始研究"}
        </h1>
        {error && <p>{error}</p>}
      </div>
      {props.chartReady && !props.hasSelection && !busy && (
        <fieldset className="chart-empty-actions" aria-label="快捷打开市场">
          {props.shortcuts.map((shortcut) => (
            <Button
              key={shortcut.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => props.onSelect(shortcut.id)}
            >
              {shortcut.label}
            </Button>
          ))}
        </fieldset>
      )}
      {hasActions && (
        <div className="chart-empty-actions">
          {props.shortcutLoading && (
            <Button type="button" variant="outline" size="sm" onClick={props.onCancel}>
              取消搜索
            </Button>
          )}
          {!busy && props.dataError && props.hasSelection && (
            <Button type="button" variant="outline" size="sm" onClick={props.onRetry}>
              重新加载行情
            </Button>
          )}
          {!busy && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={(event) => props.onHelp(event.currentTarget)}
            >
              如何开始研究
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
