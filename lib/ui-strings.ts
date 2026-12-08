// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.
//
// The site's to write and extend: the starter ships it empty.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // ── The chrome ──────────────────────────────────────────────────────────
  skipToContent: "Skip to content",
  headerMenu: "Menu",
  headerMenuOpen: "Open the menu",
  headerMenuClose: "Close the menu",
  footerLegalNote: "Independent site. Not affiliated with Mozilla or the model author.",

  // ── The script review tool: choosing the document ─────────────────────
  toolDropLabel: "Drop a PDF here, or choose one from your device",
  toolChooseButton: "Choose a PDF",
  toolChangeButton: "Choose a different PDF",
  toolFileName: "File",
  toolTextLabel: "Or paste the text to review",
  toolTextPlaceholder: "Paste a script, a report or an article",
  toolTextClear: "Clear the pasted text",
  toolPrimaryMissing: "Add a PDF to review",
  toolPrimaryReady: "Review this document",
  toolJumpLink: "Review this document",
  toolPrimaryWorking: "Reading the document",
  toolExampleNote: "No file at hand?",
  toolExampleDocument: "Try the sample document",
  toolExampleText: "Try the sample text",
  toolExampleCredit:
    "Both samples are ours, released as CC0: the sample script and a PDF laid out from it.",
  toolCancel: "Stop",

  // ── The script review tool: stages and progress ────────────────────────
  stageReading: "Reading the pages",
  stageParagraphs: "Finding the paragraphs",
  stageReady: "Ready to listen",
  stageProgress: "{done} of {total} pages read",
  stageWorking: "Working on page {page}",

  // ── The script review tool: the review list ───────────────────────────
  reviewHeading: "The paragraphs to read",
  reviewEmpty: "Nothing is here yet. Add a PDF above and the paragraphs will appear here, each one with the page it came from.",
  reviewPageLabel: "Page {page}",
  reviewKeep: "Keep",
  reviewDrop: "Drop from the reading",
  reviewEdit: "Edit",
  reviewEditLabel: "Edit paragraph {n}",
  reviewEditSave: "Save the text",
  reviewEditCancel: "Keep the old text",
  reviewMoveUp: "Move up",
  reviewMoveDown: "Move down",
  reviewKept: "{kept} of {total} paragraphs kept",
  reviewDroppedNote: "Dropped paragraphs are not read aloud and not exported.",
  reviewHeaderFlag: "Running head",
  reviewFootnoteFlag: "Footnote",
  reviewPageNumberFlag: "Page number",
  reviewEditSaved: "Paragraph {n} updated",
  reviewMoved: "Paragraph {n} moved",

  // ── The script review tool: errors ─────────────────────────────────────
  errorNotPdf: "This file could not be opened as a PDF. Choose a PDF saved from a reader, not a renamed image.",
  errorEncrypted: "This PDF is locked with a password. Open it on your own device, save an unlocked copy, and try that one.",
  errorScanned: "Page {page} has no text layer, so nothing can be read from it. A scanned page needs OCR before it can be read aloud.",
  errorEmpty: "No text could be read from this document. A PDF made only of scans has nothing to read.",
  errorTextOnly: "No PDF was added, but the pasted text was read. Add a PDF to see the page numbers.",
  errorGeneric: "This document could not be read. Try another PDF.",
  errorDismiss: "Dismiss this message",

  // ── The listening state ────────────────────────────────────────────────
  voiceDeviceDefault: "Device default",
  voiceNote: "Read with the voices installed on this device — the device's own voices, not a cloud voice.",
  playButton: "Play kept paragraphs",
  pauseButton: "Pause",
  resumeButton: "Resume",
  stopButton: "Stop reading",
  nowPlaying: "Now reading",
  elapsed: "Elapsed",
  total: "Total",
  timeOf: "{elapsed} of {total}",
  spaceHint: "Press Space to pause or resume while the reading plays.",
  listenHeading: "Listen",
  listenIdle: "Nothing is playing yet. Press play and the paragraphs are read one after another, each one highlighted while it is spoken.",
  listenDone: "The reading is finished.",
  listenVoiceLabel: "Voice",
  listenVoiceDefault: "The device's default voice",
  listenVoiceNote: "Every voice here is the one your own device already has.",
  listenUnsupported: "This browser cannot read text aloud. The paragraphs are still listed above, and the export below still works.",

  // ── The export state ───────────────────────────────────────────────────
  exportHeading: "Save the audio",
  exportButton: "Download audio",
  exportPreparing: "Preparing the audio file",
  exportReady: "The audio file is ready to save.",
  exportFormatMp3: "MP3",
  exportFormatWav: "WAV",
  exportFormatNote: "The format depends on what this browser's encoder supports: MP3 when it loads, WAV otherwise.",
  exportEmpty: "Add a document and the audio file can be saved here.",
  exportNoParagraphs: "Every paragraph is dropped. Keep at least one and the file can be saved.",

  // ── The contact form ───────────────────────────────────────────────────
  contactNameLabel: "Your name",
  contactEmailLabel: "Your email address",
  contactMessageLabel: "Your message",
  contactMessagePlaceholder: "What went wrong, or what you would like to see",
  contactSubmit: "Send the message",
  contactSending: "Sending the message",
  contactEmptyError: "Write a message before sending.",
  contactEmailError: "Write an email address we can answer at.",
  contactSuccess: "Your message was saved. We answer by email.",
  contactFailure: "The message could not be saved. Please write to the address on this page.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
