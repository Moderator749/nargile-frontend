// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { summaryNotice, viewsNotice } from "./reportFormat.ts";
import { isAdminRole } from "./roles.ts";

const money = (amount) => `${amount} TL`;

test("every panel admin opens Raporlar; staff and customers do not", () => {
  // Turhan's account is SUPER_ADMIN without the Sistem Yöneticisi flag: the flag plays no part.
  assert.equal(isAdminRole("SUPER_ADMIN"), true);
  assert.equal(isAdminRole("ADMIN"), true);
  assert.equal(isAdminRole("STAFF"), false);
  assert.equal(isAdminRole("CUSTOMER"), false);
  assert.equal(isAdminRole(null), false);
});

test("a period whose only sales were a branch's says so instead of a bare 0", () => {
  assert.equal(
    summaryNotice(0, { orders: 1, amount: "2600.00" }, money),
    "Bu dönemde sayılan ödenmiş sipariş yok: dönemdeki 1 Şube / Test veya yönetici hesabı siparişi (2600.00 TL) bilerek raporlara dahil edilmedi.",
  );
  assert.equal(
    summaryNotice(5, { orders: 2, amount: "50100.00" }, money),
    "Bu dönemdeki 2 Şube / Test veya yönetici hesabı siparişi (50100.00 TL) bilerek raporlara dahil edilmedi.",
  );
  assert.match(summaryNotice(0, { orders: 0, amount: "0.00" }, money), /ödenmiş sipariş yok/);
  assert.equal(summaryNotice(3, { orders: 0, amount: "0.00" }, money), null);
});

test("the view reports explain an empty table by the counter's age", () => {
  assert.match(viewsNotice(null, "2026-12-01"), /yeni kuruldu/);
  assert.equal(
    viewsNotice("2026-12-03", "2026-12-01"),
    "Görüntülenme sayacı 03.12.2026 tarihinden beri sayıyor; seçilen dönemin öncesi için veri yok.",
  );
  assert.equal(viewsNotice("2026-12-03", "2026-12-03"), null);
  assert.equal(viewsNotice("2026-12-03", "2026-12-10"), null);
});
