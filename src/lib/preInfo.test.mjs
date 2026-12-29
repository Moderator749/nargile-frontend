// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { test } from "node:test";

import { COMPANY, companyLines } from "./company.ts";
import { preInfoMessages } from "./i18n/messages/preInfo.ts";
import { law4207Terms } from "./law4207.ts";
import { preInfo, shippingFeeLines } from "./preInfo.ts";

const LOCALES = ["tr", "en", "ar"];
/** formatMoney joins the amount and "TL" with a non-breaking space. */
const plain = (text) => text.replaceAll("\u00a0", " ");

const quote = {
  subtotal: "2450.00",
  volume_discount_amount: "0.00",
  discount_amount: "122.50",
  points_discount: "0.00",
  net_total: "2327.50",
  shipping: { free: false, receiver_pays: true, reason: "below_threshold", free_threshold: "3000.00" },
  items: [
    { variant_id: "v1", product_name: "Lüle", color_name: "Mavi", sku: "L-1", quantity: 2, unit_price: "725.00", line_total: "1450.00" },
    { variant_id: "v2", product_name: "Marpuç", color_name: null, sku: "M-1", quantity: 1, unit_price: "1000.00", line_total: "1000.00" },
  ],
};
const order = {
  quote,
  names: {},
  payment: "BANK_TRANSFER",
  methodTitle: "Yurtiçi Kargo (Adrese Teslim)",
  name: "Deneme Alıcı",
  phone: "0555 555 55 55",
  email: "deneme@example.com",
  address: "Örnek Sokak No:1, Kadıköy / İstanbul",
  receiver: null,
  invoice: null,
};
/** Everything the form says, as one text. */
const textOf = (form) => plain(JSON.stringify(form));

test("below the free limit the buyer reads both sides of the rule, in the shop's words", () => {
  assert.deepEqual(shippingFeeLines(preInfoMessages.tr.fee, "below_threshold", "3000.00").map(plain), [
    "3.000 TL ve üzeri siparişlerde kargo ücretsizdir.",
    "3.000 TL altı siparişlerde kargo ücreti, ürün desisi ve teslimat mesafesine göre Yurtiçi Kargo tarafından alıcı ödemeli olarak teslimatta tahsil edilir (sipariş tutarına dahil değildir).",
  ]);
});

test("the limit is the panel's, never one written into the text", () => {
  for (const locale of LOCALES) {
    const lines = shippingFeeLines(preInfoMessages[locale].fee, "below_threshold", "2500.00").map(plain);
    assert.equal(lines.length, 2, locale);
    for (const line of lines) assert.ok(line.includes("2.500 TL"), `${locale}: ${line}`);
  }
});

test("where the limit does not decide, only what holds for the order is said", () => {
  const fee = preInfoMessages.tr.fee;
  for (const reason of ["cart_rule", "tier_price"]) {
    const [line, ...rest] = shippingFeeLines(fee, reason, "3000.00");
    assert.deepEqual(rest, []);
    assert.doesNotMatch(line, /3\.000/);
    assert.match(line, /alıcı ödemeli olarak teslimatta tahsil edilir \(sipariş tutarına dahil değildir\)/);
  }
  assert.match(shippingFeeLines(fee, "freight", "3000.00")[0], /ambara ödenir/);
  assert.match(shippingFeeLines(fee, "free", "3000.00")[0], /ücretsizdir/);
  assert.deepEqual(shippingFeeLines(fee, "international", "3000.00"), []);
});

test("the form names the seller in full, in every language", () => {
  for (const locale of LOCALES) {
    const { seller } = preInfo(order, locale);
    assert.deepEqual(seller.lines, companyLines(locale).map(({ label, value }) => ({ label, value })));
  }
});

