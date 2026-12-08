// Shared page furniture for every route on this site.
//
// The words on a page come from content/*.json (passed in as the `content`
// prop); this file only decides where a piece of copy sits and how it is set.

import type { ReactNode } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";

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
  let match: RegExpExecArray | null;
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
                    <td key={`cell-${cellIndex}`}>{cell}</td>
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

export function SectionList({ sections }: { sections: PvSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.id} className="pv-section" id={section.id} aria-labelledby={`${section.id}-title`}>
          <div className="pv-section-inner">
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
                    <span className="pv-step-number">{index + 1}</span>
                    <div>
                      <h3 className="pv-h3">{step.title}</h3>
                      <p className="pv-item-body">
                        <RichText text={step.body} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            {section.table ? <TableView table={section.table} /> : null}
          </div>
        </section>
      ))}
    </>
  );
}

export function FaqList({ faq }: { faq: PvFaq[] }) {
  if (!faq.length) return null;
  return (
    <dl className="pv-faq">
      {faq.map((entry) => (
        <div key={entry.question} className="pv-faq-row">
          <dt className="pv-h3">{entry.question}</dt>
          <dd className="pv-faq-answer">
            <RichText text={entry.answer ?? entry.body ?? ""} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The petrol band that carries the page's name and its one opening sentence. */
export function Band({
  h1,
  lede,
  ctas,
}: {
  h1: string;
  lede: string;
  ctas?: PvCta[];
}) {
  return (
    <div className="pv-band">
      <div className="pv-band-inner">
        <h1 className="pv-h1">{h1}</h1>
        {lede ? (
          <p className="pv-lede">
            <RichText text={lede} />
          </p>
        ) : null}
        {ctas && ctas.length ? (
          <p className="pv-band-links">
            {ctas.map((cta) => (
              <a key={cta.href + cta.label} href={cta.href} className={cta.primary ? "pv-band-primary" : undefined}>
                {cta.label}
              </a>
            ))}
          </p>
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
