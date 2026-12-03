"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@nebutra/ui/primitives";

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

/** Accessible disclosure list built on the shared Base UI Accordion primitive. */
export function StarterFaqList({ items }: { items: FaqEntry[] }) {
  const firstId = items[0]?.id;
  return (
    <Accordion defaultValue={firstId ? [firstId] : []} className="border-y border-border">
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger className="py-5 text-left text-foreground">
            {item.question}
          </AccordionTrigger>
          <AccordionContent keepMounted className="pb-5 text-pretty text-sm leading-relaxed">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
