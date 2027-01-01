export type AuthorBook = { id: number; author: string | null };
export type AuthorVariant = { name: string; bookIds: number[] };
export type AuthorVariantGroup = { key: string; variants: AuthorVariant[]; bookCount: number };

// Conservative candidates only: spelling changes are not inferred.
export function authorVariantKey(name: string | null | undefined) {
  return (name ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[\p{P}\s]+/gu, "");
}

export function groupAuthorVariants(books: Iterable<AuthorBook>): AuthorVariantGroup[] {
  const groups = new Map<string, Map<string, number[]>>();
  const seen = new Set<number>();
  for (const book of books) {
    if (seen.has(book.id) || !book.author) continue;
    seen.add(book.id);
    const key = authorVariantKey(book.author);
    if (!key) continue;
    let variants = groups.get(key);
    if (!variants) groups.set(key, variants = new Map());
    const ids = variants.get(book.author);
    if (ids) ids.push(book.id);
    else variants.set(book.author, [book.id]);
  }
  return Array.from(groups, ([key, names]) => {
    const variants = Array.from(names, ([name, bookIds]) => ({ name, bookIds: bookIds.sort((a,b) => a-b) }));
    variants.sort((a,b) => b.bookIds.length - a.bookIds.length || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return { key, variants, bookCount: variants.reduce((sum, item) => sum + item.bookIds.length,0) };
  }).filter(group => group.variants.length > 1);
}

export function sameAuthorVariantGroup(expected: AuthorVariantGroup, fresh: AuthorVariantGroup) {
  if (expected.key !== fresh.key || expected.variants.length !== fresh.variants.length) return false;
  const freshNames = new Map(fresh.variants.map(item => [item.name, item.bookIds]));
  return expected.variants.every(item => {
    const ids = freshNames.get(item.name);
    return ids?.length === item.bookIds.length && item.bookIds.every((id,i) => id === ids[i]);
  });
}

export function planAuthorStandardization(group: AuthorVariantGroup, target: string) {
  if (!target.trim() || !group.variants.some(item => item.name === target)) return null;
  return group.variants.filter(item => item.name !== target);
}
