/** 验证文件标签的循环导航与键盘边界。 */
import { describe, expect, it } from "vitest";
import { nextFileIndex } from "./use-example-tabs";

describe("nextFileIndex", () => {
  it.each([
    ["ArrowRight", 0, 1],
    ["ArrowRight", 1, 0],
    ["ArrowLeft", 0, 1],
    ["ArrowLeft", 1, 0],
    ["End", 0, 1],
    ["Home", 1, 0],
    ["Tab", 1, undefined],
    ["ArrowDown", 0, undefined],
  ])("%s from file %i selects %s", (key, current, target) => {
    expect(nextFileIndex(key, current, 2)).toBe(target);
  });
});
