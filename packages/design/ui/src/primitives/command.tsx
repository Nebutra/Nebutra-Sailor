"use client";

import { MagnifyingGlass as Search } from "@nebutra/icons";
import { Command as CommandPrimitive } from "cmdk";
import * as React from "react";
import { cn } from "../utils/cn";
import {
  commandFrameClassName,
  commandInputClassName,
  commandInputWrapperClassName,
} from "./command-styles";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./dialog";
import { Kbd } from "./kbd";
import { overlayPrimitiveClassNames } from "./overlay";

export type CommandProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive>;

export type CommandDialogProps = React.ComponentPropsWithoutRef<typeof Dialog> & {
  /** Palette content: a `CommandInput`, a `CommandList`, and any groups or items inside it. */
  children?: React.ReactNode;
  /**
   * Accessible name of the dialog, rendered as a visually hidden `DialogTitle`. Pass a
   * translated string.
   * @default "Command menu"
   */
  title?: React.ReactNode;
  /**
   * Accessible description of the dialog, rendered as a visually hidden `DialogDescription`.
   * Nothing is rendered when omitted.
   */
  description?: React.ReactNode;
  /**
   * Wrap focus from the last item back to the first, and the reverse, with the arrow keys.
   * Forwarded to the inner `Command`.
   * @default false
   */
  loop?: CommandProps["loop"];
  /**
   * Filter and sort items by the query. Turn it off when you filter the list yourself.
   * Forwarded to the inner `Command`.
   * @default true
   */
  shouldFilter?: CommandProps["shouldFilter"];
  /**
   * Custom scoring function: return 0 to hide an item, higher numbers rank first. Forwarded to
   * the inner `Command`.
   */
  filter?: CommandProps["filter"];
};

export type CommandInputProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>;

export type CommandListProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>;

export type CommandEmptyProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>;

export type CommandGroupProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>;

export type CommandSeparatorProps = React.ComponentPropsWithoutRef<
  typeof CommandPrimitive.Separator
>;

export type CommandItemProps = React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>;

export interface CommandShortcutProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Render each shortcut token as a separate Kbd key. */
  keys?: ReadonlyArray<React.ReactNode>;
  /** Accessible label for compact shortcut glyphs. */
  label?: string;
}

export interface CommandResultsProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Current visible result count. Pass from product state when known. */
  count?: number;
  /** Current search query, used only for the default screen-reader message. */
  search?: string;
  /** Custom screen-reader announcement. */
  label?: (count: number | undefined, search: string) => React.ReactNode;
}

/**
 * Command - A command palette / autocomplete component
 *
 * @description
 * Based on cmdk, provides a fast, composable command palette interface.
 * Can be used standalone or inside a dialog.
 *
 * @example Basic usage
 * ```tsx
 * <Command>
 *   <CommandInput placeholder="Search..." />
 *   <CommandList>
 *     <CommandEmpty>No results found.</CommandEmpty>
 *     <CommandGroup heading="Suggestions">
 *       <CommandItem>Calendar</CommandItem>
 *       <CommandItem>Search</CommandItem>
 *     </CommandGroup>
 *   </CommandList>
 * </Command>
 * ```
 *
 * @example In dialog
 * ```tsx
 * <CommandDialog open={open} onOpenChange={setOpen}>
 *   <CommandInput placeholder="Type a command..." />
 *   <CommandList>
 *     <CommandGroup heading="Actions">
 *       <CommandItem>New File</CommandItem>
 *       <CommandItem>Settings</CommandItem>
 *     </CommandGroup>
 *   </CommandList>
 * </CommandDialog>
 * ```
 */
const Command = ({
  className,
  ref,
  ...props
}: CommandProps & { ref?: React.Ref<React.ElementRef<typeof CommandPrimitive>> | undefined }) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      "flex h-full w-full flex-col overflow-hidden",
      overlayPrimitiveClassNames.commandFrame,
      className,
    )}
    {...props}
  />
);
Command.displayName = CommandPrimitive.displayName;

/**
 * Hosts a `Command` palette inside a modal `Dialog`, with no padding so the input sits flush
 * against the edge. Control it with the `open` and `onOpenChange` props it forwards to `Dialog`.
 * The dialog is named by a visually hidden title ("Command menu" unless you pass `title`), and
 * `loop`, `shouldFilter` and `filter` reach the inner `Command`.
 */
const CommandDialog = ({
  children,
  title = "Command menu",
  description,
  loop,
  shouldFilter,
  filter,
  ...props
}: CommandDialogProps) => {
  return (
    <Dialog {...props}>
      <DialogContent
        className={cn(
          overlayPrimitiveClassNames.modalSurface,
          overlayPrimitiveClassNames.commandDialogSurface,
        )}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {description ? (
          <DialogDescription className="sr-only">{description}</DialogDescription>
        ) : null}
        <Command
          className={commandFrameClassName}
          {...(loop !== undefined && { loop })}
          {...(shouldFilter !== undefined && { shouldFilter })}
          {...(filter !== undefined && { filter })}
        >
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Search field for the palette, with a leading magnifier icon. Typing filters the items under
 * the nearest `Command`; pass `value` and `onValueChange` to control the query.
 */
const CommandInput = ({
  className,
  ref,
  ...props
}: CommandInputProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.Input>> | undefined;
}) => (
  <div className={commandInputWrapperClassName} data-cmdk-input-wrapper="">
    <Search className="me-2 h-4 w-4 shrink-0 opacity-50" />
    <CommandPrimitive.Input ref={ref} className={cn(commandInputClassName, className)} {...props} />
  </div>
);
CommandInput.displayName = CommandPrimitive.Input.displayName;

/** Scrollable container for groups and items, capped at 300px tall. */
const CommandList = ({
  className,
  ref,
  ...props
}: CommandListProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.List>> | undefined;
}) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn("max-h-[300px] overflow-y-auto overflow-x-hidden", className)}
    {...props}
  />
);
CommandList.displayName = CommandPrimitive.List.displayName;

