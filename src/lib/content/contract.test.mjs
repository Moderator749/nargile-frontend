// `npm test` — Node's own runner; it reads the TypeScript module as is.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";

import { COMPANY_MARKS, companySentences } from "../company.ts";
import { BILGI_DOCUMENTS_AR } from "./bilgi.ar.ts";
import { BILGI_DOCUMENTS_EN } from "./bilgi.en.ts";
import { CONTRACT_DOCUMENT } from "./contract.ts";

const linesOf = (blocks) => blocks.flatMap((block) => ("items" in block ? block.items : [block.text]));

// SHA-256 of the agreement's text, line by line. saas_backend's
// test_legal_and_consents.py holds the same one for the text checkout shows.
const AGREEMENT_DIGEST = "24c2054755ef649e04d095ee818c009e82294521c72cc4c632f47dfce2bd36a5";

test("the page's agreement is the one an order accepts", () => {
  const marked = linesOf(CONTRACT_DOCUMENT.blocks).map((line) =>
    Object.entries(COMPANY_MARKS).reduce((text, [mark, value]) => text.replaceAll(value, mark), line),
  );
  // Changed on purpose? Change saas_backend/app/core/legal_texts.py too, and then both digests.
  assert.equal(createHash("sha256").update(marked.join("\n")).digest("hex"), AGREEMENT_DIGEST);
});

test("the seller's seven official lines open the agreement in every language", () => {
  const documents = { tr: CONTRACT_DOCUMENT };
  for (const [locale, list] of [["en", BILGI_DOCUMENTS_EN], ["ar", BILGI_DOCUMENTS_AR]]) {
    documents[locale] = list.find((doc) => doc.slug === CONTRACT_DOCUMENT.slug);
  }
  for (const [locale, doc] of Object.entries(documents)) {
    const lines = linesOf(doc.blocks);
    for (const sentence of companySentences(locale)) assert.ok(lines.includes(sentence), `${locale}: ${sentence}`);
  }
});

test("a translation has the Turkish agreement's articles, block for block", () => {
  const shape = (blocks) => blocks.filter((block) => block.type !== "notice").map((block) => block.type).join(" ");
  for (const list of [BILGI_DOCUMENTS_EN, BILGI_DOCUMENTS_AR]) {
    const doc = list.find(({ slug }) => slug === CONTRACT_DOCUMENT.slug);
    assert.equal(doc.blocks[0].type, "notice");
    assert.equal(shape(doc.blocks), shape(CONTRACT_DOCUMENT.blocks));
  }
});

test("who pays the carrier: said with the shop's carrier, and not in the total", () => {
  const text = linesOf(CONTRACT_DOCUMENT.blocks).join("\n");
  assert.match(text, /Yurtiçi Kargo/);
  assert.match(text, /desi/);
  assert.match(text, /alıcı ödemeli/);
});
