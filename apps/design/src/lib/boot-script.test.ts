import { describe, expect, it } from "vitest";
import { DIR_STORAGE_KEY, THEME_BOOT_SCRIPT } from "@/lib/boot-script";

/**
 * Runs the boot script against a stand-in document and storage, the way the
 * browser runs it from <head> before the first paint.
 */
function boot({
  local = {},
  session = {},
  prefersDark = false,
  storageThrows = false,
  pathname = "/",
}: {
  local?: Record<string, string>;
  session?: Record<string, string>;
  prefersDark?: boolean;
  storageThrows?: boolean;
  pathname?: string;
}) {
  const classes = new Set<string>();
  const root = {
    dir: "",
    lang: "en",
    dataset: {} as Record<string, string>,
    classList: {
      toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
    },
  };
  const store = (values: Record<string, string>) => ({
    getItem: (key: string) => {
      if (storageThrows) throw new Error("denied");
      return values[key] ?? null;
    },
  });
  const run = new Function(
    "document",
    "localStorage",
    "sessionStorage",
    "matchMedia",
    "location",
    THEME_BOOT_SCRIPT,
  );
  run({ documentElement: root }, store(local), store(session), () => ({ matches: prefersDark }), {
    pathname,
  });
  return { root, classes };
}

describe("THEME_BOOT_SCRIPT", () => {
  it("sets dir=rtl before paint when the reader chose right-to-left", () => {
    const { root } = boot({ local: { [DIR_STORAGE_KEY]: "rtl" } });
    expect(root.dir).toBe("rtl");
  });

  it("leaves the document left-to-right by default and for any other value", () => {
    expect(boot({}).root.dir).toBe("");
    expect(boot({ local: { [DIR_STORAGE_KEY]: "ltr" } }).root.dir).toBe("");
    expect(boot({ local: { [DIR_STORAGE_KEY]: "sideways" } }).root.dir).toBe("");
  });

  it("still applies the theme and the design language alongside the direction", () => {
    const { root, classes } = boot({
      local: { theme: "dark", [DIR_STORAGE_KEY]: "rtl" },
      session: { "nebutra.design.brand": "linear" },
    });
    expect(classes.has("dark")).toBe(true);
    expect(root.dataset.brand).toBe("linear");
    expect(root.dir).toBe("rtl");
  });

  it("never throws when storage is unavailable", () => {
    expect(() => boot({ storageThrows: true })).not.toThrow();
  });

  it("sets lang=zh-CN before paint on a Chinese page", () => {
    expect(boot({ pathname: "/zh" }).root.lang).toBe("zh-CN");
    expect(boot({ pathname: "/zh/design" }).root.lang).toBe("zh-CN");
  });

  it("leaves lang=en everywhere else, including paths that only start with the letters", () => {
    expect(boot({}).root.lang).toBe("en");
    expect(boot({ pathname: "/design" }).root.lang).toBe("en");
    expect(boot({ pathname: "/zhx" }).root.lang).toBe("en");
    expect(boot({ pathname: "/tokens/zh" }).root.lang).toBe("en");
  });

  it("sets the language even when storage is unavailable", () => {
    expect(boot({ pathname: "/zh/develop", storageThrows: true }).root.lang).toBe("zh-CN");
  });
});
