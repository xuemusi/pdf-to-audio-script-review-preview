// The site's own pictures, placed where the copy talks about them.
//
// Each entry is the planned image for one section (see lib/site-config.json's
// assetPlan): the section it belongs to, the file it comes from and the words
// that describe it. A section without an entry simply carries no picture.

export type SectionFigure = {
  src: string;
  alt: string;
  caption?: string;
};

const BY_SECTION: Record<string, SectionFigure> = {
  // Home: how the review works, what happens to the file, where to begin.
  supporting: {
    src: "/images/script-desk.png",
    alt: "A stack of printed pages on a desk with a pen laid across them.",
    caption: "The pages you bring, read one at a time.",
  },
  privacy: {
    src: "/images/writing-the-message.png",
    alt: "A hand writing a short note on a sheet of paper.",
    caption: "Your file and your voice stay with you.",
  },
  start: {
    src: "/images/proof-margin.png",
    alt: "A printed page with pencil marks in the margin beside it.",
    caption: "The marked-up proof the review gives you.",
  },
  // Read PDF aloud: what the page does, how to do it, where it helps.
  answer: {
    src: "/images/proof-margin.png",
    alt: "A printed page with pencil marks in the margin beside it.",
    caption: "A page read aloud, with the parts you keep marked.",
  },
  steps: {
    src: "/images/script-desk.png",
    alt: "A stack of printed pages on a desk with a pen laid across them.",
    caption: "The same file, opened and read aloud in six steps.",
  },
  "use-cases": {
    src: "/images/reading-on-the-move.png",
    alt: "A person reading a printed document while travelling.",
    caption: "Read on the move, from the browser you already have.",
  },
  // PDF to MP3: what the page gives you, how to convert, where it stops.
  limits: {
    src: "/images/scanned-page.png",
    alt: "A printed page lying on the glass of a flatbed scanner.",
    caption: "A scan carries no selectable text, so no paragraphs are found.",
  },
};

/** The picture the petrol band carries: the two things this tool works between. */
export const HERO_FIGURE: SectionFigure = {
  src: "/images/proof-margin.png",
  alt: "A printed page with pencil marks in the margin beside it.",
  caption:
    "The printed page and the marked margin beside it — the two things this tool works between.",
};

/** The picture a section carries, if the plan gives it one. */
export function figureForSection(sectionId: string): SectionFigure | undefined {
  return BY_SECTION[sectionId];
}
