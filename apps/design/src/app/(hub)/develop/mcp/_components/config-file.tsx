import { CopyButton } from "@nebutra/ui/primitives";

/**
 * A config file to paste: its path, its contents and a copy button. The same
 * card as `CodeSample`, with the copy target in the caption row so it never
 * sits over the code. Left-to-right under an RTL page too: it is code.
 */
export function ConfigFile({ path, code }: { path: string; code: string }) {
  return (
    <figure
      className="m-0 overflow-hidden rounded-lg border border-hairline bg-card shadow-xs"
      dir="ltr"
    >
      <figcaption className="flex h-10 items-center justify-between gap-2 border-hairline border-b bg-muted/40 pe-1 ps-4">
        <span className="min-w-0 truncate font-mono text-muted-foreground text-xs">{path}</span>
        <CopyButton
          className="shrink-0"
          showToast={false}
          size="icon"
          successMessage="Config copied"
          tooltipText={`Copy ${path}`}
          value={code}
        />
      </figcaption>
      <pre className="m-0 overflow-x-auto p-4 font-mono text-foreground text-ui leading-relaxed">
        <code>{code}</code>
      </pre>
    </figure>
  );
}
