# `@nebutra/brand` — Design Spec

> Brand identity layer of the Nebutra-Sailor design system.
> Part of the [root DESIGN.md](../../DESIGN.md). Spec format: `design-md@2026.05`.

| Field | Value |
|------|------|
| Package | `@nebutra/brand` |
| Status | **Locked source data** — runtime apps consume `@nebutra/tokens`, not this package |
| Source files | `packages/design/brand/src/{positioning,metadata,motion}.ts`, `packages/design/brand/src/guidelines/{color,logo}.ts` |
| VI manual | `packages/design/brand/assets/vi/` (PDF + extracted markdown) |

---

## 1. Identity

### 1.1 Names

| Field | English | 中文 |
|------|---------|------|
| Brand name | Nebutra | 云毓智能 |
| Legal entity | Wuxi Nebutra Intelligence Technology Co., Ltd. | 无锡云毓智能科技有限公司 |
| Tagline | Ship AI products, not boilerplate. | AI原生·快速出海·即刻交付 |
| Repo description (≤160 chars) | "AI-native SaaS monorepo: Next.js 16 + Hono + Python services · Clerk · Stripe · multi-tenancy · K8s · OTel · design system" | — |

### 1.2 Voice & positioning

- **ICP (primary)**: AI founders building SaaS with 1–10-engineer teams.
- **ICP (secondary)**: SaaS engineering teams adopting AI features into existing products.
- **Anti-target**: large enterprise platform-engineering teams (the template makes opinionated choices they will override).

Voice is **technical, founder-empathic, anti-fluff**. Every claim in marketing copy must be backed by an actual package or service in the monorepo (see `packages/design/brand/src/positioning.ts` `pillars` array).

### 1.3 Logo

- Concept: geometric negative-space "N" forming an implicit hexagon — symbolizing stable scaffolding.
- Color meaning: blue→cyan gradient = cloud platform (云) nurturing intelligence (毓).
- Logo assets, clear-space rules, and minimum sizes are in `packages/design/brand/assets/vi/`.
- **Locked**: do not redraw the mark; do not change the gradient direction (135°).

### 1.4 Brand values

```
AI Native · Ship Fast · Open by Default · Global-Ready · Enterprise-Grade
```

---

## 2. Tokens (brand layer)

These are **TS source primitives**. The runtime equivalent lives in `@nebutra/tokens` — see [`packages/design/tokens/DESIGN.md`](../tokens/DESIGN.md).

### 2.1 Colors — locked anchors

| Anchor | Hex | 中文 | Role |
|--------|-----|------|------|
| `colors.primary[500]` | `#0033FE` | 云毓蓝 | Primary brand — tech & trust |
| `colors.accent[500]` | `#0BF1C3` | 云毓青 | Data flow, intelligence |

> Note: `packages/design/brand/src/guidelines/color.ts` exports a 50–950 scale per anchor. The accent scale uses slightly different green-bias values than the runtime `@nebutra/tokens` cyan scale; the **runtime tokens**, sourced from the `@nebutra/design-tokens` DTCG JSON (`packages/design/design-tokens/tokens/*.json`), are the source of truth for what ships in apps — `packages/design/tokens/styles.css` is the generated CSS those tokens compile to, not itself editable. The brand `guidelines/color.ts` is the **design data** for VI / print / Figma.

### 2.2 Brand gradient (Silk-Refraction diffuse system)

```css
radial-gradient(90% 140% at 74% 8%, rgb(255 255 255 / 0.38) 0%, rgb(186 245 255 / 0.18) 45%, transparent 75%),
radial-gradient(72% 115% at 14% 92%, rgb(30 78 242 / 0.34) 0%, transparent 70%),
linear-gradient(135deg, #0033FE 0%, #2B7EF5 14%, #33ACEA 50%, #2BD0DA 86%, #0BF1C3 100%)
```

Direction (135°), trademark corner anchors (`#0033FE` / `#0BF1C3`), and the 72% Glacier Silk cushion (`#2B7EF5 → #33ACEA → #2BD0DA`) are **locked**.

| Stop | Hex | Role |
|------|-----|------|
| 0% | `#0033FE` | 云毓蓝（历史主色锚点） |
| 14% | `#2B7EF5` | 温润丝绸缓冲起（压缩高饱和深蓝面积） |
| 50% | `#33ACEA` | 冰川天青中点（柔和折射中轴，消除荧光刺眼感） |
| 86% | `#2BD0DA` | 温润丝绸缓冲收（柔化荧光青尾） |
| 100% | `#0BF1C3` | 云毓青（历史辅色锚点） |

- **Dark mode (`.signature` / `brandGradient.signature`)**: Dark surfaces MUST remain pure achromatic `#0B0C0D` (zero darkened cyan surface tint). Brand gradient appears only at 5%–10% proportion on single keywords or 1px–2.5px progress beams via `linear-gradient(120deg, #4A82FF 0%, #33B6F2 50%, #2EE6CE 100%)` (WCAG ≥ 5.53:1 AA across all stops on `#0B0C0D`).
- **Logo dual-role discipline (`logo-color.svg` vs `logo-app.svg`)**:
  - **Brand Standard (`assets/logo/logo-color.svg` & `logo-horizontal-*` / `logo-vertical-*`)**: Preserves the original VI Brand Manual mark fill and unifies onto the v2.0 standard `毓` compliant glyph (legacy v1.0 classic `毓` archived in `assets/archive/logo-v1-classic/`).
  - **App-side Variant (`assets/logo/logo-app.svg`)**: Uses pure-vector **S2 + 彭罗斯三阶内井** concentric 3D radial gradients (`#052CF5 → #1952F5 → #2D8EF2 → #3AC6ED → #42E0DF` + Escher under-tuck ambient occlusion) for product app chrome (`web`, `router`, `forge`, `sailor-docs`) and browser favicons, with 0px silhouette modification.

