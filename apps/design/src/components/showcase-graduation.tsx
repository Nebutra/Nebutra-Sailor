import { Check, Cross } from "@nebutra/icons";
import { LocaleText } from "@/components/locale-provider";
import {
  type Evidence,
  GRADUATION_CRITERIA,
  GRADUATION_LABELS,
  type GraduationAudit,
  type GraduationCriterion,
  MIN_CONSUMERS,
} from "@/lib/showcase-model";

const GRADUATION_LABELS_ZH: Record<GraduationCriterion, { label: string; rule: string }> = {
  consumers: {
    label: "真实生产引用",
    rule: `至少被组件库以外的 ${MIN_CONSUMERS} 个生产应用或包实际导入调用。`,
  },
  tokens: {
    label: "全链路令牌化",
    rule: "色彩、时长与缓动曲线均源自设计令牌，无硬编码色值。",
  },
  reducedMotion: {
    label: "减弱动态无障碍",
    rule: "完整响应 prefers-reduced-motion 系统无障碍偏好。",
  },
  budget: {
    label: "合成器性能预算",
    rule: "仅动画化 transform 与 opacity，无常驻 Canvas 或 WebGL 渲染循环。",
  },
  staticFallback: {
    label: "静态首帧降级",
    rule: "在减弱动态或图形上下文不可用时平滑落位至精心设计的静态画面。",
  },
};

function sanitizeAuditNoteEn(note: string): string {
  const cleaned = note.replace(/\s*Used by [^.]+\.?$/i, "").trim();
  return cleaned || note;
}

function localizeAuditNoteZh(note: string): string {
  if (note === "Not audited.") {
    return "尚未完成逐项源码门禁核验。";
  }
  const cleaned = sanitizeAuditNoteEn(note);
  if (cleaned.startsWith("Presets come from")) {
    return "预设源自品牌动效令牌；减弱动态模式下自动降级为 0.15s 淡入，仅使用 transform 与 opacity。";
  }
  if (cleaned.startsWith("Static gradient layers")) {
    return "静态多层弥散背景均取自 primary 与中性/蓝色阶令牌，无持续动画开销。";
  }
  if (cleaned.startsWith("currentColor dots")) {
    return "圆点继承 currentColor，减弱动态下跳过发光动画；每个圆点对应独立 SVG 节点，大面积渲染开销待定量收敛。";
  }
  if (cleaned.startsWith("Parks at offset 0")) {
    return "减弱动态模式下静止停靠在起始偏移量 0；长时间连续滚动的合成器开销待补测。";
  }
  if (cleaned.startsWith("Tone colours come from")) {
    return "光束色阶取自组件令牌并接入 useReducedMotion；静态降级画面待进一步核验。";
  }
  return cleaned;
}

/**
 * The graduation bar, shown with the evidence for one entry.
 *
 * Three states, not two: met, not met, and not checked. An effect nobody has
 * audited is not a failing effect, and a list of red crosses would say so.
 */
function Mark({ value }: { value: Evidence | "unmet" }) {
  if (value === true) {
    return (
      <span className="text-success-strong">
        <Check aria-hidden="true" size={14} />
        <span className="sr-only">
          <LocaleText en="Met" zh="已满足" />
        </span>
      </span>
    );
  }
  if (value === false || value === "unmet") {
    return (
      <span className="text-destructive-strong">
        <Cross aria-hidden="true" size={14} />
        <span className="sr-only">
          <LocaleText en="Not met" zh="未满足" />
        </span>
      </span>
    );
  }
  return (
    <span className="text-muted-foreground">
      <span aria-hidden="true">?</span>
      <span className="sr-only">
        <LocaleText en="Not checked" zh="待核验" />
      </span>
    </span>
  );
}

export function GraduationChecklist({ audit }: { audit: GraduationAudit }) {
  const noteEn = sanitizeAuditNoteEn(audit.note);
  const noteZh = localizeAuditNoteZh(audit.note);

  return (
    <div className="flex flex-col gap-3">
      <ul className="m-0 flex list-none flex-col divide-y divide-hairline rounded-[var(--radius-lg)] border border-hairline bg-card p-0">
        {GRADUATION_CRITERIA.map((criterion) => {
          const en = GRADUATION_LABELS[criterion];
          const zh = GRADUATION_LABELS_ZH[criterion];
          const value: Evidence | "unmet" =
            criterion === "consumers"
              ? audit.consumers >= MIN_CONSUMERS
                ? true
                : "unmet"
              : audit[criterion];
          return (
            <li className="flex items-start gap-3 px-4 py-3" key={criterion}>
              <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center">
                <Mark value={value} />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-foreground text-sm">
                  <LocaleText en={en.label} zh={zh.label} />
                  {criterion === "consumers" ? (
                    <span className="ms-2 font-mono text-muted-foreground text-xs tabular-nums">
                      <LocaleText
                        en={`${audit.consumers} / ${MIN_CONSUMERS}`}
                        zh={`${audit.consumers} / ${MIN_CONSUMERS}`}
                      />
                    </span>
                  ) : null}
                </span>
                <span className="text-muted-foreground text-xs">
                  <LocaleText en={en.rule} zh={zh.rule} />
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-muted-foreground text-xs">
        <LocaleText en={`Audit note: ${noteEn}`} zh={`核验记录：${noteZh}`} />
      </p>
    </div>
  );
}
