/** The library uses dot-separated thousands in Hungarian and local grouping otherwise. */
export function createLibraryCountFormatter(locale: string): Intl.NumberFormat {
  return new Intl.NumberFormat(locale === "hu" ? "de-DE" : locale);
}
