import type * as cheerio from "cheerio";


/**
 * Extracts text from a Cheerio element and removes extra whitespace.
 */
export const extractText = ($el: cheerio.Cheerio<any>, fallback: string = ""): string =>
    cleanText($el.text()) || fallback;

/**
 * Removes diacritics and special characters from a name.
 */
export function convert(name: string) {
    return name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")  // Remove accents
        .replace(/[^\w\s]/gi, "");// Remove special characters, keep letters and spaces
}

/**
 * Normalizes a name for similar formats.
 */
export const normalizeName = (name: string): string =>
    convert(name).normalize("NFC").toLowerCase().replace(/\s+/g, "-").trim();

/**
 * Converts a string to an integer, stripping non-digit characters.
 * Returns 0 if conversion fails.
 */
export const toInt = (str: string): number =>
    parseInt(str.replace(/[^\d]/g, ""), 10) || 0;

/**
 * Cleans a string by removing line breaks, tabs, and extra spaces.
 */
export const cleanText = (str: string = ""): string =>
    str.replace(/[\r\n\t]/g, " ").replace(/\s+/g, " ").trim();


export function normalizeDate(input: string): string | null {
    const monthMap: { [key: string]: string } = {
        jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
        jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12"
    };

    // Normalize input
    if (typeof input !== "string") return null;
    input = input.toLowerCase().trim();

    const iso = input.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?=t|\b)/);
    const european = input.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/);
    const numeric = iso || european;
    if (numeric) {
        const [,year,month,day] = iso || ["",numeric[3],numeric[2],numeric[1]];
        const date = [year, month.padStart(2,"0"), day.padStart(2,"0")].join("-");
        const parsed = new Date(date);
        return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : null;
    }
    input = input.replace(/([a-z]{3,9})\s+(\d{1,2}),?\s+(\d{4})/, "$2 $1 $3");
    // Match formats like "Born on 19 December 1987" or "19 Dec 1987"
    const dateRegex = /(\d{1,2})[\s\-](\w{3,9})[\s\-](\d{4})/;
    const match = input.match(dateRegex);

    if (match) {
        let [, day, monthStr, year] = match;
        const month = monthMap[monthStr.slice(0, 3).toLowerCase()];
        if (!month) return null;

        if (day.length === 1) day = "0" + day;
        return `${year}-${month}-${day}`;
    }

    return null;
}
