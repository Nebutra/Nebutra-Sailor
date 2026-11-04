import { ConfigProvider, enUS, formatLabel, type Locale, zhCN } from "@nebutra/ui/config";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it } from "vitest";
import { AppShell } from "../../layout/app-shell";
import { ErrorState } from "../../layout/ErrorState";
import { LoadingState } from "../../layout/LoadingState";
import { DataTable } from "../../patterns/data-table";
import { Alert } from "../../primitives/alert";
import { Breadcrumb, BreadcrumbItem, BreadcrumbList } from "../../primitives/breadcrumb";
import { Button } from "../../primitives/button";
import { Calendar } from "../../primitives/calendar";
import { CodeBlock } from "../../primitives/code-block";
import { Combobox } from "../../primitives/combobox";
import { Command, CommandDialog, CommandInput, CommandResults } from "../../primitives/command";
import {
  BulkActionConfirmDialog,
  ConfirmDialog,
  DestructiveActionModal,
} from "../../primitives/confirm-dialog";
import { CopyButton, CopyIdButton } from "../../primitives/copy-button";
import { DataList } from "../../primitives/data-list";
import { DatePicker } from "../../primitives/date-picker";
import { Dialog, DialogContent, DialogTitle } from "../../primitives/dialog";
import { Dropzone } from "../../primitives/dropzone";
import { Error as ErrorSurface } from "../../primitives/error-message";
import { Input } from "../../primitives/input";
import { MultipleSelector } from "../../primitives/multiple-selector";
import { NumberField } from "../../primitives/number-field";
import { Pagination } from "../../primitives/pagination";
import { Select } from "../../primitives/select";
import { Sheet, SheetContent, SheetTitle } from "../../primitives/sheet";
import { ShowMore } from "../../primitives/show-more";
import { Slider } from "../../primitives/slider";
import { StatusDot } from "../../primitives/status-dot";
import { StepperNavigation, StepperProvider } from "../../primitives/stepper";
import { Toaster, useToasts } from "../../primitives/toaster";

/**
 * Every string a component renders on its own, three ways: the English it has always shown with
 * no provider, the zh-CN pack's string under `<ConfigProvider locale={zhCN}>`, and the caller's
 * own prop beating the pack. English is spelled out here, not read from the pack, so a changed
 * default fails this file instead of passing silently.
 */
interface Case {
  name: string;
  /** The component; `custom` is the explicit prop to pass when the case tests it. */
  ui: (custom?: string) => React.ReactNode;
  /** Resolves when `text` is on screen where this component puts that string. */
  find: (text: string) => Promise<unknown>;
  en: string;
  zh: string;
  /** False when the component takes no prop for this string. */
  explicit?: false;
}

const zh = zhCN.labels;
const CUSTOM = "Custom label";
const noop = () => {};
const button = (name: string) => screen.findByRole("button", { name });
const text = (value: string) => screen.findByText(value);
const steps = [
  { id: "a", title: "Account" },
  { id: "b", title: "Billing" },
];
const listColumns = [{ id: "name", header: "Name", cell: (row: { name: string }) => row.name }];
const tableColumns = [{ accessorKey: "name", header: "Name" }];

