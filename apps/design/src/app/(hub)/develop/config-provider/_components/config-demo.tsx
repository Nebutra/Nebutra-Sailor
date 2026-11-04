"use client";

import { ConfigProvider, enUS, type Locale, useConfig, useLocale, zhCN } from "@nebutra/ui/config";
import { Calendar, Combobox, DataList, DatePicker, Pagination } from "@nebutra/ui/primitives";
import * as React from "react";
import { Segmented } from "@/components/segmented";

const LANGUAGES = ["English", "中文"] as const;
const DIRECTIONS = ["LTR", "RTL"] as const;
type Language = (typeof LANGUAGES)[number];
type DirectionLabel = (typeof DIRECTIONS)[number];

const PACKS: Record<Language, Locale> = { English: enUS, 中文: zhCN };

/**
 * The demo's own copy: titles and field labels are the app's strings, not the components', so
 * the app translates them. Everything else on the card comes from the pack.
 */
const COPY: Record<
  Language,
  {
    previous: string;
    next: string;
    framework: string;
    due: string;
    project: string;
    owner: string;
  }
> = {
  English: {
    previous: "Installation",
    next: "Theming",
    framework: "Framework",
    due: "Due date",
    project: "Project",
    owner: "Owner",
  },
  中文: {
    previous: "安装",
    next: "主题",
    framework: "框架",
    due: "截止日期",
    project: "项目",
    owner: "负责人",
  },
};

const FRAMEWORKS = [
  { value: "next", label: "Next.js" },
  { value: "remix", label: "Remix" },
  { value: "astro", label: "Astro" },
  { value: "nuxt", label: "Nuxt" },
];

// A fixed day, so the server and the first client render agree.
const SELECTED_DAY = new Date(2026, 10, 4);

/** Strings nobody sees, read back from the pack in effect, so the switch visibly reaches them. */
function HiddenNames() {
  const { labels } = useLocale();
  const rows = [
    ["pagination.navigation", labels.pagination.navigation],
    ["datePicker.openCalendar", labels.datePicker.openCalendar],
    ["input.clear", labels.input.clear],
    ["numberField.increase", labels.numberField.increase],
  ] as const;
  return (
    <dl className="m-0 flex flex-col gap-2 text-sm">
      {rows.map(([key, value]) => (
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4" key={key}>
          <dt className="font-mono text-muted-foreground text-xs">
            <bdi dir="ltr">{key}</bdi>
          </dt>
          <dd className="m-0 text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="m-0 font-medium text-muted-foreground text-xs">{label}</p>
      {children}
    </div>
  );
}

export function ConfigDemo() {
  const inherited = useConfig().direction;
  const [language, setLanguage] = React.useState<Language>("English");
  // Until a direction is picked here, follow the page's.
  const [pickedDirection, setPickedDirection] = React.useState<DirectionLabel | null>(null);
  const directionLabel = pickedDirection ?? (inherited === "rtl" ? "RTL" : "LTR");
  const direction = directionLabel === "RTL" ? "rtl" : "ltr";
  const locale = PACKS[language];
  const copy = COPY[language];
  const [day, setDay] = React.useState<Date | undefined>(SELECTED_DAY);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-border border-b bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">locale</span>
          <Segmented
            label="Component language"
            onValueChange={setLanguage}
            options={LANGUAGES}
            value={language}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">direction</span>
          <Segmented
            label="Reading direction"
            mono
            onValueChange={setPickedDirection}
            options={DIRECTIONS}
            value={directionLabel}
          />
        </div>
        <code
          className="ms-auto hidden font-mono text-muted-foreground text-xs md:inline"
          dir="ltr"
        >
          {`<ConfigProvider locale={${language === "English" ? "enUS" : "zhCN"}} direction="${direction}">`}
        </code>
      </div>

      {/* The provider mirrors keys and slider maths; the attribute mirrors layout. Both, always. */}
      <div dir={direction} lang={locale.code}>
        <ConfigProvider direction={direction} locale={locale}>
          <div className="grid gap-8 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="flex min-w-0 flex-col gap-6">
              <Pagination
                next={{ title: copy.next, href: "#config-demo" }}
                previous={{ title: copy.previous, href: "#config-demo" }}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={copy.framework}>
                  <Combobox aria-label={copy.framework} options={FRAMEWORKS} width="100%" />
                </Field>
                <Field label={copy.due}>
                  <DatePicker aria-label={copy.due} defaultValue="2026-11-04" displayFormat="PPP" />
                </Field>
              </div>
              <DataList
                columns={[
                  { id: "project", header: copy.project, cell: (row: { id: string }) => row.id },
                  { id: "owner", header: copy.owner, cell: (row: { id: string }) => row.id },
                ]}
                getRowKey={(row) => row.id}
                label={copy.project}
                minBodyRows={2}
                rows={[]}
              />
              <div className="border-border border-t pt-4">
                <p className="m-0 mb-3 text-muted-foreground text-xs" dir="ltr" lang="en">
                  Accessible names from the same pack
                </p>
                <HiddenNames />
              </div>
            </div>
            <div className="flex justify-center lg:block">
              <Calendar
                className="rounded-lg border border-border bg-background"
                defaultMonth={SELECTED_DAY}
                mode="single"
                onSelect={setDay}
                selected={day}
              />
            </div>
          </div>
        </ConfigProvider>
      </div>
    </div>
  );
}
