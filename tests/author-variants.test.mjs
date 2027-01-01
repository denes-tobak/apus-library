import test from "node:test";
import assert from "node:assert/strict";
import { authorVariantKey, groupAuthorVariants, sameAuthorVariantGroup, planAuthorStandardization } from "../lib/books/author-variants.ts";
const books = [{id:1,author:"Jókai Mór"},{id:2,author:"  JOKAI  MOR "},{id:3,author:"Jókai Mór"},{id:4,author:"Mór Jókai"},{id:5,author:"George Orwell"}];
test("normalizes punctuation, accents, case and spacing but not different spelling or name order",()=>{
  assert.equal(authorVariantKey("J. K. Rowling"),authorVariantKey("J.K. ROWLING"));
  assert.equal(authorVariantKey("Jókai Mór"),authorVariantKey("jokai mor"));
  assert.notEqual(authorVariantKey("Jókai Mór"),authorVariantKey("Mór Jókai"));
  assert.notEqual(authorVariantKey("George Orwell"),authorVariantKey("George Orwel"));
});
test("groups only different exact spellings, counts books and ignores blank names",()=>{
  const groups=groupAuthorVariants([...books,{id:6,author:" "},{id:7,author:null},books[0]]);
  assert.equal(groups.length,1);
  assert.equal(groups[0].bookCount,3);
  assert.deepEqual(groups[0].variants[0],{name:"Jókai Mór",bookIds:[1,3]});
});
test("plan affects only reviewed variants and rejects unknown canonical names",()=>{
  const [group]=groupAuthorVariants(books);
  assert.deepEqual(planAuthorStandardization(group,"Jókai Mór"),[{name:"  JOKAI  MOR ",bookIds:[2]}]);
  assert.equal(planAuthorStandardization(group,"Another author"),null);
  assert.equal(planAuthorStandardization(group,""),null);
});
test("stale membership and newly added books are detected before updates",()=>{
  const [group]=groupAuthorVariants(books);
  assert.equal(sameAuthorVariantGroup(group,groupAuthorVariants([...books].reverse())[0]),true);
  const [fresh]=groupAuthorVariants([...books,{id:10,author:"Jókai Mór"}]);
  assert.equal(sameAuthorVariantGroup(group,fresh),false);
  const [changed]=groupAuthorVariants(books.map(b=>b.id===2?{...b,id:99}:b));
  assert.equal(sameAuthorVariantGroup(group,changed),false);
  assert.deepEqual(groupAuthorVariants(books.map(b=>b.id===2?{...b,author:"Jókai Mór"}:b)),[]);
});
