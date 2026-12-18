import { test } from "node:test";
import assert from "node:assert/strict";
import { byteSize } from "../src/format.ts";

test("byteSize keeps bytes whole", () => {
  assert.equal(byteSize(0), "0 B");
  assert.equal(byteSize(1023), "1023 B");
});

test("byteSize gives small multiples one decimal", () => {
  assert.equal(byteSize(1024), "1.0 KB");
  assert.equal(byteSize(1536), "1.5 KB");
  assert.equal(byteSize(5 * 1024 ** 3), "5.0 GB");
});

test("byteSize drops the decimal from ten up", () => {
  assert.equal(byteSize(10 * 1024), "10 KB");
  assert.equal(byteSize(9.97 * 1024), "10 KB");
  assert.equal(byteSize(300 * 1024 ** 2), "300 MB");
});

test("byteSize never prints 1024 of a unit that has a next one", () => {
  assert.equal(byteSize(1024 ** 2 - 1), "1.0 MB");
  assert.equal(byteSize(1024 ** 3 - 1), "1.0 GB");
});

test("byteSize stops at its largest unit", () => {
  assert.equal(byteSize(2048 * 1024 ** 3), "2048 GB");
});
