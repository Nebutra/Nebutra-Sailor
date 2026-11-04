import type { Metadata } from "next";
import type { ComponentProps, ReactNode } from "react";
import { CodeSample } from "@/components/code-sample";
import {
  Mono,
  Note,
  PageHeader,
  Section,
  Table,
  Td,
  Th,
  Tr,
} from "../../../(tokens)/tokens/_components/primitives";
import { ConfigDemo } from "./_components/config-demo";
import { LabelTable } from "./_components/label-table";
import { INSTALL, NESTING, PACK, SERVER_LAYOUT } from "./_lib/samples";

export const metadata: Metadata = {
  title: "ConfigProvider",
  description:
    "Set the language and reading direction of every component at once: built-in strings, date and number formatting, and right-to-left keyboard navigation.",
};

/** Code reads left to right under an RTL page too. */
function Sample(props: ComponentProps<typeof CodeSample>) {
  return (
    <div className="min-w-0" dir="ltr">
      <CodeSample {...props} />
    </div>
  );
}

const PROPS: ReadonlyArray<{ name: string; type: string; does: ReactNode }> = [
  {
    name: "locale",
    type: "Locale",
    does: (
      <>
        A whole language: every built-in string, the BCP-47 code handed to <Mono>Intl</Mono>, and
        the calendar's month and weekday names. Setting it drops any <Mono>labels</Mono> from outer
        providers, since those were written for the outer language.
      </>
    ),
  },
  {
    name: "labels",
    type: "UiLabelMessages",
    does: (
      <>
        Any subset of the strings, laid over the locale's. Merged key by key with outer providers.
        Use it for an app's own catalog or a few one-off changes.
      </>
    ),
  },
  {
    name: "direction",
    type: '"ltr" | "rtl"',
    does: (
      <>
        Feeds Base UI's <Mono>DirectionProvider</Mono>, so arrow keys in Tabs, ToggleGroup and
        RadioGroup, and the Slider's maths, mirror. It does not set the <Mono>dir</Mono> attribute;
        layout follows that.
      </>
    ),
  },
];

const HOOKS: ReadonlyArray<{ name: string; returns: string; does: ReactNode }> = [
  {
    name: "useLocale()",
    returns: "Locale",
    does: "The pack in effect with every labels catalog merged in. enUS when no provider set one.",
  },
  {
    name: "useConfig()",
    returns: "{ locale, direction }",
    does: "The resolved locale and reading direction around the caller.",
  },
  {
    name: 'useUiLabels("section")',
    returns: "the section's labels",
    does: "One component's strings, resolved the same way the built-in components resolve theirs.",
  },
  {
    name: "formatLabel(template, values)",
    returns: "string",
    does: (
      <>
        Fills <Mono>{"{name}"}</Mono> placeholders, for the templated strings such as{" "}
        <Mono>pagination.goToNext</Mono>.
      </>
    ),
  },
];

const NOT_LOCALIZED: ReadonlyArray<{ what: string; why: ReactNode }> = [
  {
    what: "Sentences built from your props",
    why: (
      <>
        BulkActionConfirmDialog's description and type-to-confirm prompt, DestructiveActionModal's
        "To confirm, type" prompt and ConfirmDeleteDialog's "Delete {"{itemType}"}" put your words
        into English word order. Pass <Mono>description</Mono>, <Mono>title</Mono> and{" "}
        <Mono>confirmLabel</Mono> in your language; their Cancel and Confirm buttons do follow the
        pack.
      </>
    ),
  },
  {
    what: "Editorial blocks",
    why: (
      <>
        <Mono>@nebutra/ui/editorial</Mono> renders on the server and cannot read a client context.
        Its eyebrows ("Key takeaways", "Written by") are props.
      </>
    ),
  },
  {
    what: "Shell patterns and AI primitives",
    why: (
      <>
        SidebarNav, UserMenu, WorkspaceSwitcher, ConsentCard, the feedback widget, the prompt box's
        input placeholder, and the agent tool cards still default to English. They take their labels
        as props today.
      </>
    ),
  },
  {
    what: "GitHubCalendar and RelativeTimeCard",
    why: "Both format dates in en-US whatever the locale. GitHubCalendar's legend and tooltip copy are English.",
  },
  {
    what: "Your data",
    why: (
      <>
        Cell values, column headers and option labels are yours to translate. DataTable sorts text
        with the locale's collation; it does not format the values in the cells.
      </>
    ),
  },
];