#### Anti-harshness & dark-surface discipline

| Situation | Action |
|-----------|--------|
| **VI diffuse surfaces** (Hero / brand swatches) | Always use the 5-stop Glacier Silk formula + skylight refraction above (`colors.gradient.primary`). Never drop back to a raw 2-stop or harsh 3-stop neon ramp. |
| **Dark mode surfaces** | Keep surfaces pure `#0B0C0D` obsidian; **never** darken cyan (`#0BF1C3`) or smear translucent teal over dark cards (low-`L*` cyan collapses in sRGB chroma and looks muddy). Use `brandGradient.signature` on keywords/hairlines only. |
| **Product CTAs / buttons** | **Never** multi-stop brand fill. Use solid `--primary` / `Button` / `bg-primary`. Runtime `--brand-gradient` aliases solid primary on purpose. |

### 2.3 Motion language (`packages/design/brand/src/motion.ts`)

| Export | 中文 | Concept |
|--------|------|---------|
| `emerge` | 涌现 | Data materializing from the cloud (default entrance) |
| `flow` | 流动 | Data streaming through pipelines |
| `pulse` | 脉动 | System breathing / alive indicator |
| `float` | 漂浮 | Gentle vertical drift for floating UI |

```ts
export const emerge = {
  initial: { opacity: 0, y: 16, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  exit: { opacity: 0, y: -8, filter: "blur(4px)" },
  transition: { duration: 0.6, ease: brandEasing.brand },
} as const;
```

Easing: `brandEasing.brand = [0.16, 1, 0.3, 1]` (signature curve — locked).
Spring presets: `default | bouncy | heavy | gentle` (`packages/design/brand/src/motion.ts`).

---

## 3. Patterns

### 3.1 When to consume this package

| Use case | Import from |
|---------|------------|
| Marketing copy, README, og-image text | `@nebutra/brand` (`positioning`, `brand` metadata) |
| Custom motion outside `AnimateIn` | `@nebutra/brand` (`emerge`, `flow`, `pulse`, `brandEasing`, `brandMotion` — re-exported at root, no `/motion` subpath) |
| Logo SVG components | `@nebutra/brand/logo` (or `@nebutra/brand` — also re-exported at root) |
| **Anything in app runtime CSS** | **NOT** this package — use `@nebutra/tokens` |

### 3.2 Custom motion (rare — prefer `AnimateIn`)

```tsx
import { motion } from "@nebutra/ui/components";
import { emerge, brandEasing } from "@nebutra/brand";

<motion.div {...emerge}>
  <CustomFadeInElement />
</motion.div>
```

Default to `<AnimateIn preset="emerge">` from `@nebutra/ui/components` for 99% of cases.

---

## 4. Imports & Conventions

```ts
// positioning, motion, and the color guidelines are all re-exported from the
// package root — none of /positioning, /motion, /guidelines/color are in the
// exports map, so import everything from "@nebutra/brand" itself.
import { brand, colors, positioning, emerge, flow, pulse, brandMotion } from "@nebutra/brand";
```

### Forbidden in app runtime code

```tsx
// ❌ Importing brand color JS in app runtime — use CSS variables from @nebutra/tokens
import { colors } from "@nebutra/brand";
<div style={{ color: colors.primary[500] }} />

// ✅ CORRECT — use the runtime CSS variable
<div style={{ color: "var(--brand-primary)" }} />
```

The `@nebutra/brand` JS exports exist for **build-time tooling** (Figma sync, generators, README copy) — not runtime styling.

---

## 5. Theming

This layer does not participate in light/dark or multi-theme switching. Brand colors are the **anchors**; `@nebutra/theme` derives perceptual variants from them.

---

## 6. Versioning & Governance

| Surface | Status |
|--------|--------|
| Brand colors `#0033FE` / `#0BF1C3` | **Locked** — change requires a brand-level RFC |
| Tagline (EN/CN) | **Locked** |
| Logo geometry | **Locked** |
| Gradient angle/stops | **Locked** |
| `positioning.pillars[]` | Extensible — must be backed by an actual package/app |
| `useCases[]` | Extensible — must reflect real demos in the repo |
| Motion easing curves | **Locked** |
| Spring presets | Extensible — additions allowed, no renames |

### Governance check

```bash
pnpm --filter @nebutra/brand typecheck
node scripts/check-legal-keys.js   # validates brand metadata immutability
```

---

## 7. Open questions / review notes

- The brand `guidelines/color.ts` accent scale and the runtime `@nebutra/tokens` cyan scale have slightly different intermediate steps. Decide whether to consolidate to a single source of derivation (likely: runtime tokens become canonical, regenerate `guidelines/color.ts` from them).
- Logo SVG components are in `packages/design/brand/src/components/` but lack Storybook stories — recommend adding to the Foundation/Logo group.

---

← back to [root DESIGN.md](../../DESIGN.md) ·
peer specs: [tokens](../tokens/DESIGN.md) · [theme](../theme/DESIGN.md) · [ui](../ui/DESIGN.md)
