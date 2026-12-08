// The site's own header and footer.
//
// Every page renders these two components; the platform writes no chrome of
// its own. The look lives in the site's stylesheet (app/globals.css and the
// recipe sheet), so the words and the links are what this file owns.
//
// The header keeps one row on a desktop: the brand at the left, the links
// grouped close together, the account and plan actions at the right end.
// Below 720px the links fold into one drawer.
//
// The header is a client component so it can read the current path itself
// (usePathname) and mark the current page with aria-current. A page may pass
// currentPath explicitly, but it never has to.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

function normalisePath(value: string): string {
  const trimmed = (value || "/").trim();
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const withoutTrailing = withLeading.replace(/\/+$/, "");
  return withoutTrailing || "/";
}

function isCurrent(href: string, path: string): boolean {
  return normalisePath(href) === normalisePath(path);
}

export type SiteHeaderProps = {
  config: SiteConfig;
  /** The page the visitor is on; optional, the header reads it itself. */
  currentPath?: string;
  /** Older name for currentPath, kept so any page can pass either. */
  path?: string;
  t?: UiStrings;
};

export function SiteHeader({ config, currentPath, path, t }: SiteHeaderProps) {
  const strings = t ?? uiStringsFor(config.language || "en");
  const pathname = usePathname();
  const active = currentPath ?? path ?? pathname ?? "/";
  const nav: { label: string; href: string }[] = config.nav ?? [];
  const groups = config.navGroups ?? [];
  const more: { label: string; href: string }[] = config.navMore ?? [];
  const allLinks: { label: string; href: string }[] = [
    ...nav,
    ...groups.flatMap((group) => group.items ?? []),
    ...more,
  ];
  return (
    <header className="site-header" data-chrome="site">
      <div className="site-header-row ss-container">
        <Link href="/" className="site-brand" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img src={config.brandLogo} alt="" width={34} height={34} className="site-brand-mark" />
          ) : null}
          <span className="site-brand-text">
            <span className="site-brand-name">{config.brandName}</span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Main">
          <ul className="site-nav-list">
            {nav.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="site-nav-link"
                  aria-current={isCurrent(link.href, active) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {groups.map((group) => (
              <li key={group.label} className="site-nav-group">
                <details className="site-nav-details">
                  <summary className="site-nav-link site-nav-summary">{group.label}</summary>
                  <div className="site-nav-drop">
                    {group.items?.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="site-nav-drop-link"
                        aria-current={isCurrent(link.href, active) ? "page" : undefined}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </nav>

        {allLinks.length ? (
          <details className="site-menu">
            <summary className="site-menu-button" aria-label={strings.headerMenu}>
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3 6h14M3 10h14M3 14h14" />
              </svg>
            </summary>
            <nav className="site-menu-drawer" aria-label={strings.headerMenu}>
              {allLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="site-menu-link"
                  aria-current={isCurrent(link.href, active) ? "page" : undefined}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </details>
        ) : null}
      </div>
    </header>
  );
}

export function SiteFooter({ config, t }: { config: SiteConfig; t?: UiStrings }) {
  const strings = t ?? uiStringsFor(config.language || "en");
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer" data-chrome="site">
      <div className="ss-container">
        <div className="site-footer-columns">
          {groups.map((group) => (
            <div key={group.title} className="site-footer-column">
              <h2 className="site-footer-title">{group.title}</h2>
              <ul className="site-footer-list">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="site-footer-link">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="site-footer-note">{config.footerNote}</p>
        <p className="site-footer-small">
          <a href="#top" className="site-footer-top">
            Back to the top
          </a>
        </p>
        <span className="sr-only">{strings.footerLegalNote}</span>
      </div>
    </footer>
  );
}
