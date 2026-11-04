import {
  LATEST_PROTOCOL_VERSION,
  SUPPORTED_PROTOCOL_VERSIONS,
} from "@modelcontextprotocol/sdk/types.js";
import { CopyButton, Tabs, TabsContent, TabsList, TabsTrigger } from "@nebutra/ui/primitives";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CommandLine } from "@/components/command-line";
import { StatusBadge } from "@/components/ecosystem-card";
import { ECOSYSTEM } from "@/lib/ecosystem";
import { clientSetups } from "@/lib/mcp/clients";
import { MAX_BODY_BYTES, MCP_PATH, MCP_URL, PROMPTS, RESOURCES, SERVER_NAME } from "@/lib/mcp/meta";
import { type ToolParameter, toolParameters } from "@/lib/mcp/tool-docs";
import { TOOLS } from "@/lib/mcp/tools";
import { SITE_NAME } from "@/lib/site";
import {
  Note,
  PageHeader,
  Section,
  Table,
  Td,
  Th,
  Tr,
} from "../../../(tokens)/tokens/_components/primitives";
import { ConfigFile } from "./_components/config-file";
import { ToolExplorer } from "./_components/tool-explorer";

export const metadata: Metadata = {
  title: "MCP server",
  description: `Connect a coding agent to ${SITE_NAME} over MCP: read-only tools for components, tokens, patterns and icons, answered from the data this site renders.`,
};

const ENTRY = ECOSYSTEM.find((item) => item.id === "mcp");

const prose =
  "text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

/** Inline code: kept on one line and left-to-right, so a flag or a date never splits. */
function Code({ children }: { children: ReactNode }) {
  return (
    <code className="whitespace-nowrap font-mono text-foreground text-ui" dir="ltr">
      {children}
    </code>
  );
}

/** A sentence from the data with `backticked` spans set as code. */
function Inline({ text }: { text: string }) {
  return text
    .split("`")
    .map((part, index) => (index % 2 === 1 ? <Code key={`${index}-${part}`}>{part}</Code> : part));
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-border border-t py-3 first:border-t-0 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <dt className="font-medium text-foreground text-sm">{term}</dt>
      <dd className="m-0 text-neutral-11 text-sm">{children}</dd>
    </div>
  );
}

function ParameterType({ parameter }: { parameter: ToolParameter }) {
  return (
    <>
      <code className="font-mono text-foreground text-ui">{parameter.type}</code>
      {parameter.values ? (
        <span className="mt-1 block max-w-xs font-mono text-muted-foreground text-xs" dir="ltr">
          {parameter.values.join(" | ")}
        </span>
      ) : null}
      {parameter.range ? (
        <span className="mt-1 block text-muted-foreground text-xs">{parameter.range}</span>
      ) : null}
    </>
  );
}

