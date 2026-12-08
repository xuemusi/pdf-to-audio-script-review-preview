// Reading a document in the visitor's own browser and turning it into a list
// of paragraphs a person can correct before anything is spoken.
//
// Nothing here sends a file or a word anywhere: the PDF is parsed by pdf.js
// in the page, and the text never leaves the device.

export type ReviewFlag = "runningHead" | "pageNumber" | "footnote";

export type ReviewParagraph = {
  id: string;
  /** The page the paragraph was printed on, counted from 1. Null for pasted text. */
  page: number | null;
  text: string;
  flags: ReviewFlag[];
  /** Kept paragraphs are the ones that get read aloud and saved. */
  kept: boolean;
};

export type ReviewDocument = {
  paragraphs: ReviewParagraph[];
  pages: number;
  words: number;
  source: "pdf" | "text";
  fileName: string;
};

/** The reasons a document cannot be read, each with its own honest message. */
export type ReviewErrorCode = "notPdf" | "encrypted" | "scanned" | "empty" | "generic";

export class ReviewError extends Error {
  code: ReviewErrorCode;
  page?: number;
  constructor(code: ReviewErrorCode, message: string, page?: number) {
    super(message);
    this.code = code;
    this.page = page;
  }
}

const PDFJS_WORKER = "/pdfjs/pdf.worker.min.mjs";
const PDFJS_CMAPS = "/pdfjs/cmaps/";
const PDFJS_FONTS = "/pdfjs/standard_fonts/";
const PDFJS_WASM = "/pdfjs/wasm/";

type PdfTextItem = {
  str: string;
  transform: number[];
  width: number;
  hasEOL: boolean;
};

type PdfPage = {
  getTextContent(): Promise<{ items: unknown[] }>;
  view: number[];
};

type PdfDocument = {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
  destroy(): void;
};

type PdfJs = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(source: Record<string, unknown>): { promise: Promise<PdfDocument> };
};

let pdfjsPromise: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      const pdfjs = (mod as unknown as { default?: unknown }) as PdfJs;
      pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return pdfjs;
    });
  }
  return pdfjsPromise;
}

export async function openPdf(file: File): Promise<PdfDocument> {
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const magic = String.fromCharCode(...head);
  if (!magic.startsWith("%PDF")) {
    throw new ReviewError("notPdf", "This file could not be opened as a PDF.");
  }
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    const task = pdfjs.getDocument({
      data,
      cMapUrl: PDFJS_CMAPS,
      cMapPacked: true,
      standardFontDataUrl: PDFJS_FONTS,
      wasmUrl: PDFJS_WASM,
      isEvalSupported: false,
    });
    return await task.promise;
  } catch (cause) {
    const name = String((cause as { name?: string })?.name ?? "");
    const message = String((cause as { message?: string })?.message ?? "");
    if (name === "PasswordException" || /password/i.test(message)) {
      throw new ReviewError("encrypted", "This PDF is locked with a password.");
    }
    if (name === "InvalidPDFException" || /invalid pdf/i.test(message)) {
      throw new ReviewError("notPdf", "This file could not be opened as a PDF.");
    }
    throw new ReviewError("generic", "This document could not be read.");
  }
}

/** The page count and the file's own words, before any paragraph is listed. */
export type DocumentOutline = {
  pages: number;
  bytes: number;
  fileName: string;
};

export function outlineOf(file: File, pages: number): DocumentOutline {
  return { pages, bytes: file.size, fileName: file.name };
}

type Line = { text: string; y: number; page: number };

function joinItems(items: PdfTextItem[]): Line[] {
  const lines: Line[] = [];
  let current = "";
  let currentY = Number.NaN;
  for (const item of items) {
    const y = item.transform?.[5] ?? 0;
    const x = item.transform?.[4] ?? 0;
    if (!Number.isFinite(currentY)) currentY = y;
    if (Math.abs(y - currentY) > 2 && current.trim()) {
      lines.push({ text: current.trim(), y: currentY, page: 0 });
      current = "";
      currentY = y;
    }
    if (!current) {
      currentY = y;
    }
    if (current && x > 0 && !/\s$/.test(current) && !/^[,.;:!?)\]]/.test(item.str)) {
      current += " ";
    }
    current += item.str;
    if (item.hasEOL) {
      lines.push({ text: current.trim(), y: currentY, page: 0 });
      current = "";
      currentY = Number.NaN;
    }
  }
  if (current.trim()) lines.push({ text: current.trim(), y: currentY, page: 0 });
  return lines.filter((line) => line.text.length > 0);
}

