import {
  EXPORT_MODE_CHOICES,
  exportFileName,
  TOKEN_EXPORT_FORMATS,
} from "@nebutra/design-sync/serialize/formats";
import { CodeBlock } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import { Mono, Note, PageHeader, Section, Table, Td, Th, Tr } from "../_components/primitives";
import {
  type ExporterFormatId,
  type ExporterLanguage,
  TokenExporter,
} from "./_components/token-exporter";
import {
  EXPORT_BASE_PATH,
  EXPORT_INDEX_FILE,
  EXPORT_LANGUAGES,
  languageTokenModel,
} from "./_lib/export-model";

export const metadata: Metadata = {
  title: "Export — tokens",
  description:
    "Every design language's tokens as W3C DTCG, Figma Variables, Tailwind v4 or CSS custom properties, in light, dark or both, at fixed URLs a plugin or CLI can fetch.",
};

/** What each format does with modes, aliases and the values it cannot hold. */
const FORMAT_NOTES: Record<ExporterFormatId, { modes: string; aliases: string; leftOut: string }> =
  {
    dtcg: {
      modes:
        "Both modes: a 2025.10 resolver document, with mode-independent tokens in a base set and the rest under a mode modifier. One mode: a plain token file.",
      aliases: "Kept as {group.token} references when the target is exported with the same type.",
      leftOut:
        "Gradients, em lengths, linear() easings and plain strings, which DTCG has no type for.",
    },
    figma: {
      modes:
        "A Base collection with one mode for tokens that never change, and a Theme collection with Light and Dark.",
      aliases: "VARIABLE_ALIAS references to variables of the same type.",
      leftOut: "Shadows, gradients, easings and plain strings, which Figma variables cannot hold.",
    },
    tailwind: {
      modes:
        "Light on :root, what dark changes on .dark, and a dark variant that follows the class.",
      aliases: "var() references, as in the source.",
      leftOut: "Nothing. Tokens without a Tailwind namespace stay plain variables.",
    },
    css: {
      modes: "Light on :root, what dark changes on .dark.",
      aliases: "var() references, as in the source.",
      leftOut: "Nothing.",
    },
  };

const FETCH_EXAMPLE = `# Every file, with its language, format and mode
curl ${EXPORT_BASE_PATH}/${EXPORT_INDEX_FILE}

# Linear, both modes, as Figma Variables
curl ${EXPORT_BASE_PATH}/${exportFileName("linear", "figma", "both")}

# The default language's dark mode as a DTCG token file
curl ${EXPORT_BASE_PATH}/${exportFileName("factory", "dtcg", "dark")}`;

