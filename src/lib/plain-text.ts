import * as cheerio from "cheerio";

/** HTML (or text holding entities like `&amp;`) as plain text, for places that render a string as is. Server only. */
export function toPlainText(value: string): string {
  const stripped = value.replace(/<[^>]+>/g, " ");
  return cheerio.load(stripped, null, false).text().replace(/\s+/g, " ").trim();
}
