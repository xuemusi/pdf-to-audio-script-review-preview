// Importing globals.css is what pulls the Tailwind theme into Next's CSS
// pipeline (compiled, hashed, and linked into the document head). PageRenderer
// owns <html>/<head>, but Next 16 hoists imported stylesheets into the
// rendered head via React's stylesheet precedence, so the link lands beside
// the site's recipe sheet.
import "./globals.css";
import "./site.css";
import "./chrome.css";

export const metadata = {
  title: "PDF to Audio — Script Review Preview",
  description: "Read a PDF aloud in your own browser, mark the script up for review and export the audio. Free, no account, nothing uploaded.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
