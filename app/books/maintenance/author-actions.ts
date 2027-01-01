"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { groupAuthorVariants, planAuthorStandardization, sameAuthorVariantGroup, type AuthorBook, type AuthorVariantGroup } from "@/lib/books/author-variants";
import { maintenanceHref } from "@/lib/books/maintenance";
import { readBookBatches } from "@/services/books/read-book-batches";

export type AuthorStandardizationState = { error: string | null };

function invalidateMaintenance() {
  revalidatePath("/dashboard");
  revalidatePath("/books", "layout");
}

export async function standardizeAuthorGroup(
  expected: AuthorVariantGroup,
  page: number,
  _state: AuthorStandardizationState,
  formData: FormData,
): Promise<AuthorStandardizationState> {
  void _state;
  const t = await getTranslations("Maintenance");
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: t("sessionExpired") };
  const target = formData.get("target");
  if (formData.get("confirmed") !== "yes" || typeof target !== "string") return { error: t("authors.confirmRequired") };
  let fresh: AuthorVariantGroup | undefined;
  try {
    const books: AuthorBook[] = [];
    for await (const batch of readBookBatches<AuthorBook>(supabase, "id,author")) books.push(...batch);
    fresh = groupAuthorVariants(books).find(group => group.key === expected.key);
  } catch (error) {
    console.error("Author variant recheck failed:", error);
    return { error: t("authors.recheckFailed") };
  }
  if (!fresh || !sameAuthorVariantGroup(expected, fresh)) return { error: t("authors.stale") };
  const plan = planAuthorStandardization(fresh, target);
  if (!plan?.length) return { error: t("authors.confirmRequired") };
  const updatedAt = new Date().toISOString();
  // Match exact old names and reviewed numeric IDs. Bounded requests avoid long URLs.
  // Each batch is atomic; a later failure can leave earlier batches applied.
  try {
    for (const variant of plan) {
      for (let start = 0; start < variant.bookIds.length; start += 200) {
        const ids = variant.bookIds.slice(start, start + 200);
        const { data, count, error } = await supabase.from("books")
          .update({ author: target, updated_at: updatedAt }, { count: "exact" })
          .eq("author", variant.name).in("id", ids).select("id");
        if (error || (count ?? data?.length) !== ids.length) {
          console.error("Author standardization batch incomplete:", error);
          return { error: t("authors.partial") };
        }
      }
    }
  } catch (error) {
    console.error("Author standardization failed:", error);
    return { error: t("authors.partial") };
  }
  invalidateMaintenance();
  redirect(maintenanceHref("authors", Number.isSafeInteger(page) && page > 0 ? page : 1));
}
