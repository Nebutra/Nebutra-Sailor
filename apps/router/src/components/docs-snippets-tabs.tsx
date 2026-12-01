"use client";

import { CopyButton, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import { useState } from "react";

export interface DocsSnippetItem {
  id: string;
  title: string;
  code: string;
}

export function DocsSnippetsTabs({ items }: { items: readonly DocsSnippetItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "curl");

  if (items.length === 0) return null;

  return (
    <section className="mt-3 overflow-hidden rounded-[var(--radius-md)] border border-border bg-card">
      <Tabs value={activeId} onValueChange={setActiveId} size="sm" className="gap-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-2.5 py-2">
          <TabsList className="max-w-full">
            {items.map((item) => (
              <TabsTrigger key={item.id} value={item.id} className="text-xs">
                {item.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {items.map((item) =>
            item.id === activeId ? (
              <CopyButton key={item.id} value={item.code} size="tiny" variant="tertiary" />
            ) : null,
          )}
        </div>
        {items.map((item) => (
          <TabsContent key={item.id} value={item.id} className="mt-0">
            <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-foreground">
              <code>{item.code}</code>
            </pre>
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
