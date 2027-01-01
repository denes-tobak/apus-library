"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { DeleteBookState } from "@/app/books/[id]/actions";
import type { DuplicateBook } from "@/lib/books/duplicate-books";
import { createClient } from "@/lib/supabase/server";
import { findDuplicateBooks } from "@/services/books/find-duplicate-books";

export async function deleteDuplicateBook(
  expected: DuplicateBook,
  page: number,
): Promise<DeleteBookState> {
  const t = await getTranslations("Maintenance");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: t("sessionExpired") };
  if (!Number.isSafeInteger(expected?.id) || expected.id < 1) return { error: t("changedRecord") };
  const { data: book, error: loadError } = await supabase.from("books")
    .select("id,title,author,published_year").eq("id", expected.id).maybeSingle();
  if (loadError) return { error: t("deleteFailed") };
  if (!book || book.title !== expected.title || book.author !== expected.author || book.published_year !== expected.published_year) {
    return { error: t("changedRecord") };
  }
  try {
    const matches = await findDuplicateBooks(supabase, book.title, book.author);
    if (!matches.some((match) => match.id !== book.id)) return { error: t("noLongerDuplicate") };
  } catch (error) {
    console.error("Failed to recheck duplicate:", error);
    return { error: t("deleteFailed") };
  }
  let query = supabase.from("books").delete().eq("id", book.id)
    .eq("title", book.title).eq("author", book.author);
  query = book.published_year === null ? query.is("published_year", null) : query.eq("published_year", book.published_year);
  const { data: deleted, error } = await query.select("id").maybeSingle();
  if (error || !deleted) return { error: t("deleteFailed") };
  revalidatePath("/dashboard");
  revalidatePath("/books");
  revalidatePath(`/books/${book.id}`);
  revalidatePath("/books/maintenance");
  redirect(`/books/maintenance?page=${Number.isSafeInteger(page) && page > 0 ? page : 1}`);
}
