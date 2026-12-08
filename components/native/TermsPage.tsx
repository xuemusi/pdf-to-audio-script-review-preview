import { Band, PageFrame, SectionList, contentOf, splitSentences, type PvContent } from "./PageShell";
import type { NativeRouteProps } from "./registry";

/** Terms of use: the whole approved terms, in the order the copy sets it. */
export default function TermsPage({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent;
  const sentences = splitSentences(copy.heroText ?? "");
  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "Terms of use"} lede={sentences[0] ?? ""} />
      <SectionList sections={copy.sections ?? []} />
    </PageFrame>
  );
}
