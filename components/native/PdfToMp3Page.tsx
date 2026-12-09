import ReviewTool from "./ReviewTool";
import {
  Band,
  PageFrame,
  SectionList,
  contentOf,
  splitSentences,
  type PvContent,
  FaqSection,
  splitFaqSection,
} from "./PageShell";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/**
 * PDF to MP3: the same tool, weighted towards the file the visitor leaves
 * with. The export controls sit in the tool's own rail, next to the listener
 * that plays the same paragraphs.
 */
export default function PdfToMp3Page({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent & { tool?: { focus?: "review" | "listen" | "export" } };
  const { sections: pageSections, faqSection } = splitFaqSection(copy.sections ?? []);
  const t = uiStringsFor(config?.language ?? "en");
  const sentences = splitSentences(copy.heroText ?? "");
  const first = sentences[0] ?? "";
  const rest = sentences.slice(1).join(" ");

  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "PDF to MP3"} lede={first} ctas={copy.ctas} />

      <div className="pv-tool-zone">
        <div className="pv-tool-card">
          <ReviewTool t={t} focus={copy.tool?.focus ?? "export"} id="export-tool" />
        </div>
        {rest ? (
          <div className="pv-under-tool">
            <p>{rest}</p>
          </div>
        ) : null}
      </div>

      <SectionList sections={pageSections} />
      <FaqSection section={faqSection} faq={copy.faq ?? []} />

      <div className="pv-section pv-back-zone">
        <div className="pv-section-inner">
          <a className="pv-back" href="#export-tool">
            Export this PDF as audio
          </a>{" · "}
          <a className="pv-back" href="/how-it-works/">
            How the conversion works
          </a>
        </div>
      </div>
    </PageFrame>
  );
}
