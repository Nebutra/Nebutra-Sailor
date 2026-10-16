import { describe, expect, it } from "vitest";
import { installEnv } from "../scaffold";

describe("installEnv", () => {
  it("drops npm's own settings when npx started the scaffold", () => {
    const env = installEnv(
      {
        PATH: "/usr/bin",
        npm_config_user_agent: "npm/11.6.0 node/v22.0.0 darwin arm64",
        npm_config_allow_scripts: "false",
        npm_package_name: "create-sailor",
        npm_lifecycle_event: "npx",
        HOME: "/home/me",
      },
      "pnpm",
    );
    expect(env).toEqual({ PATH: "/usr/bin", HOME: "/home/me" });
  });

  it("leaves pnpm's own environment alone", () => {
    const original = { npm_config_user_agent: "pnpm/11.28.5", npm_config_store_dir: "/s" };
    expect(installEnv(original, "pnpm")).toBe(original);
  });
});
