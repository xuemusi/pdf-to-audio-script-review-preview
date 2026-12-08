import { Band, PageFrame, SectionList, contentOf, type PvContent } from "./PageShell";
import ContactForm from "./ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/**
 * The contact page: the form is the first thing a visitor needs, so it sits
 * directly under the band, above the copy about what to write.
 *
 * Every word the form shows comes from lib/ui-strings.ts, so the page itself
 * holds no prose of its own.
 */
export default function ContactPage({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent;
  const language = (config as { language?: string }).language ?? "en";
  const t = uiStringsFor(language);

  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "Contact"} lede={copy.heroText ?? ""} ctas={copy.ctas} />

      <div className="pv-tool-zone">
        <div className="pv-tool-card">
          <ContactForm t={t} />
        </div>
      </div>

      <SectionList sections={copy.sections ?? []} />
    </PageFrame>
  );
}