const cases: Case[] = [
  {
    name: "Pagination landmark",
    ui: (c) => (
      <Pagination previous={{ title: "Intro", href: "/a" }} {...(c ? { "aria-label": c } : {})} />
    ),
    find: (t) => screen.findByRole("navigation", { name: t }),
    en: "Page navigation",
    zh: zh.pagination.navigation,
  },
  {
    name: "Pagination caption",
    ui: (c) => (
      <Pagination previous={{ title: "Intro", href: "/a" }} {...(c ? { previousLabel: c } : {})} />
    ),
    find: text,
    en: "Previous",
    zh: zh.pagination.previous,
  },
  {
    name: "Pagination link name",
    ui: (c) => (
      <Pagination next={{ title: "Theming", href: "/b" }} {...(c ? { linkLabel: () => c } : {})} />
    ),
    find: (t) => screen.findByRole("link", { name: t }),
    en: "Go to next page: Theming",
    zh: formatLabel(zh.pagination.goToNext, { title: "Theming" }),
  },
  {
    name: "Combobox placeholder",
    ui: (c) => (
      <Combobox options={[{ value: "a", label: "Apple" }]} {...(c ? { placeholder: c } : {})} />
    ),
    find: text,
    en: "Select...",
    zh: zh.combobox.placeholder,
  },
  {
    name: "Combobox empty list",
    ui: (c) => (
      <Command>
        <Combobox.List {...(c ? { emptyMessage: c } : {})} />
      </Command>
    ),
    find: text,
    en: "No results found.",
    zh: zh.combobox.empty,
  },
  {
    name: "Select placeholder",
    ui: (c) => (
      <Select
        aria-label="Fruit"
        options={[{ value: "a", label: "Apple" }]}
        {...(c ? { placeholder: c } : {})}
      />
    ),
    find: text,
    en: "Select…",
    zh: zh.select.placeholder,
  },
  {
    name: "MultipleSelector remove",
    ui: (c) => (
      <MultipleSelector
        value={[{ value: "a", label: "Apple" }]}
        {...(c ? { removeLabel: () => c } : {})}
      />
    ),
    find: button,
    en: "Remove Apple",
    zh: formatLabel(zh.multipleSelector.remove, { label: "Apple" }),
  },
  {
    name: "MultipleSelector clear all",
    ui: (c) => (
      <MultipleSelector
        value={[{ value: "a", label: "Apple" }]}
        {...(c ? { clearAllLabel: c } : {})}
      />
    ),
    find: button,
    en: "Clear all",
    zh: zh.multipleSelector.clearAll,
  },
  {
    name: "CommandDialog title",
    ui: (c) => (
      <CommandDialog open {...(c ? { title: c } : {})}>
        <CommandInput aria-label="Search commands" />
      </CommandDialog>
    ),
    find: (t) => screen.findByRole("dialog", { name: t }),
    en: "Command menu",
    zh: zh.command.dialogTitle,
  },
  {
    name: "CommandResults count",
    ui: (c) => <CommandResults count={3} {...(c ? { label: () => c } : {})} />,
    find: text,
    en: "3 command results available.",
    zh: formatLabel(zh.command.results, { count: 3 }),
  },
  {
    name: "CommandResults count for a query",
    ui: (c) => <CommandResults count={2} search="doc" {...(c ? { label: () => c } : {})} />,
    find: text,
    en: "2 command results available for doc.",
    zh: formatLabel(zh.command.resultsFor, { count: 2, search: "doc" }),
  },
  {
    name: "Input password reveal",
    ui: (c) => (
      <Input type="password" revealable aria-label="Password" {...(c ? { revealLabel: c } : {})} />
    ),
    find: button,
    en: "Show password",
    zh: zh.input.showPassword,
  },
  {
    name: "Input clear",
    ui: (c) => (
      <Input clearable defaultValue="x" aria-label="Query" {...(c ? { clearLabel: c } : {})} />
    ),
    find: button,
    en: "Clear input",
    zh: zh.input.clear,
  },
  {
    name: "NumberField increment",
    ui: (c) => <NumberField aria-label="Seats" {...(c ? { incrementLabel: c } : {})} />,
    find: button,
    en: "Increase",
    zh: zh.numberField.increase,
  },
  {
    name: "NumberField decrement",
    ui: (c) => <NumberField aria-label="Seats" {...(c ? { decrementLabel: c } : {})} />,
    find: button,
    en: "Decrease",
    zh: zh.numberField.decrease,
  },
  {
    name: "DatePicker trigger",
    ui: (c) => <DatePicker aria-label="Due" {...(c ? { triggerLabel: c } : {})} />,
    find: button,
    en: "Open calendar",
    zh: zh.datePicker.openCalendar,
  },
  {
    name: "Calendar next month",
    ui: (c) => (
      <Calendar
        mode="single"
        defaultMonth={new Date(2026, 2, 1)}
        {...(c ? { labels: { labelNext: () => c } } : {})}
      />
    ),
    find: button,
    en: "Go to the Next Month",
    zh: "前往下个月",
  },
  {
    name: "Alert dismiss",
    ui: (c) => (
      <Alert close onClose={noop} {...(c ? { closeLabel: c } : {})}>
        Saved
      </Alert>
    ),
    find: button,
    en: "Dismiss",
    zh: zh.alert.dismiss,
  },
  {
    name: "ConfirmDialog confirm",
    ui: (c) => (
      <ConfirmDialog
        open
        onOpenChange={noop}
        title="Archive"
        onConfirm={noop}
        {...(c ? { confirmText: c } : {})}
      />
    ),
    find: button,
    en: "Confirm",
    zh: zh.confirmDialog.confirm,
  },
  {
    name: "ConfirmDialog cancel",
    ui: (c) => (
      <ConfirmDialog
        open
        onOpenChange={noop}
        title="Archive"
        onConfirm={noop}
        {...(c ? { cancelText: c } : {})}
      />
    ),
    find: button,
    en: "Cancel",
    zh: zh.confirmDialog.cancel,
  },
  {
    name: "DestructiveActionModal cancel",
    ui: (c) => (
      <DestructiveActionModal
        open
        title="Delete project"
        description="It cannot be restored."
        confirmLabel="Delete project"
        verificationPhrase="acme"
        onCancel={noop}
        onConfirm={noop}
        {...(c ? { cancelLabel: c } : {})}
      />
    ),
    find: button,
    en: "Cancel",
    zh: zh.confirmDialog.cancel,
  },
  {
    name: "BulkActionConfirmDialog cancel",
    ui: () => (
      <BulkActionConfirmDialog
        open
        onOpenChange={noop}
        action="archive"
        itemCount={2}
        itemType="projects"
        onConfirm={noop}
      />
    ),
    find: button,
    en: "Cancel",
    zh: zh.confirmDialog.cancel,
    explicit: false,
  },
  {
    name: "BulkActionConfirmDialog confirm",
    ui: () => (
      <BulkActionConfirmDialog
        open
        onOpenChange={noop}
        action="archive"
        itemCount={2}
        itemType="projects"
        onConfirm={noop}
      />
    ),
    find: button,
    en: "Confirm",
    zh: zh.confirmDialog.confirm,
    explicit: false,
  },
  {
    name: "Sheet close",
    ui: (c) => (
      <Sheet open>
        <SheetContent {...(c ? { closeLabel: c } : {})}>
          <SheetTitle>Panel</SheetTitle>
        </SheetContent>
      </Sheet>
    ),
    find: (t) => screen.findByRole("button", { name: t }),
    en: "Close",
    zh: zh.common.close,
  },
  {
    // Dialog lives in another module from the provider: the context has to be one instance.
    name: "Dialog close",
    ui: () => (
      <Dialog open>
        <DialogContent>
          <DialogTitle>Panel</DialogTitle>
        </DialogContent>
      </Dialog>
    ),
    find: button,
    en: "Close",
    zh: zh.common.close,
    explicit: false,
  },
  {
    name: "CopyButton icon-only name",
    ui: (c) => <CopyButton value="sk_live" showToast={false} {...(c ? { tooltipText: c } : {})} />,
    find: button,
    en: "Copy",
    zh: zh.copyButton.copy,
  },
  {
    name: "CopyIdButton name",
    ui: () => <CopyIdButton id="usr_1" showToast={false} />,
    find: button,
    en: "Copy ID",
    zh: zh.copyButton.copyId,
    explicit: false,
  },
  {
    name: "CodeBlock copy",
    ui: (c) => (
      <CodeBlock language="ts" {...(c ? { copyLabel: c } : {})}>
        {"const a = 1;"}
      </CodeBlock>
    ),
    find: button,
    en: "Copy code",
    zh: zh.codeBlock.copy,
  },
  {
    name: "Dropzone prompt",
    ui: (c) => <Dropzone onFiles={noop} {...(c ? { label: c } : {})} />,
    find: text,
    en: "Drop a file here or browse",
    zh: zh.dropzone.dropFile,
  },
  {
    name: "Dropzone prompt, several files",
    ui: (c) => <Dropzone multiple onFiles={noop} {...(c ? { label: c } : {})} />,
    find: text,
    en: "Drop files here or browse",
    zh: zh.dropzone.dropFiles,
  },
  {
    name: "Dropzone progress",
    ui: (c) => <Dropzone onFiles={noop} progress={40} {...(c ? { progressLabel: c } : {})} />,
    find: (t) => screen.findByRole("progressbar", { name: t }),
    en: "Upload progress",
    zh: zh.dropzone.progress,
  },
  {
    name: "Toaster region",
    ui: (c) => <Toaster {...(c ? { containerAriaLabel: c } : {})} />,
    // Sonner appends the hotkey hint to the name.
    find: (t) => screen.findByRole("region", { name: new RegExp(`^${t} `) }),
    en: "Notifications",
    zh: zh.toaster.notifications,
  },
  {
    name: "Breadcrumb landmark",
    ui: (c) => (
      <Breadcrumb {...(c ? { "aria-label": c } : {})}>
        <BreadcrumbList>
          <BreadcrumbItem>Home</BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    ),
    find: (t) => screen.findByRole("navigation", { name: t }),
    en: "breadcrumb",
    zh: zh.breadcrumb.navigation,
  },
  {
    name: "DataList empty",
    ui: (c) => (
      <DataList
        columns={listColumns}
        rows={[]}
        getRowKey={(row) => row.name}
        {...(c ? { emptyTitle: c } : {})}
      />
    ),
    find: text,
    en: "Nothing here",
    zh: zh.dataList.emptyTitle,
  },
  {
    name: "DataList error",
    ui: (c) => (
      <DataList
        columns={listColumns}
        rows={[]}
        getRowKey={(row) => row.name}
        error="Timed out"
        {...(c ? { errorTitle: c } : {})}
      />
    ),
    find: text,
    en: "Something went wrong",
    zh: zh.dataList.errorTitle,
  },
  {
    name: "DataList retry",
    ui: (c) => (
      <DataList
        columns={listColumns}
        rows={[]}
        getRowKey={(row) => row.name}
        error="Timed out"
        onRetry={noop}
        {...(c ? { retryLabel: c } : {})}
      />
    ),
    find: button,
    en: "Try again",
    zh: zh.dataList.retry,
  },
  {
    name: "DataTable search",
    ui: (c) => (
      <DataTable columns={tableColumns} data={[]} {...(c ? { searchPlaceholder: c } : {})} />
    ),
    find: (t) => screen.findByPlaceholderText(t),
    en: "Search...",
    zh: zh.dataTable.searchPlaceholder,
  },
  {
    name: "DataTable no results",
    ui: (c) => (
      <DataTable columns={tableColumns} data={[]} {...(c ? { noResultsMessage: c } : {})} />
    ),
    find: text,
    en: "No results found.",
    zh: zh.dataTable.noResults,
  },
  {
    name: "ErrorState title",
    ui: (c) => <ErrorState {...(c ? { title: c } : {})} />,
    find: text,
    en: "Couldn’t Load Resource",
    zh: zh.errorState.title,
  },
  {
    name: "ErrorState retry",
    ui: () => <ErrorState onRetry={noop} />,
    find: button,
    en: "Try Again",
    zh: zh.errorState.retry,
    explicit: false,
  },
  {
    name: "LoadingState status",
    ui: (c) => <LoadingState {...(c ? { message: c } : {})} />,
    find: (t) => screen.findByRole("status", { name: t }),
    en: "Loading",
    zh: zh.common.loading,
  },
  {
    name: "ShowMore collapsed",
    ui: (c) => (
      <ShowMore
        expanded={false}
        controls="rows"
        hiddenCount={3}
        onExpandedChange={noop}
        {...(c ? { collapsedLabel: c } : {})}
      />
    ),
    find: button,
    en: "Show 3 More",
    zh: formatLabel(zh.showMore.showCount, { count: 3 }),
  },
  {
    name: "ShowMore collapsed without a count",
    ui: (c) => (
      <ShowMore
        expanded={false}
        controls="rows"
        onExpandedChange={noop}
        {...(c ? { collapsedLabel: c } : {})}
      />
    ),
    find: button,
    en: "Show More",
    zh: zh.showMore.showMore,
  },
  {
    name: "ShowMore expanded",
    ui: (c) => (
      <ShowMore
        expanded
        controls="rows"
        onExpandedChange={noop}
        {...(c ? { expandedLabel: c } : {})}
      />
    ),
    find: button,
    en: "Show Less",
    zh: zh.showMore.showLess,
  },
  {
    name: "StepperNavigation back",
    ui: (c) => (
      <StepperProvider steps={steps}>
        <StepperNavigation {...(c ? { prevLabel: c } : {})} />
      </StepperProvider>
    ),
    find: button,
    en: "Previous",
    zh: zh.stepper.previous,
  },
  {
    name: "StepperNavigation forward",
    ui: (c) => (
      <StepperProvider steps={steps}>
        <StepperNavigation {...(c ? { nextLabel: c } : {})} />
      </StepperProvider>
    ),
    find: button,
    en: "Next",
    zh: zh.stepper.next,
  },
  {
    name: "StepperNavigation finish",
    ui: (c) => (
      <StepperProvider steps={steps} initialStep={1}>
        <StepperNavigation {...(c ? { finishLabel: c } : {})} />
      </StepperProvider>
    ),
    find: button,
    en: "Finish",
    zh: zh.stepper.finish,
  },
  {
    name: "Error request id",
    ui: (c) => (
      <ErrorSurface errorId="req_123" {...(c ? { errorIdLabel: c } : {})}>
        Failed
      </ErrorSurface>
    ),
    find: (t) => text(`${t}: req_123`),
    en: "Request ID",
    zh: zh.errorMessage.requestId,
  },
  {
    name: "Slider fallback name",
    ui: (c) => <Slider defaultValue={50} {...(c ? { "aria-label": c } : {})} />,
    find: (t) => screen.findByRole("slider", { name: t }),
    en: "Slider value",
    zh: zh.slider.value,
  },
  {
    name: "StatusDot state word",
    ui: (c) => <StatusDot label state="READY" {...(c ? { labels: { ready: c } } : {})} />,
    find: text,
    en: "Ready",
    zh: zh.statusDot.ready,
  },
  {
    name: "StatusDot sentence",
    ui: (c) => <StatusDot state="BUILDING" {...(c ? { labels: { buildingTitle: c } } : {})} />,
    find: (t) => screen.findByLabelText(t),
    en: "This deployment is building.",
    zh: formatLabel(zh.statusDot.buildingTitle, { subject: zh.statusDot.subject }),
  },
  {
    name: "AppShell sidebar landmark",
    ui: (c) => (
      <AppShell sidebar={<span>Nav</span>} {...(c ? { primaryNavLabel: c } : {})}>
        Body
      </AppShell>
    ),
    find: (t) => screen.findByRole("complementary", { name: t }),
    en: "Primary",
    zh: zh.appShell.primaryNavigation,
  },
];

