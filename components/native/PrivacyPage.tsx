import { Band, PageFrame, SectionList, contentOf, splitSentences, type PvContent } from "./PageShell";
import type { NativeRouteProps } from "./registry";

/** Privacy: the whole approved policy, in the order the copy sets it. */
export default function PrivacyPage({ content, config, route }: NativeRouteProps) {
  const copy = contentOf(content) as PvContent;
  const sentences = splitSentences(copy.heroText ?? "");
  return (
    <PageFrame config={config} path={route.path}>
      <Band h1={copy.h1 ?? "Privacy"} lede={sentences[0] ?? ""} />
      <SectionList sections={copy.sections ?? []} />
    </PageFrame>
  );
}
