"use client";

/**
 * Docs assistant chat widget. Calls the gateway endpoint
 * (backends/gateway/src/routes/docs/chat.ts) via `src/lib/gateway-client.ts`.
 *
 * Hides entirely when NEXT_PUBLIC_GATEWAY_URL wasn't baked into this build,
 * and falls back to a "not configured" notice if the gateway answers that
 * way (no LLM provider key set) — see `isGatewayConfigured()`.
 */
import { brand } from "@nebutra/brand/metadata";
import { Cross, Message, PaperAirplane } from "@nebutra/icons";
import { Button, Input } from "@nebutra/ui/primitives";
import { Fragment, type ReactNode, useEffect, useRef, useState } from "react";
import { askDocsAssistant, type ChatMessage, isGatewayConfigured } from "@/lib/gateway-client";

const COPY = {
  en: {
    trigger: "Ask AI",
    title: "Ask the docs",
    closeLabel: "Close docs assistant",
    emptyPrompt: (name: string) => `Ask a question about ${name} Sailor — answered from the docs.`,
    youLabel: "You",
    docsLabel: "Docs",
    thinking: "Thinking…",
    placeholder: "Ask a question…",
    sendLabel: "Send",
  },
  zh: {
    trigger: "AI 问答",
    title: "文档问答",
    closeLabel: "关闭文档助手",
    emptyPrompt: (name: string) => `询问关于 ${name} Sailor 的任何问题——回答基于官方文档。`,
    youLabel: "你",
    docsLabel: "文档助手",
    thinking: "思考中…",
    placeholder: "输入你的问题…",
    sendLabel: "发送",
  },
} as const;

function isSafeHref(href: string): boolean {
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const parsed = new URL(href);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Lightweight, zero-dependency inline Markdown renderer (code, bold, italic, links).
 * Uses pure React elements — never `dangerouslySetInnerHTML`.
 */
function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[([^\]\n]+)\]\(([^)\s]+)\))/g;
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(pattern)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push(text.slice(lastIndex, idx));
    }

    const full = match[0];
    if (full.startsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-fd-muted px-1 py-0.5 font-mono text-xs text-fd-foreground"
        >
          {full.slice(1, -1)}
        </code>,
      );
    } else if (full.startsWith("**")) {
      tokens.push(
        <strong key={key++} className="font-semibold text-fd-foreground">
          {full.slice(2, -2)}
        </strong>,
      );
    } else if (full.startsWith("*")) {
      tokens.push(<em key={key++}>{full.slice(1, -1)}</em>);
    } else if (full.startsWith("[")) {
      const label = match[2] ?? "";
      const href = match[3] ?? "";
      if (isSafeHref(href)) {
        const isExternal = href.startsWith("http://") || href.startsWith("https://");
        tokens.push(
          <a
            key={key++}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noreferrer noopener" : undefined}
            className="font-medium text-fd-primary underline underline-offset-2"
          >
            {label}
          </a>,
        );
      } else {
        tokens.push(label);
      }
    }

    lastIndex = idx + full.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

/**
 * Structured Markdown renderer for assistant replies: fenced code blocks,
 * headings, unordered/ordered lists, and paragraphs.
 */
function MarkdownMessage({ content }: { content: string }) {
  const blocks: ReactNode[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (/^```/.test(line.trim())) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // consume closing fence
      blocks.push(
        <pre
          key={key++}
          className="overflow-x-auto rounded-md border bg-fd-muted p-2 font-mono text-xs text-fd-foreground"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      blocks.push(
        <p key={key++} className="font-semibold text-fd-foreground">
          {renderInline(headingMatch[2])}
        </p>,
      );
      i += 1;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={key++} className="list-disc space-y-1 ps-4">
          {items.map((item, idx) => (
            <li key={`${key}-ul-${idx}`}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key++} className="list-decimal space-y-1 ps-4">
          {items.map((item, idx) => (
            <li key={`${key}-ol-${idx}`}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (coalesce consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^```/.test(lines[i].trim()) &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }
    blocks.push(
      <p key={key++} className="leading-relaxed">
        {paraLines.map((pl, idx) => (
          <Fragment key={`${key}-p-${idx}`}>
            {idx > 0 ? <br /> : null}
            {renderInline(pl)}
          </Fragment>
        ))}
      </p>,
    );
  }

  return <div className="space-y-2">{blocks}</div>;
}

export function AskAiWidget({ lang = "en" }: { lang?: string }) {
  const copy = lang === "zh" ? COPY.zh : COPY.en;
  const [configured, setConfigured] = useState(isGatewayConfigured());
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConfigured(isGatewayConfigured());
  }, []);

  const messageCount = messages.length;
  useEffect(() => {
    if (messageCount > 0) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
    }
  }, [messageCount]);

  if (!configured) return null;

  async function send() {
    const content = input.trim();
    if (!content || pending) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setPending(true);
    setNotice(null);

    const result = await askDocsAssistant(next);
    if (result.configured) {
      setMessages([...next, { role: "assistant", content: result.reply }]);
    } else {
      setNotice(result.message);
    }
    setPending(false);
  }

  return (
    <div className="fixed bottom-4 end-4 z-[var(--layer-floating)]">
      {open ? (
        <div className="flex h-[28rem] w-80 sm:w-96 flex-col rounded-xl border bg-fd-card text-fd-card-foreground shadow-lg">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <p className="text-sm font-medium">{copy.title}</p>
            <Button
              type="button"
              variant="ghost"
              shape="square"
              iconSize="sm"
              aria-label={copy.closeLabel}
              onClick={() => setOpen(false)}
            >
              <Cross className="size-4" />
            </Button>
          </div>
          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
            {messages.length === 0 && (
              <p className="text-fd-muted-foreground">{copy.emptyPrompt(brand.name)}</p>
            )}
            {messages.map((m, i) => (
              <div
                key={`${m.role}-${i}`}
                className={
                  m.role === "user"
                    ? "rounded-lg bg-fd-muted/60 px-2.5 py-2 text-fd-foreground"
                    : "space-y-1 text-fd-muted-foreground"
                }
              >
                <p className="text-xs font-medium text-fd-foreground">
                  {m.role === "user" ? copy.youLabel : copy.docsLabel}
                </p>
                {m.role === "assistant" ? (
                  <MarkdownMessage content={m.content} />
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                )}
              </div>
            ))}
            {pending && <p className="text-fd-muted-foreground">{copy.thinking}</p>}
            {notice && <p className="text-fd-muted-foreground">{notice}</p>}
          </div>
          <form
            className="flex items-center gap-2 border-t p-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={copy.placeholder}
              className="flex-1"
              disabled={pending}
            />
            <Button
              type="submit"
              variant="ghost"
              shape="square"
              iconSize="sm"
              aria-label={copy.sendLabel}
              disabled={pending || !input.trim()}
            >
              <PaperAirplane className="size-4" />
            </Button>
          </form>
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          shape="circle"
          shadow="md"
          onClick={() => setOpen(true)}
          prefix={<Message className="size-4" />}
        >
          {copy.trigger}
        </Button>
      )}
    </div>
  );
}
