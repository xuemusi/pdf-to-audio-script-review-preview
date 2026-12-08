// The site's own stylesheet for the pages, layered on the recipe sheet.
//
// The recipe carries the tool's own surfaces; this file carries the page
// skeleton: the petrol band, the white card that overlaps it, the reading
// column and the tone steps that separate one section from the next.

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

.pv-band {
  background: #0E5A6B;
  color: #ffffff;
  padding: 56px 0 104px;
}
.pv-band-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 24px;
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
  max-width: 62ch;
  margin: 0 0 26px;
  text-wrap: pretty;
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

.pv-tool-zone {
  max-width: 1180px;
  margin: -64px auto 0;
  padding: 0 24px;
  position: relative;
  z-index: 5;
}
.pv-tool-card {
  scroll-margin-top: 96px;
  background: #ffffff;
  border-radius: 16px;
  padding: 28px;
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
  max-width: 66ch;
  color: #33464c;
  font-size: 1rem;
  line-height: 1.65;
  margin: 0 0 14px;
  text-wrap: pretty;
}

.pv-section {
  max-width: 1180px;
  margin: 0 auto;
  padding: 56px 24px 0;
}
.pv-section-inner {
  max-width: 780px;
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
}
.pv-lead {
  font-size: 1.0625rem;
  line-height: 1.6;
  color: #3b5158;
  max-width: 68ch;
  margin: 0 0 24px;
  text-wrap: pretty;
}

.pv-items {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}
.pv-item {
  background: #ffffff;
  border-radius: 12px;
  padding: 20px 22px;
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
  display: grid;
  grid-template-columns: 34px 1fr;
  gap: 14px;
  align-items: start;
  background: #ffffff;
  border-radius: 12px;
  padding: 18px 20px;
}
.pv-step-number {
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

.pv-faq {
  margin: 0;
  display: grid;
  gap: 14px;
}
.pv-faq-row {
  background: #ffffff;
  border-radius: 12px;
  padding: 20px 22px;
}
.pv-faq-answer {
  margin: 0;
  color: #3b5158;
  line-height: 1.6;
  text-wrap: pretty;
}

.pv-back {
  max-width: 1180px;
  margin: 0 auto;
  padding: 56px 24px 72px;
}
.pv-back a {
  color: #0E5A6B;
  font-weight: 600;
  text-underline-offset: 4px;
}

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

@media (max-width: 720px) {
  .pv-band {
    padding: 40px 0 88px;
  }
  .pv-tool-zone {
    margin-top: -56px;
    padding: 0 16px;
  }
  .pv-tool-card {
    padding: 18px;
    border-radius: 14px;
  }
  .pv-band-inner,
  .pv-under-tool,
  .pv-section,
  .pv-back {
    padding-left: 16px;
    padding-right: 16px;
  }
  .pv-section {
    padding-top: 40px;
  }
  .pv-form {
    padding: 18px;
  }
  .pv-items {
    grid-template-columns: 1fr;
  }
}
`;
