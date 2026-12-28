// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { SALES_GROUPS, SALES_PERIODS, salesCell } from "./groupSales.ts";

const NBSP = "\u00a0";
const row = (group, order_count, net_total) => ({ group, label: "", order_count, net_total });
const day = [
  row("DEALER", 0, "0.00"),
  row("WHOLESALE", 1, "1234567.80"),
  row("CAFE", 1, "0.00"),
  row("RETAIL", 2, "3236.50"),
  row("TOTAL", 1204, "1237804.30"),
];
const sales = { daily: day, weekly: [], monthly: day, yearly: day };

test("the columns and rows keep their order, Toplam last", () => {
  assert.deepEqual(SALES_PERIODS.map((p) => p.label), ["Günlük", "Haftalık", "Aylık", "Yıllık"]);
  assert.deepEqual(SALES_GROUPS.map((g) => g.label), ["Bayi", "Toptan", "Kafe", "Perakende", "Toplam"]);
});

test("a cell is the net amount over the number of orders, written the Turkish way", () => {
  assert.deepEqual(salesCell(sales, "daily", "RETAIL"), { amount: `3.236,50${NBSP}TL`, count: "2", idle: false });
  assert.deepEqual(salesCell(sales, "daily", "WHOLESALE"), { amount: `1.234.567,80${NBSP}TL`, count: "1", idle: false });
  assert.deepEqual(salesCell(sales, "daily", "TOTAL"), { amount: `1.237.804,30${NBSP}TL`, count: "1.204", idle: false });
});

test("only a cell with no order and no money is pale", () => {
  assert.deepEqual(salesCell(sales, "daily", "DEALER"), { amount: `0,00${NBSP}TL`, count: "0", idle: true });
  // An order paid wholly in points is still an order.
  assert.equal(salesCell(sales, "daily", "CAFE").idle, false);
});

test("until the figures arrive, and against a server without them, every cell is a placeholder", () => {
  const waiting = { amount: "…", count: null, idle: true };
  assert.deepEqual(salesCell(null, "daily", "TOTAL"), waiting);
  assert.deepEqual(salesCell(undefined, "yearly", "DEALER"), waiting);
  assert.deepEqual(salesCell(sales, "weekly", "RETAIL"), waiting);
});
