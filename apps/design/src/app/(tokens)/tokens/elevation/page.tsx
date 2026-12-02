import type { Metadata } from "next";
import { LocaleText } from "@/components/locale-provider";
import { type ElevationStep, effects, elevationRamp, type Mode } from "@/lib/tokens";
import { BothModes, Chip, Mono, PageHeader, Section, Table } from "../_components/primitives";
import { CollapsibleRawDrawer, CopyTokenPill } from "../_components/token-interactive";
import { SimpleRow, SimpleTableHead } from "../_components/token-rows";

export const metadata: Metadata = {
  title: "Elevation — Foundations",
  description:
    "Tight control shadows, ambient pools, and glass highlights calibrated independently per mode.",
};

function stepRole(cssVar: string): { en: string; zh: string } {
  if (cssVar.includes("ambient")) return { en: "Soft ambient", zh: "柔和环境光" };
  if (cssVar.includes("glass")) return { en: "Translucent glass", zh: "半透明毛玻璃" };
  if (cssVar.includes("glow")) return { en: "Accent glow", zh: "强调色微光" };
  if (cssVar.includes("sheen")) return { en: "Top-edge sheen", zh: "顶边内高光" };
  if (cssVar.endsWith("-xs") || cssVar.endsWith("-sm")) {
    return { en: "Control & card", zh: "基础控件与卡片" };
  }
  return { en: "Floating overlay", zh: "弹出菜单与浮层" };
}

function ElevationCard({ step }: { step: ElevationStep }) {
  const cssVar = step.token.cssVar ?? "";
  const copyTarget = step.use.utility ?? `var(--${cssVar})`;
  const role = stepRole(cssVar);
  return (
    <div className="min-w-0">
      <div
        className="flex h-28 flex-col justify-between rounded-panel border border-hairline bg-card p-3.5"
        style={{ boxShadow: step.token.resolved }}
      >
        <span className="text-2xs text-muted-foreground">
          <LocaleText en={role.en} zh={role.zh} />
        </span>
        <CopyTokenPill className="w-full" value={copyTarget} />
      </div>
    </div>
  );
}

function Ramp({ mode }: { mode: Mode }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {elevationRamp(mode).map((step) => (
        <ElevationCard key={step.token.cssVar} step={step} />
      ))}
    </div>
  );
}

export default function ElevationTokensPage() {
  const light = elevationRamp("light");
  const differing = light.filter((step) => step.otherMode !== null);
  const lightEffects = effects("light");

  return (
    <div>
      <PageHeader
        actions={
          <Chip tone="accent">
            {differing.length} / {light.length} mode-calibrated
          </Chip>
        }
        eyebrow="tokens / elevation"
        title="Elevation"
        titleZh="阴影层级"
      >
        <p>
          <LocaleText
            en="Shadows are rendered side by side in light and dark modes — dark surfaces pair deeper contact opacity with subtle inset highlights rather than mirroring light values."
            zh="亮暗双模式阴影独立校准并排呈现——暗色表面采用更深接触投影与微弱内高光，而非简单镜像亮色参数。"
          />
        </p>
      </PageHeader>

      <Section
        note={
          <p>
            <LocaleText
              en="xs–2xl serve daily controls and popovers; ambient-* suits spacious cards; glass-* and sheen finish translucent and inverted surfaces."
              zh="xs–2xl 用于日常控件与浮层菜单；ambient-* 适合舒展卡片；glass-* 与 sheen 用于毛玻璃和反色表面。"
            />
          </p>
        }
        title="Shadow gallery"
        titleZh="亮暗双模阴影画廊"
      >
        <BothModes render={(mode) => <Ramp mode={mode} />} />

        <CollapsibleRawDrawer
          count={light.length + lightEffects.length}
          labelEn="Inspect light vs. dark CSS box-shadow declarations"
          labelZh="查看亮暗双模 CSS box-shadow 底层声明"
        >
          <div className="space-y-8">
            <Table>
              <thead>
                <tr>
                  <th
                    className="border-hairline border-b pb-2.5 ps-0 font-medium text-muted-foreground text-xs"
                    scope="col"
                  >
                    <LocaleText en="Token" zh="令牌" />
                  </th>
                  <th
                    className="border-hairline border-b pb-2.5 ps-3 font-medium text-muted-foreground text-xs"
                    scope="col"
                  >
                    <LocaleText en="Light (:root)" zh="亮色 (:root)" />
                  </th>
                  <th
                    className="border-hairline border-b pb-2.5 ps-3 font-medium text-muted-foreground text-xs"
                    scope="col"
                  >
                    <LocaleText en="Dark (.dark)" zh="暗色 (.dark)" />
                  </th>
                </tr>
              </thead>
              <tbody>
                {light.map((step) => (
                  <tr className="border-hairline border-b last:border-b-0" key={step.token.cssVar}>
                    <td className="py-3 ps-0 align-top">
                      <CopyTokenPill value={step.use.utility ?? `var(--${step.token.cssVar})`} />
                      <div className="mt-1.5">
                        {step.otherMode === null ? (
                          <Chip tone="neutral">shared</Chip>
                        ) : (
                          <Chip tone="accent">mode-specific</Chip>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[20rem] py-3 ps-3 align-top">
                      <Mono className="break-words">{step.token.resolved}</Mono>
                    </td>
                    <td className="max-w-[20rem] py-3 ps-3 align-top">
                      <Mono className="break-words">{step.otherMode ?? step.token.resolved}</Mono>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>

            <div>
              <h3 className="m-0 mb-3 font-sans text-base text-foreground">
                <LocaleText en="Surface effect tokens" zh="辅助表面光效令牌" />
              </h3>
              <BothModes
                render={(mode) => (
                  <Table>
                    <SimpleTableHead />
                    <tbody>
                      {effects(mode).map((item, index) => (
                        <SimpleRow index={index} item={item} key={item.token.cssVar} />
                      ))}
                    </tbody>
                  </Table>
                )}
              />
            </div>
          </div>
        </CollapsibleRawDrawer>
      </Section>
    </div>
  );
}
