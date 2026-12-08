import ReviewTool from "./ReviewTool";
import {
  Band,
  FaqList,
  PageFrame,
  SectionList,
  contentOf,
  splitSentences,
  type PvContent,
} from "./PageShell";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/**
 * The home page: the tool first, the page's own copy around it.
 *
 * The opening paragraph is split around the tool card — the first sentence
 * sits in the band with the name, the rest sits directly under the tool so
 * the file control is never pushed down by an explanation.
 */
export default function HomePage({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent & { tool?: { focus?: "review" | "listen" | "export" } };
  const t = uiStringsFor(config?.language ?? "en");
  const sentences = splitSentences(copy.heroText ?? "");
  const first = sentences[0] ?? "";
  const rest = sentences.slice(1).join(" ");

  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "PDF to Audio"} lede={first} ctas={copy.ctas} />

      <div className="pv-tool-zone">
        <div className="pv-tool-card">
          <ReviewTool t={t} focus={copy.tool?.focus ?? "review"} id="review-tool" />
        </div>
        {rest ? (
          <div className="pv-under-tool">
            <p>{rest}</p>
          </div>
        ) : null}
      </div>

      <SectionList sections={copy.sections ?? []} />
      {copy.faq ? <FaqList faq={copy.faq} /> : null}

      <div className="pv-section pv-back-zone">
        <div className="pv-section-inner">
          <a className="pv-back" href="#review-tool">
            {t.toolPrimaryReady}
          </a>
        </div>
      </div>
    </PageFrame>
  );
}
