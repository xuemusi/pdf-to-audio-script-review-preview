// The site's own stylesheet for the pages, layered on the recipe sheet.
//
// The recipe carries the tool's own surfaces; this file carries the page
// skeleton: the petrol band, the white card that overlaps it, the reading
// column and the tone steps that separate one section from the next.
//
// One reading measure runs through the whole site: 78ch, the width the
// design's own recipe uses for prose. Every paragraph, list item and
// heading is set in it, so the eye never has to re-find the right edge.

export const pageStyles = `
.pv-skip {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: 100;
  background: #ffffff;
  color: #0E5A6B;
  padding: 12px 18px;
  border-radius: 0 0 8px 0;
  font-weight: 600;
}
.pv-skip:focus {
  left: 0;
}

.pv-main {
  background: #eef2f3;
}

/* ── The petrol band ─────────────────────────────────────────────────── */
.pv-band {
  background: #0E5A6B;
  color: #ffffff;
  padding: 56px 0 104px;
}
.pv-band-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  gap: 48px;
  align-items: center;
}
.pv-band-inner.pv-band-plain {
  grid-template-columns: minmax(0, 1fr);
}
.pv-band-copy {
  min-width: 0;
}
.pv-h1 {
  color: #ffffff;
  font-size: clamp(2rem, 1.2rem + 2.6vw, 3.1rem);
  line-height: 1.1;
  letter-spacing: -0.02em;
  margin: 0 0 18px;
  max-width: 20ch;
  text-wrap: balance;
}
.pv-lede {
  color: #d7e9ec;
  font-size: 1.125rem;
  line-height: 1.55;
  max-width: 78ch;
  margin: 0 0 26px;
  text-wrap: balance;
}
.pv-band-links {
  display: flex;
  flex-wrap: wrap;
  gap: 14px 22px;
  align-items: center;
}
.pv-band-links a {
  color: #ffffff;
  text-decoration: underline;
  text-underline-offset: 4px;
  font-weight: 600;
  padding: 6px 2px;
}
.pv-band-links a:hover {
  color: #bfe0e6;
}
.pv-band-links .pv-band-primary {
  background: #ffffff;
  color: #0E5A6B;
  text-decoration: none;
  padding: 13px 24px;
  border-radius: 10px;
  font-size: 1rem;
}
.pv-band-links .pv-band-primary:hover {
  background: #e6f1f3;
  color: #0E5A6B;
}
.pv-band-figure {
  margin: 0;
}
.pv-band-figure img {
  display: block;
  width: 100%;
  height: 236px;
  object-fit: cover;
  border-radius: 12px;
}
.pv-band-figure figcaption {
  margin-top: 10px;
  color: #cfe6ea;
  font-size: 0.875rem;
  line-height: 1.5;
}

/* ── The tool card ───────────────────────────────────────────────────── */
.pv-tool-zone {
  max-width: 1180px;
  margin: -64px auto 0;
  padding: 0;
  position: relative;
  z-index: 5;
}
.pv-tool-card {
  scroll-margin-top: 96px;
  background: #ffffff;
  border-radius: 16px;
  padding: 24px;
  border: 1px solid #dbe3e5;
  box-shadow: 0 12px 28px rgba(14, 42, 50, 0.10);
}

[data-tool-primary] {
  scroll-margin-top: 96px;
}

.pv-under-tool {
  max-width: 1180px;
  margin: 0 auto;
  padding: 30px 24px 0;
}
.pv-under-tool p {
  max-width: 78ch;
  color: #33464c;
  font-size: 1rem;
  line-height: 1.65;
  margin: 0 auto 14px;
  text-wrap: pretty;
}

/* ── Sections ───────────────────────────────────────────────────────── */
.pv-section {
  max-width: 1180px;
  margin: 0 auto;
  padding: 56px 24px 0;
}
.pv-section-inner {
  max-width: 1132px;
  margin: 0 auto;
}
/* The reading column: one measure, centred in the container when nothing
   goes beside it, so no half of the screen is ever left empty. */
.pv-prose {
  max-width: 78ch;
  margin: 0 auto;
}
.pv-section--wide .pv-section-inner {
  max-width: none;
}
.pv-section-split {
  display: grid;
  grid-template-columns: minmax(0, 78ch) minmax(240px, 1fr);
  gap: 48px;
  align-items: start;
}
.pv-h2 {
  font-size: clamp(1.5rem, 1.1rem + 1.2vw, 2rem);
  line-height: 1.2;
  letter-spacing: -0.01em;
  margin: 0 0 14px;
  color: #12333c;
  text-wrap: balance;
}
.pv-h3 {
  font-size: 1.0625rem;
  line-height: 1.35;
  margin: 0 0 6px;
  color: #12333c;
  text-wrap: balance;
}
.pv-lead {
  font-size: 1.0625rem;
  line-height: 1.6;
  color: #3b5158;
  margin: 0 0 24px;
  text-wrap: pretty;
}

/* ── Lists: one measure, cards that overhang it by their own padding ── */
.pv-items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}
.pv-item {
  background: #ffffff;
  border-radius: 12px;
  padding: 18px 20px;
  margin: 0 -20px;
}
.pv-item .pv-h3 {
  margin: 0;
}
.pv-item-body {
  margin: 0;
  color: #3b5158;
  line-height: 1.6;
  font-size: 1rem;
  text-wrap: pretty;
}
.pv-item-body a {
  color: #0E5A6B;
  text-underline-offset: 3px;
}

.pv-steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 14px;
}
.pv-step {
  background: #ffffff;
  border-radius: 12px;
  padding: 18px 20px;
  margin: 0 -20px;
}
.pv-step .pv-h3 {
  margin: 0 0 6px;
  display: flex;
  gap: 12px;
  align-items: baseline;
}
.pv-step .pv-item-body {
  margin: 0;
}
.pv-step-number {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #0E5A6B;
  color: #ffffff;
  font-size: 0.9375rem;
  font-weight: 600;
}

/* ── Pictures ────────────────────────────────────────────────────────── */
.pv-figure {
  margin: 0;
}
.pv-figure img {
  display: block;
  width: 100%;
  height: 300px;
  object-fit: cover;
  border-radius: 12px;
}
.pv-figure figcaption {
  margin-top: 10px;
  color: #5b7078;
  font-size: 0.9375rem;
  line-height: 1.5;
  max-width: 78ch;
}

/* ── Tables ──────────────────────────────────────────────────────────── */
.pv-table-wrap {
  overflow-x: auto;
  background: #ffffff;
  border-radius: 12px;
  padding: 6px 20px 18px;
}
.pv-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9688rem;
  text-align: left;
}
.pv-table th,
.pv-table td {
  padding: 12px 10px;
  border-bottom: 1px solid #dde5e7;
  vertical-align: top;
  line-height: 1.5;
}
.pv-table thead th {
  color: #12333c;
  font-size: 0.9375rem;
}
.pv-table tbody th {
  font-weight: 600;
  color: #12333c;
}
.pv-table-caption {
  margin: 14px 0 0;
  color: #5b7078;
  font-size: 0.9375rem;
}

/* ── The questions ───────────────────────────────────────────────────── */
.pv-faq-layout {
  display: grid;
  grid-template-columns: minmax(0, 78ch) minmax(240px, 1fr);
  gap: 48px;
  align-items: start;
}
.pv-faq {
  margin: 0;
  display: grid;
  gap: 14px;
}
.pv-faq-row {
  background: #ffffff;
  border-radius: 12px;
  padding: 18px 20px;
  margin: 0 -20px;
}
.pv-faq-question {
  margin: 0 0 6px;
  font-size: 1.0625rem;
  line-height: 1.35;
  font-weight: 600;
  color: #12333c;
  text-wrap: balance;
}
.pv-faq-answer {
  margin: 0;
  color: #3b5158;
  line-height: 1.6;
  text-wrap: pretty;
}
.pv-faq-answer a {
  color: #0E5A6B;
  text-underline-offset: 3px;
}
.pv-aside {
  background: #ffffff;
  border-radius: 12px;
  padding: 20px 22px;
  border-left: 3px solid #0E5A6B;
}
.pv-aside p {
  margin: 0 0 10px;
  color: #3b5158;
  line-height: 1.6;
  font-size: 0.9688rem;
}
.pv-aside p:last-child {
  margin-bottom: 0;
}
.pv-aside a {
  color: #0E5A6B;
  font-weight: 600;
  text-underline-offset: 3px;
}

/* ── The closing action ──────────────────────────────────────────────── */
.pv-back-zone {
  padding-bottom: 72px;
}
.pv-back-zone .pv-section-inner {
  max-width: 78ch;
  margin: 0 auto;
}
.pv-back {
  display: inline-block;
  padding: 6px 0;
  color: #0E5A6B;
  font-weight: 600;
  text-underline-offset: 4px;
}

/* ── The contact form ────────────────────────────────────────────────── */
.pv-form {
  background: #ffffff;
  border-radius: 14px;
  padding: 26px;
  max-width: 640px;
}
.pv-field {
  margin: 0 0 18px;
}
.pv-field label {
  display: block;
  font-weight: 600;
  color: #12333c;
  margin: 0 0 6px;
  font-size: 0.9688rem;
}
.pv-field input,
.pv-field textarea {
  width: 100%;
  font: inherit;
  color: #12333c;
  background: #ffffff;
  border: 1px solid #8fa3a9;
  border-radius: 8px;
  padding: 12px 14px;
}
.pv-field textarea {
  min-height: 150px;
  resize: vertical;
}
.pv-field input:focus-visible,
.pv-field textarea:focus-visible {
  outline: 3px solid #0E5A6B;
  outline-offset: 1px;
}
.pv-submit {
  font: inherit;
  font-weight: 600;
  background: #0E5A6B;
  color: #ffffff;
  border: none;
  border-radius: 10px;
  padding: 14px 26px;
  min-height: 48px;
  cursor: pointer;
}
.pv-submit:hover {
  background: #0a4756;
}
.pv-submit[aria-busy="true"] {
  background: #5b7c85;
  cursor: progress;
}
.pv-status {
  margin: 16px 0 0;
  color: #3b5158;
  font-size: 0.9688rem;
}

/* ── The phone ───────────────────────────────────────────────────────── */
@media (max-width: 900px) {
  .pv-band {
    padding: 40px 0 88px;
  }
  .pv-band-inner {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .pv-band-figure {
    display: none;
  }
  .pv-tool-zone {
    margin-top: -56px;
    padding: 0;
  }
  .pv-tool-card {
    padding: 18px;
    border-radius: 14px;
  }
  .pv-band-inner,
  .pv-under-tool,
  .pv-section {
    padding-left: 16px;
    padding-right: 16px;
  }
  .pv-section {
    padding-top: 40px;
  }
  .pv-section-split,
  .pv-faq-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
  }
  .pv-form {
    padding: 18px;
  }
  .pv-item,
  .pv-step,
  .pv-faq-row {
    margin-left: 0;
    margin-right: 0;
    padding-left: 16px;
    padding-right: 16px;
  }
  .pv-figure img {
    height: 220px;
  }
}

/* On a phone a table reads as a stack of rows: each cell carries the
   column it belongs to, so no header is squeezed into an 80px column. */
@media (max-width: 640px) {
  .pv-table-wrap {
    padding: 4px 16px 14px;
  }
  .pv-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .pv-table,
  .pv-table tbody,
  .pv-table tr,
  .pv-table td,
  .pv-table th {
    display: block;
    width: auto;
  }
  .pv-table tr {
    padding: 14px 0 6px;
    border-bottom: 1px solid #dde5e7;
  }
  .pv-table tr:last-child {
    border-bottom: none;
  }
  .pv-table th,
  .pv-table td {
    border-bottom: none;
    padding: 2px 0;
  }
  .pv-table td::before {
    content: attr(data-label);
    display: block;
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: #5b7078;
    margin-bottom: 2px;
  }
}

/* The rail's own actions line up: one width, one place to look. */
.rail .btn {
  width: 100%;
}
.play-controls .btn {
  width: 100%;
}

/* ── One measure, everywhere on the page ───────────────────────────── */
.pv-prose,
.pv-h2,
.pv-h3,
.pv-lead,
.pv-item-body,
.pv-step .pv-item-body,
.pv-faq-answer,
.pv-under-tool p,
.pv-lede {
  max-width: 72ch;
}
.pv-section-split,
.pv-faq-layout {
  grid-template-columns: minmax(0, 72ch) minmax(240px, 1fr);
}
.pv-items,
.pv-steps {
  max-width: 72ch;
  margin-left: auto;
  margin-right: auto;
}
.pv-item,
.pv-step {
  display: block;
}
.pv-prose p,
.pv-prose li {
  text-wrap: pretty;
}

/* The closing action sits on the page's own left edge, like every block. */
.pv-back-zone .pv-section-inner {
  max-width: none;
  padding-left: 0;
  padding-right: 0;
}

/* On a phone only one action may be the solid one, and the label of a row
   sits above the words it belongs to, so neither wraps into a sliver. */
@media (max-width: 640px) {
  .play-controls .btn-primary {
    background: #ffffff;
    color: #0E5A6B;
    border: 1px solid #0E5A6B;
  }
  .pv-table [data-label]::before {
    content: attr(data-label);
    display: block;
    font-weight: 600;
    margin-bottom: 4px;
  }
}
/* On a phone the wordmark would push the header row past the screen, so the
   square mark stands alone (the site name is still in the footer). */
@media (max-width: 640px) {
  .site-brand-name {
    display: none;
  }
}
`;