const PAGE_NUMBER = /^\s*(?:page\s+)?\d+(?:\s*(?:of|\/)\s*\d+)?\s*$/i;
const PAGE_NUMBER_DASH = /^\s*[—–-]\s*\d+\s*[—–-]\s*$/;
const FOOTNOTE_MARK = /^\s*(?:\d{1,3}|[*†‡§¶])\s+[A-Z(“"']/;
const ROMAN_PAGE = /^\s*[ivxlcdm]{1,7}\s*$/i;

function isPageNumber(text: string): boolean {
  return PAGE_NUMBER.test(text) || PAGE_NUMBER_DASH.test(text) || ROMAN_PAGE.test(text);
}

function normalise(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").replace(/\d+/g, "#").trim();
}

/** Group the lines of every page into paragraphs and flag the three kinds of
 *  furniture a script review is about: running heads, page numbers, footnotes. */
export function buildParagraphs(pagesOfLines: Line[][]): ReviewParagraph[] {
  const paragraphs: ReviewParagraph[] = [];
  const runningHeadCounts = new Map<string, number>();
  const headCandidates = new Map<string, number>();

  for (const lines of pagesOfLines) {
    if (lines.length === 0) continue;
    const head = normalise(lines[0].text);
    if (head.length > 1 && head.length < 120 && !isPageNumber(lines[0].text)) {
      headCandidates.set(head, (headCandidates.get(head) ?? 0) + 1);
    }
  }
  for (const [key, count] of headCandidates) {
    if (count >= 3) runningHeadCounts.set(key, count);
  }

  let id = 0;
  pagesOfLines.forEach((lines, pageIndex) => {
    const page = pageIndex + 1;
    if (lines.length === 0) return;
    const heights = lines
      .slice(1)
      .map((line, index) => Math.abs(lines[index].y - line.y))
      .filter((value) => value > 0.5);
    const sorted = [...heights].sort((a, b) => a - b);
    const typical = sorted.length ? sorted[Math.floor(sorted.length / 2)] : 14;

    let buffer: string[] = [];
    const flush = () => {
      const text = buffer.join(" ").replace(/\s+/g, " ").trim();
      buffer = [];
      if (!text) return;
      const flags: ReviewFlag[] = [];
      if (isPageNumber(text)) flags.push("pageNumber");
      if (runningHeadCounts.has(normalise(text))) flags.push("runningHead");
      paragraphs.push({
        id: `p${id++}`,
        page,
        text,
        flags,
        kept: flags.length === 0,
      });
    };

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      const next = lines[index + 1];
      const gap = next ? Math.abs(line.y - next.y) : typical;
      const isFootnote = FOOTNOTE_MARK.test(line.text) && line.text.length < 320;
      if (isFootnote) {
        flush();
        paragraphs.push({
          id: `p${id++}`,
          page,
          text: line.text,
          flags: ["footnote"],
          kept: false,
        });
        continue;
      }
      buffer.push(line.text);
      const looksLikeHeading =
        line.text.length < 70 &&
        !/[.!?;:,]$/.test(line.text) &&
        (gap > typical * 1.6 || index === lines.length - 1);
      if (looksLikeHeading || gap > typical * 1.7) flush();
    }
    flush();
  });

  return paragraphs;
}

export function paragraphsFromText(text: string): ReviewParagraph[] {
  const blocks = text
    .split(/\n\s*\n+/)
    .map((block) => block.replace(/\s+/g, " ").trim())
    .filter((block) => block.length > 0);
  return blocks.map((block, index) => ({
    id: `t${index}`,
    page: null,
    text: block,
    flags: [] as ReviewFlag[],
    kept: true,
  }));
}

export function countWords(paragraphs: ReviewParagraph[]): number {
  return paragraphs.reduce((total, paragraph) => {
    const words = paragraph.text.split(/\s+/).filter(Boolean).length;
    return total + words;
  }, 0);
}

/** The full read: every page's lines, then the paragraphs a person edits. */
export async function readDocument(
  file: File,
  onProgress?: (stage: string, done: number, total: number) => void,
): Promise<{ document: PdfDocument; paragraphs: ReviewParagraph[]; pages: number }> {
  const document = await openPdf(file);
  const pagesOfLines: Line[][] = [];
  let read = 0;
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = (content.items as PdfTextItem[]).filter((item) =>
      typeof item?.str === "string",
    );
    const lines = joinItems(items).map((line) => ({ ...line, page: pageNumber }));
    pagesOfLines.push(lines);
    read += 1;
    onProgress?.("Reading the pages", read, document.numPages);
    if (read === 1 && lines.length === 0) {
      // A first page with no text at all usually means a scan.
      const second = await document.getPage(Math.min(2, document.numPages));
      const secondContent = await second.getTextContent();
      const secondItems = (secondContent.items as PdfTextItem[]).filter(
        (item) => typeof item?.str === "string" && item.str.trim(),
      );
      if (secondItems.length === 0) {
        document.destroy();
        throw new ReviewError("scanned", "This PDF has no text layer, so nothing can be read from it.");
      }
    }
  }
  const paragraphs = buildParagraphs(pagesOfLines);
  if (paragraphs.length === 0) {
    document.destroy();
    throw new ReviewError("scanned", "No text could be read from this document.");
  }
  onProgress?.("Flagging headers and footnotes", document.numPages, document.numPages);
  return { document, paragraphs, pages: document.numPages };
}
