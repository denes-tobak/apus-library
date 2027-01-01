import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBookText, sameBookIdentity, canConfirmDuplicate } from "../lib/books/duplicate-books.ts";

const original = { id: 1, title: "A kőszívű ember fiai", author: "Jókai Mór", published_year: 1869 };
const normalized = { title: "  A KOSZIVU   EMBER FIAI ", author: "jokai mor" };

test("normalizes Hungarian accents, case, and whitespace", () => {
  assert.equal(normalizeBookText("  ŐRŰ\tÉÁ  "), "oru ea");
  assert.equal(sameBookIdentity(original, normalized), true);
});
test("both title and author must match, even across different editions", () => {
  assert.equal(sameBookIdentity(original, { ...original, published_year: 2005 }), true);
  assert.equal(sameBookIdentity(original, { ...original, author: "Más szerző" }), false);
  assert.equal(sameBookIdentity(original, { ...original, title: "Más cím" }), false);
});
test("confirmation is valid only for the reviewed identity and matches", () => {
  assert.equal(canConfirmDuplicate(normalized, original, [original], [original]), true);
  assert.equal(canConfirmDuplicate(normalized, original, [original], undefined), false);
  assert.equal(canConfirmDuplicate({ ...normalized, title: "Más cím" }, original, [original], [original]), false);
  assert.equal(canConfirmDuplicate(normalized, original, [original, { ...original, id: 2 }], [original]), false);
});