function renderWith(ui: React.ReactNode, locale?: Locale) {
  return render(locale ? <ConfigProvider locale={locale}>{ui}</ConfigProvider> : ui);
}

describe("built-in strings", () => {
  describe.each(cases)("$name", ({ ui, find, en, zh: chinese, explicit }) => {
    it("keeps its English without a provider", async () => {
      renderWith(ui());
      await find(en);
    });

    it("follows the zh-CN pack under ConfigProvider", async () => {
      expect(chinese).not.toBe(en);
      renderWith(ui(), zhCN);
      await find(chinese);
    });

    it.skipIf(explicit === false)("lets an explicit prop beat the pack", async () => {
      renderWith(ui(CUSTOM), zhCN);
      await find(CUSTOM);
    });
  });
});

describe("built-in formatting", () => {
  it("formats a DatePicker display format in the pack's language", () => {
    const { unmount } = renderWith(
      <DatePicker aria-label="Due" defaultValue="2026-03-05" displayFormat="PPP" />,
    );
    expect(screen.getByLabelText("Due")).toHaveValue("March 5th, 2026");
    unmount();

    renderWith(<DatePicker aria-label="Due" defaultValue="2026-03-05" displayFormat="PPP" />, zhCN);
    expect(screen.getByLabelText("Due")).toHaveValue("2026年3月5日");
  });

  it("hands NumberField the pack's BCP-47 code, and a locale prop still wins", () => {
    const german: Locale = { ...enUS, code: "de-DE" };
    const { unmount } = renderWith(<NumberField aria-label="Rate" defaultValue={1234.5} />, german);
    expect(screen.getByLabelText("Rate")).toHaveValue("1234,5");
    unmount();

    renderWith(<NumberField aria-label="Rate" defaultValue={1234.5} locale="en-US" />, german);
    expect(screen.getByLabelText("Rate")).toHaveValue("1234.5");
  });

  it("words Dropzone rejections from the pack", async () => {
    renderWith(<Dropzone accept="image/png" onFiles={noop} />, zhCN);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["x"], "notes.txt", { type: "text/plain" })] },
    });
    await screen.findByText(formatLabel(zh.dropzone.rejectedType, { name: "notes.txt" }));
  });

  it("labels the undo action of a toast from the pack", async () => {
    function Trigger() {
      const toasts = useToasts();
      return (
        <Button onClick={() => toasts.message({ text: "Archived", onUndoAction: noop })}>
          Archive
        </Button>
      );
    }
    renderWith(
      <>
        <Toaster />
        <Trigger />
      </>,
      zhCN,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("Archive"));
    });
    await button(zh.toaster.undo);
  });
});
