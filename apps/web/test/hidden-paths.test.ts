import { test } from "node:test";
import assert from "node:assert/strict";
import { isHiddenPath } from "../src/file-edit.ts";

test("a dotfile is hidden", () => {
  assert.equal(isHiddenPath(".env"), true);
});

test("anything inside a dot-directory is hidden", () => {
  assert.equal(isHiddenPath(".github/workflows/ci.yml"), true);
  assert.equal(isHiddenPath("packages/app/.cache/x.json"), true);
});

test("an ordinary path is shown, dots inside names included", () => {
  assert.equal(isHiddenPath("src/index.ts"), false);
  assert.equal(isHiddenPath("bundle.min.js"), false);
});

test("the current and parent directory are not dotfiles", () => {
  assert.equal(isHiddenPath("."), false);
  assert.equal(isHiddenPath("../src/a.ts"), false);
});
