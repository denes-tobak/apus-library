import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBookText, sameBookIdentity, canConfirmDuplicate, groupDuplicateBooks } from "../lib/books/duplicate-books.ts";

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


test("groups normalized identities across different years, not different authors", () => {
  const groups = groupDuplicateBooks([original, { ...normalized, id: 2, published_year: 2005 }, { ...original, id: 3, author: "Other author" }]);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].books.map(b => b.id), [1, 2]);
  assert.deepEqual(groups[0].books.map(b => b.published_year), [1869, 2005]);
});
test("does not report singleton, repeated ID, or missing identity as a duplicate", () => {
  assert.deepEqual(groupDuplicateBooks([original, original, { ...original, id: 2, title: " " }, { ...original, id: 3, title: " " }]), []);
});
test("groups matches beyond the Supabase default page size and removes resolved groups", () => {
  const books = Array.from({length: 1500}, (_, i) => ({ id: i + 10, title: `Title ${i}`, author: "Author", published_year: null }));
  books.push(original, { ...normalized, id: 9999, published_year: null });
  assert.equal(groupDuplicateBooks(books).length, 1);
  assert.equal(groupDuplicateBooks(books.filter(b => b.id !== 9999)).length, 0);
});