export default function McpPage() {
  const setups = clientSetups(SERVER_NAME, MCP_URL);
  const tools = TOOLS.map((tool) => ({ tool, parameters: toolParameters(tool) }));
  const versions = [...SUPPORTED_PROTOCOL_VERSIONS];

  return (
    <div className="flex flex-col">
      <PageHeader eyebrow="/develop/mcp" title="MCP server">
        <p>
          A Model Context Protocol server for coding agents. It answers with the components, props,
          tokens, patterns and icons this site renders, so an agent can look an API up instead of
          guessing it from memory or scraping a page. It is read-only and public: there is no key to
          set up, and no tool changes anything.
        </p>
      </PageHeader>

      <Section
        note={
          <p>One URL. Any client that speaks Streamable HTTP connects with it and nothing else.</p>
        }
        title="Endpoint"
      >
        <div
          className="flex h-10 max-w-2xl items-center justify-between gap-1 rounded-[var(--radius-md)] border border-hairline bg-muted/40 pe-1 ps-3"
          dir="ltr"
        >
          <code className="min-w-0 overflow-x-auto whitespace-nowrap font-mono text-foreground text-ui">
            {MCP_URL}
          </code>
          <CopyButton
            className="shrink-0"
            showToast={false}
            size="icon"
            successMessage="Endpoint copied"
            tooltipText="Copy endpoint"
            value={MCP_URL}
          />
        </div>
        <dl className="m-0 mt-6 max-w-3xl">
          {ENTRY ? (
            <Fact term="Status">
              <span className="flex flex-wrap items-center gap-2">
                <StatusBadge status={ENTRY.status} />
                <span>{ENTRY.basis}</span>
              </span>
            </Fact>
          ) : null}
          <Fact term="Transport">
            Streamable HTTP without sessions. Each POST carries one JSON-RPC message and gets a JSON
            answer, so any instance can serve any request. There is no stream to open: GET and
            DELETE answer 405.
          </Fact>
          <Fact term="Protocol">
            Answers in the version the client asks for when it is one of{" "}
            {versions.map((version, index) => (
              <span key={version}>
                {index > 0 ? (index === versions.length - 1 ? " or " : ", ") : null}
                <Code>{version}</Code>
              </span>
            ))}
            , and in <Code>{LATEST_PROTOCOL_VERSION}</Code> otherwise.
          </Fact>
          <Fact term="Access">
            No key and no cookies. Cross-origin requests are allowed, so a browser client can call
            it as the explorer on this page does.
          </Fact>
          <Fact term="Limits">
            Request bodies up to {MAX_BODY_BYTES / 1024} KiB. Every argument has a length or range
            cap, listed with its tool.
          </Fact>
          <Fact term="Name">
            <Code>{SERVER_NAME}</Code>, the name the snippets below register it under.
          </Fact>
        </dl>
      </Section>

      <Section
        note={
          <p>
            Add it once and the agent lists the tools itself. Each client keeps the address under
            its own key, which the snippets get right.
          </p>
        }
        title="Connect"
      >
        <Tabs className="w-full max-w-3xl" defaultValue={setups[0]?.id ?? "claude-code"}>
          <TabsList
            aria-label="Clients"
            className="max-w-full justify-start overflow-x-auto"
            variant="line"
          >
            {setups.map((setup) => (
              <TabsTrigger key={setup.id} value={setup.id}>
                {setup.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {setups.map((setup) => (
            <TabsContent className="m-0 flex flex-col gap-4 pt-6" key={setup.id} value={setup.id}>
              {setup.command ? (
                <>
                  <div dir="ltr">
                    <CommandLine command={setup.command} />
                  </div>
                  <p className="m-0 text-neutral-11 text-sm">Or add it to the config file:</p>
                </>
              ) : null}
              <ConfigFile code={setup.file.code} path={setup.file.path} />
              <p className="m-0 text-neutral-11 text-sm">
                <Inline text={setup.note} />
              </p>
            </TabsContent>
          ))}
        </Tabs>
      </Section>

      <Section
        note={
          <p>
            All {TOOLS.length} tools are marked read-only and idempotent, and they mean it: each
            reads the site's catalog and nothing else, and none fetches a URL or reads a file named
            in its arguments. Answers are structured content checked against an output schema, with
            the same JSON as text for clients that read only text. This list is generated from the
            definitions the server registers.
          </p>
        }
        title="Tools"
      >
        <div className="flex flex-col">
          {tools.map(({ tool, parameters }) => (
            <article
              aria-labelledby={`tool-${tool.name}`}
              className="border-border border-t py-8 first:border-t-0 first:pt-0"
              key={tool.name}
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="m-0 font-mono text-base text-foreground" id={`tool-${tool.name}`}>
                  {tool.name}
                </h3>
                <span className="text-muted-foreground text-sm">{tool.title}</span>
              </div>
              <p className="mt-2 mb-0 max-w-3xl text-neutral-11 text-sm">{tool.description}</p>
              {parameters.length ? (
                <div className="mt-4">
                  <Table>
                    <thead>
                      <tr>
                        <Th className="w-40 text-start">Argument</Th>
                        <Th className="w-56 text-start">Type</Th>
                        <Th className="w-32 text-start">Default</Th>
                        <Th className="text-start">What it does</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {parameters.map((parameter, index) => (
                        <Tr index={index} key={parameter.name}>
                          <Td className="align-top">
                            <code className="font-mono text-foreground text-ui">
                              {parameter.name}
                            </code>
                            {parameter.required ? (
                              <span className="mt-1 block text-muted-foreground text-xs">
                                required
                              </span>
                            ) : null}
                          </Td>
                          <Td className="align-top">
                            <ParameterType parameter={parameter} />
                          </Td>
                          <Td className="align-top">
                            {parameter.default ? (
                              <code className="font-mono text-muted-foreground text-ui">
                                {parameter.default}
                              </code>
                            ) : (
                              <span className="text-muted-foreground">None</span>
                            )}
                          </Td>
                          <Td className="align-top text-neutral-11">{parameter.description}</Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              ) : (
                <p className="mt-3 mb-0 text-muted-foreground text-sm">Takes no arguments.</p>
              )}
            </article>
          ))}
        </div>
      </Section>

      <Section
        note={
          <p>
            Calls this site's <Code>{MCP_PATH}</Code> from your browser, the way a client would.
            Each tool starts from an example call; change the arguments to see the validation and
            the errors an agent gets.
          </p>
        }
        title="Try a tool"
      >
        <ToolExplorer
          path={MCP_PATH}
          protocolVersion={LATEST_PROTOCOL_VERSION}
          tools={TOOLS.map(({ name, title, description, example }) => ({
            name,
            title,
            description,
            example,
          }))}
          url={MCP_URL}
        />
      </Section>

      <Section
        note={
          <p>
            Resources are documents a client can attach to a conversation. Prompts are starting
            points a person picks, usually from a slash menu.
          </p>
        }
        title="Resources and prompts"
      >
        <div className="flex flex-col gap-10">
          <Table>
            <thead>
              <tr>
                <Th className="w-72 text-start">Resource</Th>
                <Th className="w-36 text-start">Type</Th>
                <Th className="text-start">What it holds</Th>
              </tr>
            </thead>
            <tbody>
              {Object.values(RESOURCES).map((resource, index) => (
                <Tr index={index} key={resource.uri}>
                  <Td className="align-top">
                    <Code>{resource.uri}</Code>
                  </Td>
                  <Td className="align-top">
                    <code className="font-mono text-muted-foreground text-ui">
                      {resource.mimeType}
                    </code>
                  </Td>
                  <Td className="align-top text-neutral-11">{resource.description}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
          <Table>
            <thead>
              <tr>
                <Th className="w-72 text-start">Prompt</Th>
                <Th className="w-36 text-start">Arguments</Th>
                <Th className="text-start">What it does</Th>
              </tr>
            </thead>
            <tbody>
              {PROMPTS.map((prompt, index) => (
                <Tr index={index} key={prompt.name}>
                  <Td className="align-top">
                    <Code>{prompt.name}</Code>
                    <span className="mt-1 block text-muted-foreground text-xs">{prompt.title}</span>
                  </Td>
                  <Td className="align-top">
                    {Object.keys(prompt.args).map((arg) => (
                      <code className="block font-mono text-muted-foreground text-ui" key={arg}>
                        {arg}
                      </code>
                    ))}
                  </Td>
                  <Td className="align-top text-neutral-11">{prompt.description}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Section>

      <Section
        note={
          <p>
            Nothing is copied by hand. Each answer is built by the same modules that render these
            pages. The production build writes the result to one snapshot, which the server reads,
            so a page and a tool answer from the same build cannot disagree.
          </p>
        }
        title="Where the answers come from"
      >
        <Table>
          <thead>
            <tr>
              <Th className="w-56 text-start">Tool</Th>
              <Th className="text-start">Read from</Th>
            </tr>
          </thead>
          <tbody>
            {TOOLS.map((tool, index) => (
              <Tr index={index} key={tool.name}>
                <Td className="align-top">
                  <Code>{tool.name}</Code>
                </Td>
                <Td className="align-top text-neutral-11">{tool.reads}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
        <div className="mt-6">
          <Note>
            Beta. The tool names and arguments are new and may still change, so they are not yet a
            contract to build on. For tools that read plain text, the site's index for language
            models is at{" "}
            <Link className={prose} href="/llms.txt">
              /llms.txt
            </Link>
            .
          </Note>
        </div>
      </Section>
    </div>
  );
}