export default function TokenExportPage() {
  const languages: ExporterLanguage[] = EXPORT_LANGUAGES.map((language) => {
    const model = languageTokenModel(language.id);
    const tokens = model?.tokens ?? [];
    return {
      ...language,
      total: tokens.length,
      own: tokens.filter(
        (token) => token.origins.light === "language" || token.origins.dark === "language",
      ).length,
    };
  });
  const formats = TOKEN_EXPORT_FORMATS.map(({ id, label, description }) => ({
    id,
    label,
    description,
  }));
  const files: Record<string, string> = {};
  for (const language of EXPORT_LANGUAGES) {
    for (const format of TOKEN_EXPORT_FORMATS) {
      for (const mode of EXPORT_MODE_CHOICES) {
        files[`${language.id}:${format.id}:${mode}`] = exportFileName(language.id, format.id, mode);
      }
    }
  }

  return (
    <>
      <PageHeader eyebrow="Tokens / Export" title="Export">
        <p>
          Each design language's tokens as a file you can take into another tool: W3C DTCG, Figma
          Variables, a Tailwind v4 theme or plain CSS custom properties. Every file is also a fixed
          URL, so a plugin, the MCP server or a script can fetch it.
        </p>
      </PageHeader>

      <Section
        title="Export a file"
        note={
          <p>
            The language starts as the one the site is showing. The preview is the file itself,
            fetched from its URL.
          </p>
        }
      >
        <TokenExporter
          basePath={EXPORT_BASE_PATH}
          files={files}
          formats={formats}
          languages={languages}
        />
      </Section>

      <Section
        title="What each format holds"
        note={
          <p>
            The four files come from one token model, so they agree on every value. They differ in
            what the format can say.
          </p>
        }
      >
        <Table>
          <thead>
            <tr>
              <Th className="w-[16%] text-start">Format</Th>
              <Th className="text-start">Modes</Th>
              <Th className="w-[24%] text-start">Aliases</Th>
              <Th className="w-[24%] text-start">Left out</Th>
            </tr>
          </thead>
          <tbody>
            {TOKEN_EXPORT_FORMATS.map((format, index) => {
              const notes = FORMAT_NOTES[format.id];
              return (
                <Tr index={index} key={format.id}>
                  <Td className="align-top font-medium text-foreground">{format.label}</Td>
                  <Td className="align-top text-neutral-11">{notes.modes}</Td>
                  <Td className="align-top text-neutral-11">{notes.aliases}</Td>
                  <Td className="align-top text-neutral-11">{notes.leftOut}</Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
        <div className="mt-6">
          <Note>
            Figma does not open the Figma Variables file by itself. It is plain JSON, laid out for a
            plugin to create the collections, modes and variables through the Figma Plugin API:
            every variable first, then the values, so an alias always has a target.
          </Note>
        </div>
      </Section>

      <Section
        title="Fetch the files"
        note={
          <p>
            Every combination is built ahead of time. A name that is not in the list below returns
            404. <Mono>{`${EXPORT_BASE_PATH}/${EXPORT_INDEX_FILE}`}</Mono> lists every file with its
            language, format and mode.
          </p>
        }
      >
        <Table>
          <thead>
            <tr>
              <Th className="text-start">File name</Th>
              <Th className="text-start">Contents</Th>
            </tr>
          </thead>
          <tbody>
            {[
              ["<language>.resolver.json", "DTCG resolver document, light and dark"],
              ["<language>.<mode>.tokens.json", "DTCG token file, one mode"],
              ["<language>[.<mode>].figma.json", "Figma Variables"],
              ["<language>[.<mode>].tailwind.css", "Tailwind v4 theme"],
              ["<language>[.<mode>].css", "CSS custom properties"],
            ].map(([name = "", contents], index) => (
              <Tr index={index} key={name}>
                <Td>
                  <Mono>{name}</Mono>
                </Td>
                <Td className="text-neutral-11">{contents}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <p className="mt-4 mb-6 max-w-3xl text-neutral-11 text-sm">
          <Mono>{"<language>"}</Mono> is one of{" "}
          {EXPORT_LANGUAGES.map((language, index) => (
            <span key={language.id}>
              {index > 0 ? ", " : null}
              <Mono>{language.id}</Mono>
            </span>
          ))}
          . <Mono>{"<mode>"}</Mono> is <Mono>light</Mono> or <Mono>dark</Mono>; without it the file
          has both.
        </p>
        <CodeBlock filename="fetch.sh" language="bash">
          {FETCH_EXAMPLE}
        </CodeBlock>
      </Section>

      <Section
        title="Where the values come from"
        note={
          <p>
            Nothing on this page is a second copy of the tokens. Each file is built from the same
            four layers the stylesheet is, later layers winning.
          </p>
        }
      >
        <ol className="m-0 flex max-w-3xl list-decimal flex-col gap-2 ps-5 text-neutral-11 text-sm">
          <li>
            The DTCG source in <Mono>packages/design/design-tokens/tokens</Mono>, with the derived
            border tier and spring easings the build adds.
          </li>
          <li>
            The variables <Mono>styles.css</Mono> declares outside that source, such as gradients
            and easing aliases.
          </li>
          <li>
            <Mono>recipe.css</Mono>: the component recipe defaults.
          </li>
          <li>
            The design language's skin, from its Brand Package. The default language has none.
          </li>
        </ol>
        <p className="mt-4 mb-0 max-w-3xl text-neutral-11 text-sm">
          A unit test checks that the default language's export gives every variable in{" "}
          <Mono>styles.css</Mono> the value the stylesheet gives it. See{" "}
          <Link className="text-foreground underline underline-offset-4" href="/tokens/layers">
            Layers
          </Link>{" "}
          for which file is source and which is output.
        </p>
      </Section>
    </>
  );
}
