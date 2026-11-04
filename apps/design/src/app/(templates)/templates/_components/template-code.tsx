"use client";

import { useState } from "react";
import { CodeBlock } from "@/components/component-code";
import { Segmented } from "@/components/segmented";

export interface TemplateSourceFile {
  name: string;
  code: string;
}

/**
 * The files a template is made of, one at a time. The strings come from the
 * server page, so only this template's source rides along to the browser.
 */
export function TemplateCode({ files }: { files: readonly TemplateSourceFile[] }) {
  const [name, setName] = useState(files[0]?.name ?? "");
  const file = files.find((f) => f.name === name) ?? files[0];
  if (!file) return null;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {files.length > 1 ? (
        <Segmented
          className="w-fit"
          label="File"
          mono
          onValueChange={setName}
          options={files.map((f) => f.name)}
          value={file.name}
        />
      ) : null}
      <CodeBlock
        className="[&_pre]:max-h-144 [&_pre]:overflow-auto"
        code={file.code}
        label={file.name}
      />
    </div>
  );
}