export default function ConfigProviderPage() {
  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/develop/config-provider" title="ConfigProvider">
        <p>
          One provider for the language and reading direction of every component. It sets the
          strings the components render on their own (empty states, pagination captions, calendar
          names, the accessible names of icon buttons), the locale they format dates and numbers
          with, and the direction keyboard navigation follows.
        </p>
        <p>
          Without it nothing changes: every component keeps the English it has always shown, and
          formatting keeps its old default.
        </p>
      </PageHeader>

      <Section
        title="What it sets"
        note={
          <p>
            Three props, each optional. A string resolves in a fixed order, later wins: the English
            default, then <Mono>locale</Mono>, then <Mono>labels</Mono>, then the component's own
            prop. A prop you pass is never overridden.
          </p>
        }
      >
        <Table>
          <thead>
            <tr>
              <Th className="w-32 text-start">Prop</Th>
              <Th className="w-44 text-start">Type</Th>
              <Th className="text-start">What it does</Th>
            </tr>
          </thead>
          <tbody>
            {PROPS.map((prop, index) => (
              <Tr index={index} key={prop.name}>
                <Td>
                  <Mono>{prop.name}</Mono>
                </Td>
                <Td>
                  <span dir="ltr">
                    <Mono>{prop.type}</Mono>
                  </span>
                </Td>
                <Td className="text-neutral-11">{prop.does}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section
        title="Install"
        note={
          <p>
            It ships with <Mono>@nebutra/ui</Mono> as its own entry, <Mono>@nebutra/ui/config</Mono>
            , so every other entry reads the same context. It is a client component: mount it in
            your client providers file, next to the theme provider. The packs are client data too,
            so a server layout hands over a language tag and the client file picks the pack.
          </p>
        }
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Sample caption="app/providers.tsx" code={INSTALL} />
          <Sample caption="app/[lang]/layout.tsx" code={SERVER_LAYOUT} />
        </div>
        <div className="mt-4">
          <Note>
            Set <Mono>lang</Mono> and <Mono>dir</Mono> on the <Mono>html</Mono> element as well. The
            provider mirrors keys and slider maths; the attribute mirrors layout. Where the two
            disagree, a component that measures its surroundings follows the nearest{" "}
            <Mono>dir</Mono> attribute. This site passes the header's direction toggle to the
            provider and to the document's <Mono>dir</Mono> together.
          </Note>
        </div>
      </Section>

      <Section
        title="Live demo"
        note={
          <p>
            Real components under one provider. Switch the language and every built-in string, the
            calendar and the date format change; switch the direction and the layout and the arrow
            keys mirror. Try ArrowRight in the calendar under RTL. The page titles and field labels
            are the demo's own copy, translated beside it, as an app would.
          </p>
        }
      >
        <div id="config-demo">
          <ConfigDemo />
        </div>
      </Section>

      <Section
        title="Nesting"
        note={
          <p>
            An inner provider overrides only what it sets. Leave out <Mono>direction</Mono> and it
            inherits; pass a new <Mono>locale</Mono> and the outer <Mono>labels</Mono> no longer
            apply.
          </p>
        }
      >
        <Sample code={NESTING} />
      </Section>

      <Section
        title="Hooks"
        note={<p>For your own components, so they read the same language as the built-in ones.</p>}
      >
        <Table>
          <thead>
            <tr>
              <Th className="w-64 text-start">Hook</Th>
              <Th className="w-48 text-start">Returns</Th>
              <Th className="text-start">Use</Th>
            </tr>
          </thead>
          <tbody>
            {HOOKS.map((hook, index) => (
              <Tr index={index} key={hook.name}>
                <Td>
                  <span dir="ltr">
                    <Mono>{hook.name}</Mono>
                  </span>
                </Td>
                <Td>
                  <span dir="ltr">
                    <Mono>{hook.returns}</Mono>
                  </span>
                </Td>
                <Td className="text-neutral-11">{hook.does}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      </Section>

      <Section
        title="Add a locale pack"
        note={
          <>
            <p>
              A pack is a plain object: a BCP-47 code, a react-day-picker locale, and every string.
              Type it with <Mono>satisfies Locale</Mono> and the compiler rejects a missing or extra
              key. Keep each <Mono>{"{placeholder}"}</Mono>: the component fills it in.
            </p>
            <p>
              For a few strings, pass <Mono>labels</Mono> instead. A pack is for a whole language.
              The packs that ship, <Mono>enUS</Mono> and <Mono>zhCN</Mono>, are tested to have
              exactly the same keys and placeholders.
            </p>
          </>
        }
      >
        <Sample caption="locales/ja-jp.ts" code={PACK} />
      </Section>

      <Section
        title="Every string"
        note={
          <p>
            The full key table, generated from the packs themselves rather than written by hand, so
            it cannot drift from what the components render.
          </p>
        }
      >
        <LabelTable />
      </Section>

      <Section
        title="What is not localized"
        note={<p>Said plainly, so nobody ships a half-translated screen by surprise.</p>}
      >
        <dl className="m-0 max-w-3xl">
          {NOT_LOCALIZED.map((item) => (
            <div
              className="grid gap-1 border-border border-t py-3 first:border-t-0 sm:grid-cols-[14rem_1fr] sm:gap-6"
              key={item.what}
            >
              <dt className="font-medium text-foreground text-sm">{item.what}</dt>
              <dd className="m-0 text-neutral-11 text-sm">{item.why}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
