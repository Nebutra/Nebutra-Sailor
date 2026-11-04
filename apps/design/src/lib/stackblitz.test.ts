import { describe, expect, it } from "vitest";
import {
  appModule,
  type PublishedVersions,
  STACKBLITZ_RUN_URL,
  stackblitzFormFields,
  stackblitzProject,
} from "./stackblitz";

const versions: PublishedVersions = {
  "@nebutra/icons": "4.0.1",
  "@nebutra/tokens": "4.0.1",
  "@nebutra/ui": "4.0.1",
};

const app = appModule({
  imports: [
    { from: "@nebutra/ui/primitives", names: ["Button"] },
    { from: "@nebutra/icons", names: ["Plus"] },
  ],
  jsx: '<Button prefix={<Plus />}>New project</Button>\n<Button variant="outline">Cancel</Button>',
});

const project = stackblitzProject({
  title: "Button: affixes",
  description: "The Affixes example from the Button page.",
  name: "button-affixes",
  app,
  versions,
});

describe("appModule", () => {
  it("imports each name once, sorted, and renders the example as the default export", () => {
    expect(app).toBe(
      [
        'import { Plus } from "@nebutra/icons";',
        'import { Button } from "@nebutra/ui/primitives";',
        "",
        "export default function App() {",
        "  return (",
        "    <>",
        "      <Button prefix={<Plus />}>New project</Button>",
        '      <Button variant="outline">Cancel</Button>',
        "    </>",
        "  );",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("merges names asked for twice from one entry", () => {
    const merged = appModule({
      imports: [
        { from: "@nebutra/ui/primitives", names: ["Dialog", "Button"] },
        { from: "@nebutra/ui/primitives", names: ["Button", "DialogContent"] },
      ],
      jsx: "<Dialog />",
    });
    expect(merged.split("\n")[0]).toBe(
      'import { Button, Dialog, DialogContent } from "@nebutra/ui/primitives";',
    );
  });

  it("keeps blank lines inside the example without trailing spaces", () => {
    const spaced = appModule({ imports: [], jsx: "<a />\n\n<b />" });
    expect(spaced).toContain("      <a />\n\n      <b />");
    expect(spaced).not.toMatch(/ +\n/u);
  });
});

describe("stackblitzProject", () => {
  it("is a WebContainers project that opens on the example", () => {
    expect(project.template).toBe("node");
    expect(project.title).toBe("Button: affixes");
    expect(Object.keys(project.files).sort()).toEqual([
      "index.html",
      "package.json",
      "src/App.tsx",
      "src/index.css",
      "src/main.tsx",
      "tsconfig.json",
      "vite.config.ts",
    ]);
    expect(project.files["src/App.tsx"]).toBe(app);
    expect(STACKBLITZ_RUN_URL).toBe("https://stackblitz.com/run?file=src%2FApp.tsx");
  });

  it("installs the published packages at the exact versions the gate checked", () => {
    const manifest = JSON.parse(project.files["package.json"] ?? "{}");
    expect(manifest.name).toBe("button-affixes");
    expect(manifest.type).toBe("module");
    expect(manifest.dependencies).toMatchObject(versions);
    expect(manifest.dependencies.react).toMatch(/^\^19\./u);
    expect(manifest.dependencies["react-dom"]).toBe(manifest.dependencies.react);
    expect(Object.keys(manifest.devDependencies).sort()).toEqual([
      "@tailwindcss/vite",
      "@types/react",
      "@types/react-dom",
      "@vitejs/plugin-react",
      "tailwindcss",
      "vite",
    ]);
    expect(manifest.scripts.dev).toBe("vite");
    expect(manifest.stackblitz).toEqual({ startCommand: "npm run dev" });
  });

  it("imports the token CSS and scans the built ui package for its classes", () => {
    const css = project.files["src/index.css"] ?? "";
    expect(css).toContain('@import "@nebutra/ui/styles.css";');
    expect(css).toContain('@source "../node_modules/@nebutra/ui/dist";');
    expect(css).toContain('@source "../node_modules/@nebutra/icons/dist";');
  });

  it("wraps the example in the theme provider every Nebutra app uses", () => {
    const main = project.files["src/main.tsx"] ?? "";
    expect(main).toContain('import { ThemeProvider } from "@nebutra/tokens";');
    expect(main).toContain('import App from "./App";');
    expect(main).toContain('import "./index.css";');
    expect(main).toMatch(/<ThemeProvider[^>]*enableSystem/u);
  });

  it("gives the browser the process.env next/image reads", () => {
    const config = project.files["vite.config.ts"] ?? "";
    expect(config).toContain("tailwindcss()");
    expect(config).toContain("react()");
    expect(config).toContain('define: { "process.env": {} }');
  });

  it("escapes the title in the HTML", () => {
    const html = stackblitzProject({
      title: 'Tabs <"overflow"> & more',
      description: "",
      name: "tabs",
      app,
      versions,
    }).files["index.html"];
    expect(html).toContain("<title>Tabs &lt;&quot;overflow&quot;&gt; &amp; more</title>");
  });

  it("refuses a package name npm would reject", () => {
    expect(() =>
      stackblitzProject({ title: "x", description: "", name: "Button Affixes", app, versions }),
    ).toThrow(/package name/u);
  });
});

describe("stackblitzFormFields", () => {
  it("names every field the way the POST API reads them", () => {
    const fields = new Map(stackblitzFormFields(project));
    expect(fields.get("project[title]")).toBe("Button: affixes");
    expect(fields.get("project[description]")).toBe("The Affixes example from the Button page.");
    expect(fields.get("project[template]")).toBe("node");
    expect(fields.get("project[files][src/App.tsx]")).toBe(app);
    expect([...fields.keys()].filter((key) => key.startsWith("project[files]"))).toHaveLength(7);
  });
});
