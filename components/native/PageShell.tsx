// Shared page furniture for every route on this site.
//
// The words on a page come from content/*.json (passed in as the `content`
// prop); this file only decides where a piece of copy sits and how it is set.

import type { ReactNode } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { figureForSection } from "./section-media";

export type PvCta = { label: string; href: string; primary?: boolean };
export type PvItem = { title: string; body: string };
export type PvTable = {
  columns?: (string | { label?: string })[];
  rows?: unknown[];
  caption?: string;
};
export type PvSection = {
  id: string;
  title: string;
  body?: string;
  items?: PvItem[];
  steps?: PvItem[];
  table?: PvTable;
};
export type PvFaq = { question: string; answer?: string; body?: string };
export type PvContent = {
  title?: string;
  description?: string;
  h1?: string;
  heroText?: string;
  eyebrow?: string;
  ctas?: PvCta[];
  sections?: PvSection[];
  faq?: PvFaq[];
};

export type PvFigure = { src: string; alt: string; caption?: string };

/** The copy the platform hands the page, seen as this site's own shape. */
export function contentOf(content: unknown): PvContent {
  return (content ?? {}) as PvContent;
}

/** Splits a paragraph into sentences so a page can put the first one up top. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Renders the one inline link style the approved copy uses. */
export function RichText({ text }: { text: string }) {
  const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: ReactNode[] = [];
  let cursor = 0;
  let match: ReturnType<typeof pattern.exec> | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) parts.push(text.slice(cursor, match.index));
    parts.push(
      <a key={`link-${key}`} href={match[2]}>
        {match[1]}
      </a>,
    );
    key += 1;
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

