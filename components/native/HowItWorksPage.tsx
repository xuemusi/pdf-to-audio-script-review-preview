import {
  Band,
  PageFrame,
  SectionList,
  contentOf,
  type PvContent,
  FaqSection,
  splitFaqSection,
} from "./PageShell";
import type { NativeRouteProps } from "./registry";

/**
 * How PDF to Audio Conversion Works: the site's guide page. The tool lives on
 * its own pages; this one explains the local extraction-to-speech pipeline in
 * the site's own section family and hands the reader back to the tool pages.
 * Every word comes from content/how-it-works.json as approved.
 */
export default function HowItWorksPage({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent;
  const { sections, faqSection } = splitFaqSection(copy.sections ?? []);

  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "How it works"} lede={copy.heroText ?? ""} ctas={copy.ctas} />

      <SectionList sections={sections} />
      <FaqSection section={faqSection} faq={copy.faq ?? []} />

      <div className="pv-section pv-back-zone">
        <div className="pv-section-inner">
          <a className="pv-back" href="/read-pdf-aloud/">
            Read a PDF aloud
          </a>{" · "}
          <a className="pv-back" href="/pdf-to-mp3/">
            Export it as MP3
          </a>
        </div>
      </div>
    </PageFrame>
  );
}
