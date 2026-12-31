/* eslint-disable @typescript-eslint/no-require-imports -- Node's test runner executes this CommonJS test file. */
const test = require("node:test");
const assert = require("node:assert/strict");
const datas = require("../.test-dist/datas.js");

test("deISO parses valid dates and leap days", () => {
  const date = datas.deISO("2024-02-29");
  assert.ok(date instanceof Date);
  assert.equal(date.getFullYear(), 2024);
  assert.equal(date.getMonth(), 1);
  assert.equal(date.getDate(), 29);
});

test("deISO rejects impossible calendar dates instead of rolling them over", () => {
  for (const value of ["2026-02-29", "2026-02-31", "2026-04-31", "2026-13-01", "2026-00-10", "2026-01-00"]) {
    assert.equal(datas.deISO(value), null, value);
  }
});

test("deISO rejects malformed date strings and accepts ISO timestamps", () => {
  for (const value of ["", "not-a-date", "2026-1-02", "26-01-02", null, undefined]) {
    assert.equal(datas.deISO(value), null);
  }
  const date = datas.deISO("2026-12-31T15:30:00.000Z");
  assert.ok(date instanceof Date);
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 11);
  assert.equal(date.getDate(), 31);
});

test("dataLonga and dataCurta return empty text for invalid calendar dates", () => {
  assert.equal(datas.dataLonga("2026-02-31"), "");
  assert.equal(datas.dataCurta("2026-13-01"), "");
});