/** Message shown in place of the list while the current query matches no item. */
const CommandEmpty = ({
  ref,
  ...props
}: CommandEmptyProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.Empty>> | undefined;
}) => <CommandPrimitive.Empty ref={ref} className="py-6 text-center text-sm" {...props} />;
CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") {
    ref(value);
  } else if (ref && typeof ref === "object") {
    (ref as React.MutableRefObject<T | null>).current = value;
  }
}

function scrollWithinCommandList(target: HTMLElement) {
  const list = target.closest<HTMLElement>("[cmdk-list]");
  if (!list) return;
  const listRect = list.getBoundingClientRect();
  const itemRect = target.getBoundingClientRect();
  if (itemRect.top < listRect.top) {
    list.scrollTop -= listRect.top - itemRect.top;
  } else if (itemRect.bottom > listRect.bottom) {
    list.scrollTop += itemRect.bottom - listRect.bottom;
  }
}

/** Groups related items under an optional `heading`, hidden when none of its items match. */
const CommandGroup = ({
  className,
  ref,
  ...props
}: CommandGroupProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.Group>> | undefined;
}) => (
  <CommandPrimitive.Group
    ref={(node) => {
      if (node) {
        const heading = node.querySelector<HTMLElement>("[cmdk-group-heading]");
        if (heading) {
          heading.scrollIntoView = () => scrollWithinCommandList(heading);
        }
      }
      assignRef(ref, node);
    }}
    className={cn(
      "overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground",
      className,
    )}
    {...props}
  />
);
CommandGroup.displayName = CommandPrimitive.Group.displayName;

/** Hairline divider between groups, hidden while a query is filtering the list. */
const CommandSeparator = ({
  className,
  ref,
  ...props
}: CommandSeparatorProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.Separator>> | undefined;
}) => (
  <CommandPrimitive.Separator
    ref={ref}
    className={cn("-mx-1 h-px bg-border", className)}
    {...props}
  />
);
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

/**
 * One selectable row. The row under the cursor or arrow keys is marked `data-selected`;
 * `onSelect` fires on click or Enter, and `disabled` rows are skipped.
 */
const CommandItem = ({
  className,
  ref,
  ...props
}: CommandItemProps & {
  ref?: React.Ref<React.ElementRef<typeof CommandPrimitive.Item>> | undefined;
}) => (
  <CommandPrimitive.Item
    ref={(node) => {
      if (node) {
        node.scrollIntoView = () => scrollWithinCommandList(node);
      }
      assignRef(ref, node);
    }}
    className={cn(overlayPrimitiveClassNames.commandItem, className)}
    {...props}
  />
);
CommandItem.displayName = CommandPrimitive.Item.displayName;

const defaultResultsLabel = (count: number | undefined, search: string) => {
  if (typeof count !== "number") return "Command results updated.";
  if (search.trim().length === 0) return `${count} command results available.`;
  return `${count} command results available for ${search}.`;
};

/** Visually hidden live region that announces the result count to screen readers. */
const CommandResults = ({
  className,
  count,
  search = "",
  label = defaultResultsLabel,
  children,
  ref,
  ...props
}: CommandResultsProps & { ref?: React.Ref<HTMLDivElement> | undefined }) => (
  <div
    ref={ref}
    aria-atomic="true"
    aria-live="polite"
    className={cn("sr-only", className)}
    {...props}
  >
    {children ?? label(count, search)}
  </div>
);
CommandResults.displayName = "CommandResults";

const shortcutKeyId = (key: React.ReactNode) => {
  if (typeof key === "string" || typeof key === "number") return String(key);
  if (React.isValidElement(key) && key.key != null) return String(key.key);
  return String(key);
};

/** End-aligned shortcut hint for an item, drawn as one `Kbd` per key. */
const CommandShortcut = ({ className, keys, label, children, ...props }: CommandShortcutProps) => {
  const shortcutKeys = keys ?? (children != null ? [children] : []);

  return (
    <span
      className={cn("ms-auto flex shrink-0 items-center gap-1 text-muted-foreground", className)}
      {...props}
    >
      {label ? <span className="sr-only">{label}</span> : null}
      {shortcutKeys.map((key) => (
        <Kbd key={shortcutKeyId(key)} aria-hidden={label ? true : undefined} small>
          {key}
        </Kbd>
      ))}
    </span>
  );
};
CommandShortcut.displayName = "CommandShortcut";

export {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandResults,
  CommandSeparator,
  CommandShortcut,
};
