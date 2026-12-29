// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

import { COMPANY, COMPANY_MARKS, companyLines, companySentences, fillCompany } from "./company.ts";
import { companyMessages } from "./i18n/messages/company.ts";
import { law4207Terms } from "./law4207.ts";

const LOCALES = ["tr", "en", "ar"];

test("the official details, as the shop is registered", () => {
  assert.deepEqual(companySentences("tr"), [
    "Ticaret Ünvanı: Pınar Kuş - Sultan Nargile",
    "Vergi Dairesi / VKN: Kocasinan Vergi Dairesi / 5980781207",
    "Meslek Odası: İstanbul Ticaret Odası (İTO)",
    "KEP Adresi: pinar.kus@hs01.kep.tr",
    "Merkez / Tebligat Adresi: Soğanlı Mah., Site Sk. No:5/A, 34180 Bahçelievler / İstanbul",
    "Telefon: 0212 553 05 92",
    "E-posta: destek@nargilemalzemesi.com",
  ]);
  assert.match(COMPANY.taxNumber, /^\d{10}$/);
  // An identity number has eleven digits: nothing that long is among them.
  for (const value of Object.values(COMPANY)) assert.doesNotMatch(value, /\d{11}/);
});

test("every language has the same seven lines, with labels of its own", () => {
  const turkish = companyLines("tr");
  for (const locale of LOCALES) {
    const lines = companyLines(locale);
    assert.deepEqual(lines.map(({ key, value }) => [key, value]), turkish.map(({ key, value }) => [key, value]), locale);
    for (const { label } of lines) assert.ok(label.trim(), locale);
  }
});

test("a legal text's marks are filled in, wherever and however often they stand", () => {
  const text = Object.keys(COMPANY_MARKS).join(" · ");
  const filled = fillCompany(`<p>${text}</p><p>${text}</p>`);
  assert.ok(!filled.includes("["), filled);
  for (const value of Object.values(COMPANY_MARKS)) assert.equal(filled.split(value).length - 1 >= 2, true, value);
  assert.equal(fillCompany("<p>[Başka bir not]</p>"), "<p>[Başka bir not]</p>");
  // They go into HTML as they are.
  for (const value of Object.values(COMPANY_MARKS)) assert.doesNotMatch(value, /[<>&"]/);
});

test("the details are written in lib/company and nowhere else", () => {
  const src = new URL("../", import.meta.url);
  const values = [COMPANY.title, COMPANY.taxNumber, COMPANY.chamber, COMPANY.kep, COMPANY.address, COMPANY.phone, COMPANY.email];
  const copies = readdirSync(src, { recursive: true })
    .map((file) => String(file).replaceAll("\\", "/"))
    .filter((file) => /\.tsx?$/.test(file) && file !== "lib/company.ts")
    .filter((file) => {
      const text = readFileSync(new URL(file.split("/").map(encodeURIComponent).join("/"), src), "utf8");
      return values.some((value) => text.includes(value));
    });
  assert.deepEqual(copies, []);
});

test("the heading the law looks for, and the age limit, in every language", () => {
  // Elektronik ticaret yönetmeliği md. 5: under the heading "iletişim".
  assert.match(companyMessages.tr.heading, /İletişim/);
  for (const locale of LOCALES) {
    assert.match(companyMessages[locale].adults, /18/, locale);
    assert.deepEqual(law4207Terms([companyMessages[locale].adults], locale), [], locale);
  }
});
