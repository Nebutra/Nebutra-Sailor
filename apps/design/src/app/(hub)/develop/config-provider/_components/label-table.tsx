"use client";

import { enUS, zhCN } from "@nebutra/ui/config";
import { Fragment } from "react";
import { Mono, Table, Td, Th, Tr } from "../../../../(tokens)/tokens/_components/primitives";

type Strings = Record<string, unknown>;

/** The packs are client data (the entry is a client module), so the table renders here. */
const SECTIONS = Object.entries(enUS.labels as unknown as Record<string, Strings>).map(
  ([section, strings]) => ({
    section,
    rows: Object.entries(strings).map(([key, english]) => ({
      key,
      english: String(english),
      chinese: String((zhCN.labels as unknown as Record<string, Strings>)[section]?.[key] ?? ""),
    })),
  }),
);

const KEY_COUNT = SECTIONS.reduce((sum, { rows }) => sum + rows.length, 0);

export function LabelTable() {
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-muted-foreground text-sm">
        The packs hold {KEY_COUNT} strings in {SECTIONS.length} sections, read from{" "}
        <Mono>enUS.labels</Mono> and <Mono>zhCN.labels</Mono> when the page renders.
      </p>
      <Table>
        <thead>
          <tr>
            <Th className="w-[34%] text-start">Key</Th>
            <Th className="text-start">English (enUS)</Th>
            <Th className="text-start">简体中文 (zhCN)</Th>
          </tr>
        </thead>
        <tbody>
          {SECTIONS.map(({ section, rows }) => (
            <Fragment key={section}>
              <tr className="border-border border-b">
                <Td className="pt-6 font-medium text-foreground text-sm" colSpan={3}>
                  <span dir="ltr">{section}</span>
                </Td>
              </tr>
              {rows.map((row, index) => (
                <Tr index={index} key={`${section}.${row.key}`}>
                  <Td>
                    <span dir="ltr">
                      <Mono>{`${section}.${row.key}`}</Mono>
                    </span>
                  </Td>
                  <Td className="text-foreground">
                    <bdi lang="en">{row.english}</bdi>
                  </Td>
                  <Td className="text-foreground">
                    <bdi lang="zh-CN">{row.chinese}</bdi>
                  </Td>
                </Tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </Table>
    </div>
  );
}