export function TableView({ table }: { table: PvTable }) {
  const columns = (table.columns ?? []).map((column) =>
    typeof column === "string" ? column : (column?.label ?? ""),
  );
  const rows = table.rows ?? [];
  if (!columns.length && !rows.length) return null;
  return (
    <div className="pv-table-wrap">
      <table className="pv-table">
        {columns.length ? (
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {rows.map((row, rowIndex) => {
            const cells = Array.isArray(row)
              ? row.map((cell) => String(cell ?? ""))
              : row && typeof row === "object"
                ? Object.values(row as Record<string, unknown>).map((cell) => String(cell ?? ""))
                : [String(row ?? "")];
            return (
              <tr key={`row-${rowIndex}`}>
                {cells.map((cell, cellIndex) =>
                  columns.length && cellIndex === 0 ? (
                    <th key={`cell-${cellIndex}`} scope="row">
                      {cell}
                    </th>
                  ) : (
                    <td key={`cell-${cellIndex}`} data-label={columns[cellIndex] ?? ""}>
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {table.caption ? <p className="pv-table-caption">{table.caption}</p> : null}
    </div>
  );
}

/**
 * The picture a section carries: the plan's own image for that section, with
 * its caption, set beside the section's words so the reader has something to
 * look at while the words are read.
 */
export function SectionFigureView({ sectionId }: { sectionId: string }) {
  const figure = figureForSection(sectionId);
  if (!figure) return null;
  return (
    <figure className="pv-figure">
      <img src={figure.src} alt={figure.alt} loading="lazy" />
      {figure.caption ? <figcaption>{figure.caption}</figcaption> : null}
    </figure>
  );
}

export function SectionList({ sections }: { sections: PvSection[] }) {
  return (
    <>
      {sections.map((section) => {
        const hasFigure = Boolean(figureForSection(section.id));
        const wide = hasFigure || Boolean(section.table);
        return (
          <section
            key={section.id}
            className={`pv-section${wide ? " pv-section--wide" : ""}`}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
          >
            <div className="pv-section-inner">
              <div className={hasFigure ? "pv-section-split" : undefined}>
                <div className="pv-prose">
                  <h2 className="pv-h2" id={`${section.id}-title`}>
                    {section.title}
                  </h2>
                  {section.body ? (
                    <p className="pv-lead">
                      <RichText text={section.body} />
                    </p>
                  ) : null}
                  {section.items && section.items.length ? (
                    <ul className="pv-items">
                      {section.items.map((item) => (
                        <li key={item.title} className="pv-item">
                          <h3 className="pv-h3">{item.title}</h3>
                          <p className="pv-item-body">
                            <RichText text={item.body} />
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {section.steps && section.steps.length ? (
                    <ol className="pv-steps">
                      {section.steps.map((step, index) => (
                        <li key={step.title} className="pv-step">
                          <h3 className="pv-h3">
                            <span className="pv-step-number">{index + 1}</span>
                            {step.title}
                          </h3>
                          <p className="pv-item-body">
                            <RichText text={step.body} />
                          </p>
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </div>
                {hasFigure ? (
                  <div className="pv-section-aside">
                    <SectionFigureView sectionId={section.id} />
                  </div>
                ) : null}
              </div>
              {section.table ? <TableView table={section.table} /> : null}
            </div>
          </section>
        );
      })}
    </>
  );
}

export function FaqList({ faq }: { faq: PvFaq[] }) {
  if (!faq.length) return null;
  return (
    <dl className="pv-faq">
      {faq.map((entry) => (
        <div key={entry.question} className="pv-faq-row">
          <dt className="pv-faq-question">{entry.question}</dt>
          <dd className="pv-faq-answer">
            <RichText text={entry.answer ?? entry.body ?? ""} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The questions, as the page's own last section: the heading and its lead
 * with the answers under them, so the questions read as one block. A short
 * aside stands beside them, so the block never sits in an empty half of the
 * page.
 */
export function FaqSection({ section, faq }: { section?: PvSection; faq: PvFaq[] }) {
  if (!section && !faq.length) return null;
  const id = section?.id ?? "faq";
  return (
    <section
      className="pv-section pv-section--wide"
      id={id}
      aria-labelledby={section ? `${id}-title` : undefined}
    >
      <div className="pv-section-inner">
        <div className="pv-faq-layout">
          <div className="pv-prose">
            {section ? (
              <>
                <h2 className="pv-h2" id={`${id}-title`}>
                  {section.title}
                </h2>
                {section.body ? (
                  <p className="pv-lead">
                    <RichText text={section.body} />
                  </p>
                ) : null}
              </>
            ) : null}
            <FaqList faq={faq} />
          </div>
          <aside className="pv-aside">
            <p>
              Still not sure? <a href="/contact/">Ask a question</a> about your own
              file.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}

/**
 * The questions are a section of their own and belong at the end of a page:
 * the sections before them answer what the visitor came for, and the page
 * ends back at the tool.
 */
export function splitFaqSection(sections: PvSection[]): {
  sections: PvSection[];
  faqSection?: PvSection;
} {
  const faqSection = sections.find((section) => section.id === "faq");
  return {
    sections: sections.filter((section) => section.id !== "faq"),
    faqSection,
  };
}

/** The petrol band that carries the page's name and its one opening sentence. */
export function Band({
  h1,
  lede,
  ctas,
  figure,
}: {
  h1: string;
  lede: string;
  ctas?: PvCta[];
  figure?: PvFigure;
}) {
  return (
    <div className="pv-band">
      <div className={`pv-band-inner${figure ? "" : " pv-band-plain"}`}>
        <div className="pv-band-copy">
          <h1 className="pv-h1">{h1}</h1>
          {lede ? (
            <p className="pv-lede">
              <RichText text={lede} />
            </p>
          ) : null}
          {ctas && ctas.length ? (
            <p className="pv-band-links">
              {ctas.map((cta) => (
                <a
                  key={cta.href + cta.label}
                  href={cta.href}
                  className={cta.primary ? "pv-band-primary" : undefined}
                >
                  {cta.label}
                </a>
              ))}
            </p>
          ) : null}
        </div>
        {figure ? (
          <figure className="pv-band-figure">
            <img src={figure.src} alt={figure.alt} />
            {figure.caption ? <figcaption>{figure.caption}</figcaption> : null}
          </figure>
        ) : null}
      </div>
    </div>
  );
}

/** The document shell every page on the site sits in. */
export function PageFrame({
  children,
  config,
  path,
}: {
  children: ReactNode;
  config: SiteConfig;
  path: string;
}) {
  const chrome = { config, path };
  return (
    <>
      <a className="pv-skip" href="#main">
        Skip to the content
      </a>
      <SiteHeader {...chrome} />
      <main className="pv-main" id="main">
        {children}
      </main>
      <SiteFooter {...chrome} />
    </>
  );
}
