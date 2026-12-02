// biome-ignore-all lint/a11y/noRedundantRoles: Below md the rows are display-overridden to stack, which drops native table semantics in Safari/VoiceOver; the explicit roles restore them.
"use client";

/**
 * The API section: one table per documented export, read from the library's
 * types (see lib/components/api-docs.ts), with nothing typed in by hand.
 *
 * Uses headless `Collapsible` disclosures and single-frame hairline dividers
 * so nested compound parts and inherited prop groups never stack cards inside
 * cards.
 */

import { ChevronDown } from "@nebutra/icons";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nebutra/ui/primitives";
import { cn } from "@nebutra/ui/utils";
import type * as React from "react";
import { useDesignLocale } from "@/components/locale-provider";
import type { ApiBlock, ApiProp, InheritedGroup } from "@/lib/components/api-docs";

const TH = "px-3 py-2 text-start font-medium text-muted-foreground text-xs";

export function ApiBlocks({ blocks, unresolved }: { blocks: ApiBlock[]; unresolved: string[] }) {
  const { t } = useDesignLocale();

  if (blocks.length === 0) {
    return (
      <p className="m-0 max-w-3xl text-muted-foreground text-sm">
        {t(
          "No component or function signature could be read from the source for ",
          "未能从源码解析出对应的组件或函数签名：",
        )}
        {unresolved.map((name) => (
          <code className="font-mono text-xs" key={name}>
            {name}
          </code>
        ))}
        .
      </p>
    );
  }

  const [primary, ...rest] = blocks;

  return (
    <div className="flex flex-col gap-8">
      {primary ? <Block block={primary} primary /> : null}
      {rest.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          <h3 className="m-0 text-foreground text-sm">{t("Related exports", "关联导出")}</h3>
          <div className="divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-card shadow-xs">
            {rest.map((block) => (
              <Disclosure
                key={block.name}
                meta={countLabel(block, t)}
                note={block.description}
                summary={block.name}
              >
                <Block block={block} nested />
              </Disclosure>
            ))}
          </div>
        </div>
      ) : null}
      {unresolved.length > 0 ? (
        <p className="m-0 text-muted-foreground text-xs">
          {t("Constants or non-component exports: ", "常量或非组件导出：")}
          {unresolved.map((name, i) => (
            <span key={name}>
              {i > 0 ? ", " : ""}
              <code className="font-mono">{name}</code>
            </span>
          ))}
          .
        </p>
      ) : null}
    </div>
  );
}

/** A type signature; when it was shortened for the table, the full one opens on hover or focus. */
function TypeCode({ type, full }: { type: string; full?: string | undefined }) {
  const code = <code className="break-words font-mono text-muted-foreground text-xs">{type}</code>;
  if (!full || full === type) return code;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <code
          className="break-words font-mono text-muted-foreground text-xs"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a tooltip trigger has to be reachable by keyboard
          tabIndex={0}
        >
          {type}
        </code>
      </TooltipTrigger>
      <TooltipContent className="max-w-[min(40rem,90vw)] break-words font-mono text-xs">
        {full}
      </TooltipContent>
    </Tooltip>
  );
}

function countLabel(block: ApiBlock, t: <T>(en: T, zh: T) => T): string {
  if (block.kind === "function") return t("function", "函数");
  const inherited = block.inherited.reduce((sum, g) => sum + g.props.length, 0);
  const own = t(
    `${block.props.length} ${block.props.length === 1 ? "prop" : "props"}`,
    `${block.props.length} 个属性`,
  );
  return inherited > 0 ? `${own} + ${t(`${inherited} inherited`, `${inherited} 项继承`)}` : own;
}

