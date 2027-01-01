import test from "node:test";
import assert from "node:assert/strict";
import { basicBookIssues, classifyMissingBooks, parseMaintenanceView, maintenanceHref } from "../lib/books/maintenance.ts";
import { readBookBatches } from "../services/books/read-book-batches.ts";
const complete = { id: 1, title: "Book", author: "Author", cover_path: "1/cover.jpg", published_year: 2000, categories: ["History"], series_number: null };

test("complete books are absent from every missing-data view", () => {
  assert.deepEqual(classifyMissingBooks([complete]), { missing: { covers: [], years: [], categories: [], details: [] }, incompleteCount: 0 });
});
test("missing covers, years and categories are independently classified; total is distinct", () => {
  const books = [{ ...complete, id: 2, cover_path: null }, { ...complete, id: 3, published_year: null, categories: [] }, { ...complete, id: 4, cover_path: "  ", published_year: 0, categories: [" "] }, complete];
  const result = classifyMissingBooks(books);
  assert.deepEqual(result.missing.covers.map(b => b.id), [2, 4]);
  assert.deepEqual(result.missing.years.map(b => b.id), [3, 4]);
  assert.deepEqual(result.missing.categories.map(b => b.id), [3, 4]);
  assert.equal(result.incompleteCount, 3);
});
test("valid category plus blanks is not missing; invalid years and null categories are flagged", () => {
  const result = classifyMissingBooks([{ ...complete, id: 2, categories: ["", "History"] }, { ...complete, id: 3, categories: null, published_year: 10000 }]);
  assert.deepEqual(result.missing.categories.map(b => b.id), [3]);
  assert.deepEqual(result.missing.years.map(b => b.id), [3]);
});
test("records beyond 1000 and after correction are handled", () => {
  const books = Array.from({length: 1500}, (_, i) => ({...complete,id:i+1}));
  books[1499] = {...books[1499], cover_path:null};
  assert.equal(classifyMissingBooks(books).missing.covers[0].id,1500);
  books[1499].cover_path="1500/cover.png";
  assert.equal(classifyMissingBooks(books).incompleteCount,0);
});
test("invalid views fall back to duplicates and pagination keeps selected view", () => {
  assert.equal(parseMaintenanceView("years"), "years");
  assert.equal(parseMaintenanceView("unknown"), "duplicates");
  assert.equal(parseMaintenanceView(["covers"]), "duplicates");
  assert.equal(maintenanceHref("categories", 3), "/books/maintenance?view=categories&page=3");
});


test("keyset reader honors an API row cap smaller than the requested batch size", async () => {
  const rows = Array.from({length: 1250}, (_, i) => ({id: i * 2 + 1}));
  const calls = [];
  const fake = { from() { let after = -1; return {
    select() { return this; }, order() { return this; }, limit() { return this; }, gt(column, value) { assert.equal(column, "id"); after = value; return this; },
    then(resolve) { calls.push(after); resolve({data: rows.filter(row => row.id > after).slice(0, 300), error:null}); }
  }; } };
  const result = [];
  for await (const batch of readBookBatches(fake, "id")) result.push(...batch);
  assert.deepEqual(result, rows);
  assert.equal(calls.length, 6);
});
test("keyset reader rejects an incomplete scan if a later request fails", async () => {
  let requests = 0;
  const fake = { from() { return { select() { return this; }, order() { return this; }, limit() { return this; }, gt() { return this; }, then(resolve) { requests++; resolve(requests === 1 ? {data:[{id:1}],error:null} : {data:null,error:{message:"network failed"}}); } }; } };
  await assert.rejects(async () => { for await (const batch of readBookBatches(fake,"id")) assert.ok(batch.length); }, /network failed/);
});


test("basic data identifies missing title or author and invalid, but not absent, series number", () => {
  assert.deepEqual(basicBookIssues(complete), []);
  const invalid = {...complete, id:2, title:" ", author:"", series_number:0};
  assert.deepEqual(basicBookIssues(invalid), ["title","author","series"]);
  assert.deepEqual(classifyMissingBooks([complete, invalid]).missing.details.map(b=>b.id), [2]);
  assert.equal(classifyMissingBooks([invalid]).incompleteCount,1);
  assert.deepEqual(basicBookIssues({...complete, series_number: 1}), []);
});
