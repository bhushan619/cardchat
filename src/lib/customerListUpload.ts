import { z } from "zod";

export const MAX_CUSTOMER_LIST_ROWS = 5000;
export const MAX_CUSTOMER_LIST_BYTES = 1024 * 1024;

const aliasSchema = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/);

export type CustomerListImport = {
  aliases: string[];
  invalidRows: number[];
  duplicateCount: number;
};

function csvCells(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

export function parseCustomerListCsv(text: string): CustomerListImport {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.trim());
  if (headerIndex < 0 || csvCells(lines[headerIndex])[0]?.trim().toLowerCase() !== "alias") {
    throw new Error('The first row must contain an "alias" header');
  }

  const dataRows = lines
    .map((line, index) => ({ line, rowNumber: index + 1 }))
    .slice(headerIndex + 1)
    .filter(({ line }) => line.trim());
  if (dataRows.length > MAX_CUSTOMER_LIST_ROWS) {
    throw new Error(`Customer lists are limited to ${MAX_CUSTOMER_LIST_ROWS.toLocaleString()} rows`);
  }

  const aliases: string[] = [];
  const invalidRows: number[] = [];
  let duplicateCount = 0;
  for (const { line, rowNumber } of dataRows) {
    const parsed = aliasSchema.safeParse(csvCells(line)[0] ?? "");
    if (!parsed.success) {
      invalidRows.push(rowNumber);
      continue;
    }
    if (aliases.includes(parsed.data)) duplicateCount += 1;
    else aliases.push(parsed.data);
  }
  if (!aliases.length) throw new Error("No valid six-character customer aliases found");
  return { aliases, invalidRows, duplicateCount };
}

export function mergeCustomerAliases(current: string[], imported: string[]): string[] {
  return [...new Set([...current, ...imported].map((alias) => alias.trim().toUpperCase()).filter(Boolean))];
}

export const CUSTOMER_LIST_TEMPLATE = "alias\nA7X3KP\nK9M2BL\nR4P8TN\n";