function Block({
  block,
  primary = false,
  nested = false,
}: {
  block: ApiBlock;
  primary?: boolean;
  nested?: boolean;
}) {
  const { t } = useDesignLocale();

  return (
    <div className={cn("flex flex-col", nested ? "gap-0" : "gap-4")}>
      {primary || (!nested && block.description) ? (
        <div className="flex flex-col gap-1">
          {primary ? (
            <h3 className="m-0 font-mono text-foreground text-base">{block.name}</h3>
          ) : null}
          {block.description ? (
            <p className="m-0 max-w-3xl text-neutral-11 text-sm">
              <Prose text={block.description} />
            </p>
          ) : null}
        </div>
      ) : nested && block.description ? (
        <p className="m-0 px-4 py-3 text-neutral-11 text-xs leading-relaxed">
          <Prose text={block.description} />
        </p>
      ) : null}

      {block.kind === "function" ? (
        <FunctionSignatures block={block} nested={nested} />
      ) : block.props.length > 0 ? (
        <PropsTable nested={nested} props={block.props} />
      ) : (
        <p className={cn("m-0 text-muted-foreground text-sm", nested && "px-4 py-3 text-xs")}>
          {t(
            "No own props — accepts the props of the wrapped primitive below.",
            "无自有属性，完整继承下方底层原语属性。",
          )}
        </p>
      )}

      {block.inherited.length > 0 ? (
        <div
          className={cn(
            "divide-y divide-hairline",
            nested
              ? "border-hairline border-t"
              : "overflow-hidden rounded-lg border border-hairline bg-card shadow-xs",
          )}
        >
          {block.inherited.map((group) => (
            <InheritedDisclosure
              defaultOpen={block.props.length === 0 && !group.source.startsWith("React")}
              group={group}
              key={group.source}
            />
          ))}
        </div>
      ) : null}

      {block.parts.length > 0 ? (
        <div className={cn("flex flex-col gap-2.5", nested && "border-hairline border-t p-4")}>
          <h4 className="m-0 font-medium text-foreground text-sm">{t("Parts", "复合子组件")}</h4>
          <div className="divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-card shadow-xs">
            {block.parts.map((part) => (
              <Disclosure
                key={part.name}
                meta={countLabel(part, t)}
                note={part.description}
                summary={part.name}
              >
                <Block block={part} nested />
              </Disclosure>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PropsTable({ props, nested = false }: { props: ApiProp[]; nested?: boolean }) {
  const { t } = useDesignLocale();

  return (
    <div
      className={cn(
        "overflow-x-auto",
        nested
          ? "border-hairline border-t first:border-t-0"
          : "overflow-hidden rounded-lg border border-hairline bg-card shadow-xs",
      )}
    >
      <table className="w-full border-collapse text-sm" role="table">
        <thead className="max-md:sr-only" role="rowgroup">
          <tr className="border-hairline border-b bg-muted/30" role="row">
            <th className={cn(TH, "w-[22%]")} role="columnheader" scope="col">
              {t("Prop", "属性")}
            </th>
            <th className={cn(TH, "w-[30%]")} role="columnheader" scope="col">
              {t("Type", "类型")}
            </th>
            <th className={cn(TH, "w-[14%]")} role="columnheader" scope="col">
              {t("Default", "默认值")}
            </th>
            <th className={TH} role="columnheader" scope="col">
              {t("Description", "说明")}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {props.map((prop) => (
            <PropRow key={prop.name} prop={prop} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PropRow({ prop }: { prop: ApiProp }) {
  const { t } = useDesignLocale();

  return (
    <tr
      className="border-hairline border-b align-top last:border-b-0 max-md:flex max-md:flex-col max-md:gap-1 max-md:px-4 max-md:py-3"
      role="row"
    >
      <td className="px-3 py-2.5 max-md:block max-md:p-0" role="cell">
        <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
          <code
            className={cn(
              "font-medium font-mono text-foreground text-xs",
              prop.deprecated !== null && "line-through decoration-muted-foreground",
            )}
          >
            {prop.name}
          </code>
          {prop.required ? (
            <span className="text-destructive-strong text-xs">{t("Required", "必填")}</span>
          ) : null}
          {prop.deprecated !== null ? (
            <span className="text-muted-foreground text-xs">{t("deprecated", "已弃用")}</span>
          ) : null}
        </span>
      </td>
      <td className="px-3 py-2.5 max-md:block max-md:p-0" role="cell">
        <TypeCode full={prop.typeFull} type={prop.type} />
      </td>
      <td className="px-3 py-2.5 max-md:block max-md:p-0" role="cell">
        {prop.defaultValue !== null ? (
          <code className="font-mono text-foreground text-xs">{prop.defaultValue}</code>
        ) : (
          <span className="text-muted-foreground text-xs">
            <span aria-hidden>–</span>
            <span className="sr-only">{t("No default", "无默认值")}</span>
          </span>
        )}
      </td>
      <td className="px-3 py-2.5 text-neutral-11 text-xs max-md:block max-md:p-0" role="cell">
        {prop.deprecated !== null && prop.deprecated !== "" ? `${prop.deprecated} ` : ""}
        <Prose text={prop.description} />
      </td>
    </tr>
  );
}

function FunctionSignatures({ block, nested = false }: { block: ApiBlock; nested?: boolean }) {
  const { t } = useDesignLocale();

  return (
    <div className={cn("flex flex-col", nested ? "gap-0" : "gap-4")}>
      <div
        className={cn(
          nested
            ? "border-hairline border-t first:border-t-0"
            : "overflow-hidden rounded-lg border border-hairline bg-card shadow-xs",
        )}
      >
        {block.signatures.map((signature) => (
          <pre
            className="m-0 overflow-x-auto border-hairline border-b px-4 py-3 font-mono text-foreground text-xs last:border-b-0"
            key={signature}
          >
            <code>{`${block.name}${signature}`}</code>
          </pre>
        ))}
      </div>
      {block.members.length > 0 ? (
        <div className={cn("flex flex-col gap-2", nested && "border-hairline border-t pt-3")}>
          <h4 className={cn("m-0 font-medium text-foreground text-sm", nested && "px-4")}>
            {t("Returns", "返回值")}
          </h4>
          <PropsTable nested={nested} props={block.members} />
        </div>
      ) : null}
    </div>
  );
}

function InheritedDisclosure({
  group,
  defaultOpen,
}: {
  group: InheritedGroup;
  defaultOpen: boolean;
}) {
  const { t } = useDesignLocale();
  const namesOnly = group.source.startsWith("React");

  return (
    <Disclosure
      defaultOpen={defaultOpen}
      meta={t(`${group.props.length} props`, `${group.props.length} 个属性`)}
      padded
      summary={t(`Inherited props · ${group.source}`, `继承属性 · ${group.source}`)}
    >
      {namesOnly ? (
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1">
          {group.props.map((p) => (
            <code className="font-mono text-muted-foreground text-xs" key={p.name}>
              {p.name}
            </code>
          ))}
        </p>
      ) : (
        <dl className="m-0 grid gap-x-6 gap-y-1.5 md:grid-cols-[minmax(0,14rem)_1fr]">
          {group.props.map((p) => (
            <div className="contents" key={p.name}>
              <dt>
                <code className="font-mono text-foreground text-xs">{p.name}</code>
              </dt>
              <dd className="m-0 mb-1.5 md:mb-0">
                <TypeCode full={p.typeFull} type={p.type} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Disclosure>
  );
}

function Disclosure({
  summary,
  meta,
  note,
  defaultOpen = false,
  padded = false,
  children,
}: {
  summary: string;
  meta?: string;
  note?: string | undefined;
  defaultOpen?: boolean;
  padded?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger className="group/disclosure flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-start transition-colors duration-micro hover:bg-muted/35">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="font-medium font-mono text-foreground text-xs">{summary}</span>
          {meta ? <span className="text-muted-foreground text-xs tabular-nums">{meta}</span> : null}
          {note ? (
            <span className="min-w-0 basis-full truncate text-muted-foreground text-xs md:basis-auto">
              {note}
            </span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-[transform,rotate] duration-flow ease-out group-data-[state=open]/disclosure:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent
        className={cn("border-hairline border-t bg-background/40", padded && "px-4 py-3.5")}
      >
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** JSDoc writes code in backticks; render it as code instead of showing the ticks. */
function Prose({ text }: { text: string }) {
  return text.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith("`") && part.endsWith("`") && part.length > 2 ? (
      <code className="font-mono text-foreground text-xs" key={`${index}:${part}`}>
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}
