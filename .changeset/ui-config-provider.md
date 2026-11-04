---
"@nebutra/ui": minor
---

Add `@nebutra/ui/config`: one `ConfigProvider` for the language and reading
direction of every component. `locale` takes a whole language pack (`enUS` and
`zhCN` ship, typed by `Locale`), `labels` lays any subset of strings over it,
and `direction` feeds Base UI's `DirectionProvider`. A string resolves English
default, then locale, then labels, then the component's own prop, so a prop you
pass always wins. `useLocale`, `useConfig`, `useUiLabels` and `formatLabel`
give your own components the same strings.

The built-in strings of Pagination, Combobox, Select, MultipleSelector,
Command, Input, NumberField, Calendar, DatePicker, Alert, ConfirmDialog, Sheet,
CopyButton, CodeBlock, Dropzone, Toaster, Breadcrumb, DataList, ErrorState,
LoadingState, ShowMore, Stepper, ErrorMessage, AppShell, DataTable, Carousel,
Avatar, Dialog, ThemeToggle and ColorPicker now follow the pack. NumberField
and Calendar format with the pack's code and date locale, and DataTable sorts
with its collation. CopyButton and Dropzone gain label keys for their
announcements and rejection messages; `useCopyToClipboard` also returns
`messages`.

Without a provider every component renders the English it did before. Two
changes are visible without one: DatePicker now formats and parses with its
`locale` prop (it ignored it before), and the simple `EmptyState` form with an
`action` or `link` no longer logs React's missing-key warning.

Not localized yet: sentences composed from your props in
BulkActionConfirmDialog, DestructiveActionModal and ConfirmDeleteDialog,
editorial blocks, the shell patterns (SidebarNav, UserMenu,
WorkspaceSwitcher), ConsentCard, the feedback widget, AI tool primitives, and
the en-US date formatting in GitHubCalendar and RelativeTimeCard.