test("the form is this order: its lines, its discounts and what is to be paid", () => {
  const { goods, buyer } = preInfo(order, "tr");
  assert.deepEqual(goods.items.map((i) => [i.name, i.quantity, plain(i.unitPrice), plain(i.total)]), [
    ["Lüle · Mavi", "2 adet", "725,00 TL", "1.450,00 TL"],
    ["Marpuç", "1 adet", "1.000,00 TL", "1.000,00 TL"],
  ]);
  // Only the discounts there are; the fee is no charge of the shop's.
  assert.deepEqual(goods.totals.map((t) => [t.label, plain(t.value)]), [
    ["Ara toplam", "2.450,00 TL"],
    ["Havale/EFT indirimi", "−122,50 TL"],
    ["Kargo", "Teslimatta alıcı öder"],
    ["Ödenecek toplam (KDV dahil)", "2.327,50 TL"],
  ]);
  assert.deepEqual(buyer.lines.map((l) => l.value), [order.name, order.phone, order.email, order.address]);
  const free = { ...quote, shipping: { ...quote.shipping, free: true, receiver_pays: false, reason: "free" } };
  assert.equal(preInfo({ ...order, quote: free }, "tr").goods.totals.at(-2).value, "Ücretsiz");
});

test("a line is called what the cart calls it, its colour in the page's language", () => {
  const { items } = preInfo({ ...order, names: { v1: "Hookah Bowl" } }, "en").goods;
  assert.deepEqual(items.map((i) => i.name), ["Hookah Bowl · Blue", "Marpuç"]);
});

test("who else is on the order, and what is still to be filled in", () => {
  const { buyer } = preInfo({ ...order, phone: " ", address: "", receiver: "Ayşe Yılmaz · 0555", invoice: "Örnek Ltd." }, "tr");
  assert.deepEqual(buyer.lines.map((l) => [l.label, l.value]), [
    ["Ad soyad", "Deneme Alıcı"],
    ["Telefon", "Henüz girilmedi"],
    ["E-posta", "deneme@example.com"],
    ["Teslimat adresi", "Henüz girilmedi"],
    ["Teslim alacak kişi", "Ayşe Yılmaz · 0555"],
    ["Fatura", "Örnek Ltd."],
  ]);
});

test("before the total is in, the form says so instead of a wrong one", () => {
  const form = preInfo({ ...order, quote: null }, "tr");
  assert.equal(form.goods.totals, null);
  assert.deepEqual(form.goods.items, []);
  assert.doesNotMatch(textOf(form), /undefined|null TL|NaN/);
});

test("what the regulation asks for is there (md. 5–8)", () => {
  const text = textOf(preInfo(order, "tr"));
  for (const wanted of [
    COMPANY.taxNumber,
    COMPANY.chamber,
    COMPANY.kep,
    "14 gün içinde",
    "Yurtiçi Kargo ile gönderdiğinizde iade kargo ücreti bize aittir",
    "en geç 14 gün içinde",
    "30 günü aşmaz",
    "md. 15/1-ç",
    "Tüketici Hakem Heyetine",
    "arabulucuya başvurmak şartıyla Tüketici Mahkemesi",
    "2.327,50 TL için ödeme yükümlülüğü altına girersiniz",
    "18 yaşını doldurmuş",
  ]) {
    assert.ok(text.includes(wanted), wanted);
  }
});

test("each language has every part of the form, and no tobacco promotion in it", () => {
  const parts = preInfo(order, "tr").sections.length;
  for (const locale of LOCALES) {
    for (const payment of ["CREDIT_CARD", "BANK_TRANSFER"]) {
      const form = preInfo({ ...order, payment }, locale);
      assert.equal(form.sections.length, parts, locale);
      for (const { heading, lines, paragraphs } of form.sections) {
        assert.ok(heading, locale);
        for (const text of [...(lines ?? []).flatMap((l) => [l.label, l.value]), ...(paragraphs ?? [])]) {
          assert.ok(text?.trim(), `${locale}: ${heading}`);
        }
      }
      assert.deepEqual(law4207Terms([textOf(form)], locale), [], locale);
    }
  }
});
