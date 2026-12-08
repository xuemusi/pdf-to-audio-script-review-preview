"use client";

// The site's one tool: read a document in the visitor's own browser, mark it
// up for review, listen to it paragraph by paragraph, and save the audio.
//
// Nothing here uploads anything. The PDF is parsed by pdf.js in this tab, the
// voice is the site's own preview synth running in this tab, and the file the
// visitor downloads is written from the samples this tab produced.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReviewError,
  countWords,
  outlineOf,
  paragraphsFromText,
  readDocument,
  type ReviewParagraph,
} from "@/lib/pdf-review";
import { PREVIEW_VOICES, encodeAudio, estimateDuration, previewVoiceById, synthesize } from "@/lib/voice-synth";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

type Props = {
  t: UiStrings;
  /** Which of the three jobs the page is about; the same tool, one emphasis. */
  focus?: "review" | "listen" | "export";
  id?: string;
};

type Phase = "input" | "working" | "result";

/** The speaking speeds the visitor can pick from. */
const SPEEDS = ["0.75", "1", "1.25", "1.5"];

type ExportState =
  | { kind: "idle" }
  | { kind: "working"; done: number; total: number }
  | { kind: "ready"; url: string; extension: string; type: string; bytes: number }
  | { kind: "error"; message: string };

