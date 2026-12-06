import { describe, expect, it } from "vitest";
import {
  FALLBACK_AUTHENTICATED_HOME_PATH,
  resolveAuthenticatedHomePath,
} from "../authenticated-home-path";

describe("resolveAuthenticatedHomePath", () => {
  it("routes authenticated logins to the generic workspace home", () => {
    expect(FALLBACK_AUTHENTICATED_HOME_PATH).toBe("/integrations");
    expect(resolveAuthenticatedHomePath()).toBe("/integrations");
  });
});
