import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { expect, vi } from "vitest";
import { applyCodeBinding, bindVersionCodes, isSolutionRow } from "@/lib/grading/excel-utils";
import type { ExamRow, ItemAnalysisRow } from "@/lib/grading/types";

/**
 * Real exam and student files for the local-only tests, in private/grading-samples/
 * at the repo root. The folder is gitignored and must never be committed: it holds
 * real student data. Wherever it is missing (CI, fresh clones) those tests skip.
 */
export const SAMPLE_DIR = path.resolve(import.meta.dirname, "../../../../private/grading-samples");

/**
 * GRADING_SAMPLES, read at each call:
 * - unset: a local-only test skips when its sample file is missing;
 * - "strict" (`npm run test:grading-samples`): a missing sample file is an error;
 * - "record" (`npm run test:grading-samples -- --record`): baselines are written.
 */
const samplesMode = () => process.env.GRADING_SAMPLES ?? "";

/** Whether a local-only sample path exists. In strict mode a missing path is an error. */
export function hasSample(p: string): boolean {
  if (existsSync(p)) return true;
  if (samplesMode() === "strict") throw new Error(`GRADING_SAMPLES=strict, but ${p} is missing`);
  return false;
}

/**
 * Compare with a baseline file, which a test run only reads: a missing baseline is a
 * failure, never written, so a run can never make its own reference (Codex 006, P2).
 * Baselines are written only on purpose, in record mode, from a known-good version (the
 * current ones were recorded by the grading app 1.9.1).
 */
export async function expectBaseline(actual: string, file: string): Promise<void> {
  if (samplesMode() === "record") {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, actual);
    return;
  }
  if (!existsSync(file)) {
    throw new Error(`The baseline ${file} is missing. A test run never writes one (see samples.local.test.ts).`);
  }
  expect(actual).toBe(readFileSync(file, "utf8"));
}

/** Build an ExamRow with question columns "1".."n" from an answer list. */
export function examRow(ID: string, Code: string, answers: string[]): ExamRow {
  const row: ExamRow = { ID, Code };
  answers.forEach((answer, i) => {
    row[String(i + 1)] = answer;
  });
  return row;
}

/** Create a browser File from text or bytes (as an upload would provide). */
export function makeFile(content: string | Uint8Array, name: string): File {
  const part = typeof content === "string" ? content : new Uint8Array(content);
  return new File([part], name);
}

/** Read a Blob's bytes through FileReader, as the browser code does. */
export function blobToBytes(blob: Blob): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

/** Read a Blob as text through FileReader. */
export function blobToText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

/** Parse workbook bytes into { sheetName: rows-as-arrays } (header row first). */
export function readWorkbookSheets(bytes: Uint8Array): Record<string, unknown[][]> {
  const workbook = XLSX.read(bytes, { type: "array" });
  const sheets: Record<string, unknown[][]> = {};
  for (const name of workbook.SheetNames) {
    sheets[name] = XLSX.utils.sheet_to_json(workbook.Sheets[name], {
      header: 1,
      defval: "",
    });
  }
  return sheets;
}

/**
 * Capture downloads made through `URL.createObjectURL` + `<a>.click()`
 * (the template generators). Returns the captured blobs with their filenames.
 */
export function captureLinkDownloads() {
  const blobs: Blob[] = [];
  const downloads: { filename: string; blob: Blob }[] = [];

  const createSpy = vi.fn((obj: Blob | MediaSource) => {
    blobs.push(obj as Blob);
    return `blob:mock/${blobs.length - 1}`;
  });
  Object.defineProperty(URL, "createObjectURL", { value: createSpy, configurable: true });
  Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });

  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      const index = Number(this.href.split("/").pop());
      downloads.push({ filename: this.download, blob: blobs[index] });
    });

  return {
    downloads,
    restore: () => clickSpy.mockRestore(),
  };
}

/**
 * Bind item-analysis codes to student codes exactly as Step 3 does, using the
 * production binder (bindVersionCodes, P12): exact sets pass through, a unique
 * all-digit match by number is applied, and otherwise the mapping screen's
 * suggestion is accepted. (The name is historical: binding is no longer only
 * by position.)
 */
export function mapCodesByPosition(
  itemAnalysis: ItemAnalysisRow[],
  studentData: ExamRow[]
): ItemAnalysisRow[] {
  const studentCodes = studentData.filter((r) => !isSolutionRow(r)).map((r) => String(r.Code).trim());
  const binding = bindVersionCodes(studentCodes, itemAnalysis.map((ia) => String(ia.code).trim()));
  if (binding.kind === "exact") return itemAnalysis;
  if (binding.kind === "numeric") return applyCodeBinding(itemAnalysis, binding.itemToStudent);
  const reverse = new Map([...binding.suggestion].map(([student, item]) => [item, student]));
  return applyCodeBinding(itemAnalysis, reverse);
}

/**
 * JSON with non-finite numbers made explicit (JSON.stringify would silently
 * turn NaN/Infinity into null).
 */
export function stableJSON(value: unknown): string {
  return JSON.stringify(
    value,
    (_key, v) => {
      if (typeof v === "number" && !Number.isFinite(v)) return `__${String(v)}__`;
      return v;
    },
    2
  );
}