export default function ReviewTool({ t, focus = "review", id }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("input");
  const [stage, setStage] = useState("");
  const [pagesRead, setPagesRead] = useState(0);
  const [pagesTotal, setPagesTotal] = useState(0);
  const [paragraphs, setParagraphs] = useState<ReviewParagraph[]>([]);
  const [pages, setPages] = useState(0);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [voiceId, setVoiceId] = useState("device-default");
  const [speed, setSpeed] = useState("1");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [exportState, setExportState] = useState<ExportState>({ kind: "idle" });
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [notice, setNotice] = useState("");

  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const startedAtRef = useRef(0);
  const elapsedRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const voice = useMemo(
    () => previewVoiceById(voiceId === "device-default" ? PREVIEW_VOICES[0].id : voiceId),
    [voiceId],
  );
  const speedFactor = Number(speed) > 0 ? Number(speed) : 1;
  const kept = useMemo(() => paragraphs.filter((p) => p.kept), [paragraphs]);
  const totalSeconds = useMemo(
    () => kept.reduce((sum, p) => sum + estimateDuration(p.text, voice), 0) / 1000 / speedFactor,
    [kept, voice, speedFactor],
  );
  const words = useMemo(() => countWords(paragraphs), [paragraphs]);
  const outline = useMemo(() => (file ? outlineOf(file, pages) : null), [file, pages]);

  const ready = Boolean(file) || text.trim().length > 0;

  const setErrorFrom = useCallback(
    (cause: unknown) => {
      if (cause instanceof ReviewError) {
        if (cause.code === "scanned") setError(t.errorScanned.replace("{page}", "1"));
        else if (cause.code === "encrypted") setError(t.errorEncrypted);
        else if (cause.code === "notPdf") setError(t.errorNotPdf);
        else if (cause.code === "empty") setError(t.errorEmpty);
        else setError(t.errorGeneric);
        return;
      }
      setError(t.errorGeneric);
    },
    [t],
  );

  const run = useCallback(async () => {
    if (!ready) return;
    setError(null);
    setNotice("");
    setPhase("working");
    setStage(t.stageReading);
    setPagesRead(0);
    setPagesTotal(0);
    try {
      if (file) {
        const result = await readDocument(file, (stageName, done, total) => {
          setStage(stageName);
          setPagesRead(done);
          setPagesTotal(total);
        });
        setParagraphs(result.paragraphs);
        setPages(result.pages);
        setFileName(file.name);
        setStage(t.stageReady);
      } else {
        const fromText = paragraphsFromText(text);
        if (fromText.length === 0) {
          setError(t.errorEmpty);
          setPhase("input");
          return;
        }
        setParagraphs(fromText);
        setPages(0);
        setFileName("");
        setStage(t.stageReady);
      }
      setPhase("result");
    } catch (cause) {
      setPhase("input");
      setErrorFrom(cause);
    }
  }, [file, ready, text, t, setErrorFrom]);

  // ── The reading list ────────────────────────────────────────────────────
  const toggleKeep = (id: string) => {
    setParagraphs((current) =>
      current.map((p) => (p.id === id ? { ...p, kept: !p.kept } : p)),
    );
  };

  const move = (id: string, delta: number) => {
    setParagraphs((current) => {
      const index = current.findIndex((p) => p.id === id);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
    setNotice(formatMessage(t.reviewMoved, { n: indexOfParagraph(paragraphs, id) + 1 }));
  };

  const saveEdit = (id: string) => {
    setParagraphs((current) =>
      current.map((p) => (p.id === id ? { ...p, text: editText.trim() || p.text } : p)),
    );
    setEditing(null);
    setNotice(formatMessage(t.reviewEditSaved, { n: indexOfParagraph(paragraphs, id) + 1 }));
  };

  // ── Listening ───────────────────────────────────────────────────────────
  const stopPlayback = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const source = sourceRef.current;
    sourceRef.current = null;
    if (source) {
      try {
        source.onended = null;
        source.stop();
      } catch {
        /* already stopped */
      }
    }
    setPlaying(false);
    setPaused(false);
    setSpeakingId(null);
    elapsedRef.current = 0;
    setElapsed(0);
  }, []);

  const tick = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    const value = Math.max(0, ctx.currentTime - startedAtRef.current);
    setElapsed(value);
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const playFrom = useCallback(
    async (startIndex: number) => {
      const ctx = ctxRef.current ?? new AudioContext();
      ctxRef.current = ctx;
      if (ctx.state === "suspended") await ctx.resume();
      const queue = kept;
      if (queue.length === 0) return;
      let index = startIndex;
      startedAtRef.current = ctx.currentTime + 0.05 - elapsedRef.current;
      setPlaying(true);
      setPaused(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);

      const readNext = async () => {
        if (index >= queue.length) {
          stopPlayback();
          setNotice(t.listenDone);
          return;
        }
        const paragraph = queue[index];
        setSpeakingId(paragraph.id);
        const samples = synthesize(paragraph.text, voice);
        const buffer = ctx.createBuffer(1, samples.length, 22050);
        buffer.copyToChannel(new Float32Array(samples), 0);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.playbackRate.value = speedFactor;
        sourceRef.current = source;
        source.onended = () => {
          if (sourceRef.current !== source) return;
          sourceRef.current = null;
          index += 1;
          elapsedRef.current = ctx.currentTime - startedAtRef.current;
          void readNext();
        };
        source.start(ctx.currentTime + 0.02);
      };
      await readNext();
    },
    [kept, speedFactor, stopPlayback, t, tick, voice],
  );

  const togglePause = useCallback(async () => {
    const ctx = ctxRef.current;
    if (!ctx) return;
    if (paused) {
      await ctx.resume();
      startedAtRef.current = ctx.currentTime - elapsedRef.current;
      setPaused(false);
    } else {
      await ctx.suspend();
      setPaused(true);
    }
  }, [paused]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || !playing) return;
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName)) return;
      event.preventDefault();
      void togglePause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, togglePause]);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  // ── The audio file ──────────────────────────────────────────────────────
  const prepareExport = useCallback(async () => {
    if (kept.length === 0) return null;
    setExportState({ kind: "working", done: 0, total: kept.length });
    const chunks: Float32Array[] = [];
    for (let index = 0; index < kept.length; index += 1) {
      chunks.push(synthesize(kept[index].text, voice));
      setExportState({ kind: "working", done: index + 1, total: kept.length });
      if (index % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    let length = 0;
    for (const chunk of chunks) length += chunk.length;
    const joined = new Float32Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.length;
    }
    const encoded = await encodeAudio(resampleAudio(joined, speedFactor));
    const url = URL.createObjectURL(encoded.blob);
    setExportState({
      kind: "ready",
      url,
      extension: encoded.extension,
      type: encoded.type,
      bytes: encoded.blob.size,
    });
    return { url, extension: encoded.extension };
  }, [kept, speedFactor, voice]);

  const download = useCallback(async () => {
    if (exportState.kind === "ready") return;
    const prepared = await prepareExport();
    if (!prepared) return;
    const anchor = document.createElement("a");
    anchor.href = prepared.url;
    anchor.download = `${(fileName || "script").replace(/\.[^.]+$/, "")}.${prepared.extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }, [exportState.kind, fileName, prepareExport]);

  const flagLabel = (flag: string) =>
    flag === "runningHead"
      ? t.reviewHeaderFlag
      : flag === "footnote"
        ? t.reviewFootnoteFlag
        : t.reviewPageNumberFlag;

  // The input panel — and the start button inside it — stays on screen until
  // the run starts. A "ready" state that hides the panel would take the
  // start button away from the visitor the moment they pasted their text.
  const state = error
    ? "error"
    : phase === "working"
      ? "working"
      : phase === "result"
        ? "result"
        : "input";

  return (
    <>
    <section
      className="card tool-card capability"
      id={id}
      data-capability="pdf-script-review"
      data-operation="tool-spec"
      data-tool-id="pdf-script-review"
      data-state={state}
    >
      <div className="inputstate">
        <div
          className={`dropzone${dragging ? " is-dragging" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const dropped = event.dataTransfer.files?.[0];
            if (dropped) {
              setFile(dropped);
              setError(null);
            }
          }}
        >
          <p className="dz-title">{t.toolDropLabel}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileInputRef.current?.click()}
          >
            {file ? t.toolChangeButton : t.toolChooseButton}
          </button>
          <input
            ref={fileInputRef}
            id="file"
            data-tool-input="document"
            type="file"
            accept="application/pdf,.pdf"
            className="file-input"
            style={{
              position: "absolute",
              width: 1,
              height: 1,
              padding: 0,
              margin: -1,
              overflow: "hidden",
              clip: "rect(0 0 0 0)",
              whiteSpace: "nowrap",
              border: 0,
            }}
            aria-label={t.toolChooseButton}
            onChange={(event) => {
              const chosen = event.target.files?.[0] ?? null;
              setFile(chosen);
              setError(null);
            }}
          />
          {file ? (
            <p className="dz-hint">
              {t.toolFileName}: {file.name}
            </p>
          ) : null}
        </div>

        <div className="paste">
          <label className="label" htmlFor="paste">
            {t.toolTextLabel}
          </label>
          <textarea
            id="paste"
            data-tool-input="text"
            data-text-input="text"
            className="input"
            value={text}
            placeholder={t.toolTextPlaceholder}
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
          />
          {text ? (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setText("");
              }}
            >
              {t.toolTextClear}
            </button>
          ) : null}
        </div>

        <div className="tool-actions">
          <button
            type="button"
            className="btn btn-primary"
            data-jtbd-action="review"
            data-tool-primary="review"
            onClick={() => {
              if (!ready) {
                setError(t.toolPrimaryMissing);
                return;
              }
              void run();
            }}
          >
            {t.toolPrimaryReady}
          </button>
        </div>
        {error ? (
          <p className="tool-error" data-tool-output="error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      {phase === "working" ? (
        <div className="work">
          <p className="stage">{stage}</p>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={pagesTotal || 1}
            aria-valuenow={pagesRead}
          >
            <span style={{ width: `${pagesTotal ? (pagesRead / pagesTotal) * 100 : 8}%` }} />
          </div>
          <ul className="chips">
            <li className={pagesRead > 0 ? "done" : ""}>{t.stageReading}</li>
            <li className={pagesRead >= pagesTotal && pagesTotal > 0 ? "done" : ""}>{t.stageParagraphs}</li>
          </ul>
        </div>
      ) : null}

      <div className={`review${phase === "result" ? "" : " review-idle"}`}>
        {phase === "result" ? (
          <div className="review-main" data-tool-output="paragraphs">
            <div className="review-head">
              <h2 className="review-heading">{t.reviewHeading}</h2>
              <p className="time">
                {formatMessage(t.reviewKept, { kept: kept.length, total: paragraphs.length })}
                {pages > 0 ? ` · ${formatMessage(t.reviewPageLabel, { page: pages })}` : ""}
                {words > 0 ? ` · ${words} words` : ""}
              </p>
              {outline ? <p className="time">{outline.fileName}</p> : null}
            </div>
            {paragraphs.length === 0 ? <p className="note">{t.reviewEmpty}</p> : null}
            <ol className="paras">
              {paragraphs.map((paragraph, index) => (
                <li
                  key={paragraph.id}
                  className={`row${speakingId === paragraph.id ? " row-speaking" : ""}`}
                  data-paragraph-id={paragraph.id}
                  data-speaking={speakingId === paragraph.id ? "true" : undefined}
                >
                  <span className="page-label">
                    {paragraph.page ? formatMessage(t.reviewPageLabel, { page: paragraph.page }) : "—"}
                  </span>
                  <div>
                    {paragraph.flags.length ? (
                      <span className="flag">
                        {paragraph.flags.map((flag) => flagLabel(flag)).join(" · ")}
                      </span>
                    ) : null}
                    {editing === paragraph.id ? (
                      <div className="edit-box">
                        <label className="label" htmlFor={`edit-${paragraph.id}`}>
                          {formatMessage(t.reviewEditLabel, { n: index + 1 })}
                        </label>
                        <textarea
                          id={`edit-${paragraph.id}`}
                          className="input"
                          value={editText}
                          onChange={(event) => setEditText(event.target.value)}
                        />
                        <div className="row-actions">
                          <button type="button" className="btn btn-secondary btn-small" onClick={() => saveEdit(paragraph.id)}>
                            {t.reviewEditSave}
                          </button>
                          <button type="button" className="quiet" onClick={() => setEditing(null)}>
                            {t.reviewEditCancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="para-text">{paragraph.text}</p>
                    )}
                    <div className="row-actions">
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => toggleKeep(paragraph.id)}
                      >
                        {paragraph.kept ? t.reviewDrop : t.reviewKeep}
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => {
                          setEditing(paragraph.id);
                          setEditText(paragraph.text);
                        }}
                      >
                        {t.reviewEdit}
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => move(paragraph.id, -1)}
                        disabled={index === 0}
                      >
                        {t.reviewMoveUp}
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => move(paragraph.id, 1)}
                        disabled={index === paragraphs.length - 1}
                      >
                        {t.reviewMoveDown}
                      </button>
                      {speakingId === paragraph.id ? (
                        <span className="equalizer playing" aria-hidden="true">
                          <i />
                          <i />
                          <i />
                        </span>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <p className="note">{t.reviewDroppedNote}</p>
            {notice ? <p className="note" role="status">{notice}</p> : null}
          </div>
        ) : null}

          <aside
            className="rail"
            data-capability="play-and-export-audio"
            data-tool-id="play-and-export-audio"
            data-operation="tool-spec"
          >
            <h2 className="rail-heading">{t.listenHeading}</h2>
            <label className="label" htmlFor="voice">
              {t.listenVoiceLabel}
            </label>
            <div className="select-wrap">
              <select
                id="voice"
                className="input"
                data-tool-input="voice"
                value={voiceId}
                onChange={(event) => setVoiceId(event.target.value)}
              >
                <option value="device-default">{t.voiceDeviceDefault}</option>
                {PREVIEW_VOICES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <label className="label" htmlFor="speed">
              Speed
            </label>
            <div className="select-wrap">
              <select
                id="speed"
                className="input"
                data-tool-input="speed"
                value={speed}
                onChange={(event) => setSpeed(event.target.value)}
              >
                {SPEEDS.map((item) => (
                  <option key={item} value={item}>
                    {item}&times;
                  </option>
                ))}
              </select>
            </div>
            <p className="note" data-voice-note>
              {t.voiceNote}
            </p>

            <div className="play-controls">
              {!playing ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-play
                  onClick={() => void playFrom(0)}
                  disabled={kept.length === 0}
                >
                  {t.playButton}
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" data-play onClick={() => void togglePause()}>
                  {paused ? t.resumeButton : t.pauseButton}
                </button>
              )}
              {playing ? (
                <button type="button" className="btn btn-secondary" data-stop onClick={stopPlayback}>
                  {t.stopButton}
                </button>
              ) : null}
            </div>
            <p className="space-hint">{t.spaceHint}</p>

            <div
              className="progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalSeconds) || 1}
              aria-valuenow={Math.round(elapsed)}
              aria-label={t.listenHeading}
            >
              <span style={{ width: `${totalSeconds ? Math.min(100, (elapsed / totalSeconds) * 100) : 0}%` }} />
            </div>
            <p className="time">
              {formatMessage(t.timeOf, {
                elapsed: formatClock(elapsed),
                total: formatClock(totalSeconds),
              })}
            </p>
            <p className="note">
              {speakingId ? t.nowPlaying : t.listenIdle}
            </p>

            <h2 className="rail-heading">{t.exportHeading}</h2>
            {exportState.kind === "working" ? (
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={exportState.total}
                aria-valuenow={exportState.done}
                aria-label={t.exportHeading}
              >
                <span style={{ width: `${(exportState.done / exportState.total) * 100}%` }} />
              </div>
            ) : null}
            <button
              type="button"
              className="btn btn-secondary"
              data-download
              onClick={() => void download()}
              disabled={kept.length === 0}
            >
              {exportState.kind === "working" ? t.exportPreparing : t.exportButton}
            </button>
            {exportState.kind === "ready" ? (
              <p className="note" role="status">
                {t.exportReady} ({exportState.extension.toUpperCase()}, {Math.round(exportState.bytes / 1024)} KB)
              </p>
            ) : null}
            <p className="note">{t.exportFormatNote}</p>
          </aside>
      </div>

    </section>

      <div
        className="examples"
        style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: "6px 16px", alignItems: "baseline" }}
      >
        <p className="examples-note" style={{ margin: 0, fontSize: "0.875rem" }}>
          {t.toolExampleNote}
        </p>
        <button
          type="button"
          className="quiet"
          data-shipsite-example="document"
          onClick={async () => {
            const response = await fetch("/examples/sample-document.pdf");
            const blob = await response.blob();
            setFile(new File([blob], "sample-document.pdf", { type: "application/pdf" }));
            setError(null);
          }}
        >
          {t.toolExampleDocument}
        </button>
        <button
          type="button"
          className="quiet"
          data-shipsite-example="text"
          onClick={async () => {
            const response = await fetch("/examples/sample-text.txt");
            const body = await response.text();
            setText(body);
            setError(null);
          }}
        >
          {t.toolExampleText}
        </button>
        <p
          className="examples-credit"
          data-shipsite-example-credit
          style={{ margin: 0, width: "100%", fontSize: "0.8125rem" }}
        >
          {t.toolExampleCredit}{" "}
          <a href="/examples/sample-document.pdf" download>
            sample-document.pdf
          </a>
          {" · "}
          <a href="/examples/sample-text.txt" download>
            sample-text.txt
          </a>
        </p>
      </div>
    </>
  );
}

function indexOfParagraph(paragraphs: ReviewParagraph[], id: string): number {
  return paragraphs.findIndex((p) => p.id === id);
}

/** Speak faster or slower by resampling the samples this tab produced. */
function resampleAudio(samples: Float32Array, factor: number): Float32Array {
  if (factor === 1) return samples;
  const length = Math.max(1, Math.round(samples.length / factor));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const position = i * factor;
    const index = Math.floor(position);
    const fraction = position - index;
    const current = samples[index] ?? 0;
    const next = samples[index + 1] ?? current;
    out[i] = current + (next - current) * fraction;
  }
  return out;
}

function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}
