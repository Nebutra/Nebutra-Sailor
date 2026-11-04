---
"@nebutra/ui": patch
---

- DropdownMenu: Enter on an `asChild` trigger opens the menu and leaves it
  open. The trigger used to add its own key and mouse-down handlers on top of
  the menu's, so Enter opened it and the click Enter fires closed it again, and
  a mouse click reported the open change twice.
- SplitButton: the menu renders in a portal, so it now carries the
  `--split-button-*` variables itself; menu items had lost their gap, padding
  and radius.
- StatusDot: its status words, sentence and default subject come from the
  `statusDot` section of the UI labels, so `ConfigProvider` with `zhCN`
  translates them; a new `labels` prop overrides any of them.
- `@nebutra/ui/styles/sources.css` also scans the built `dist` output, so an
  app that installs the package from npm gets the primitives' utility classes.
