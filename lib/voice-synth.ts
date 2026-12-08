// A small speech synthesiser that runs entirely in the visitor's browser.
//
// The reviewed paragraphs become audio the page can play, measure and save,
// without a word leaving the device. The synthesiser is a source-filter model:
// a glottal pulse train or noise through a bank of formant resonators.

export const SAMPLE_RATE = 22050;

export type PreviewVoice = {
  id: string;
  label: string;
  /** Where the voice runs, shown next to it in the voice list. */
  where: string;
  /** Base pitch in hertz. */
  f0: number;
  /** Speaking rate multiplier. */
  rate: number;
  /** Formant shift, a little brighter or a little warmer. */
  shift: number;
};

export const PREVIEW_VOICES: PreviewVoice[] = [
  { id: "preview-steady", label: "Steady", where: "Runs in this tab", f0: 112, rate: 1, shift: 1 },
  { id: "preview-bright", label: "Bright", where: "Runs in this tab", f0: 138, rate: 1.06, shift: 1.09 },
  { id: "preview-warm", label: "Warm", where: "Runs in this tab", f0: 96, rate: 0.93, shift: 0.92 },
];

export function previewVoiceById(id: string): PreviewVoice {
  return PREVIEW_VOICES.find((voice) => voice.id === id) ?? PREVIEW_VOICES[0];
}

// ── Letters to sounds ──────────────────────────────────────────────────────

const DIGRAPHS: Array<[string, string]> = [
  ["tion", "SH AH N"],
  ["sion", "ZH AH N"],
  ["ture", "CH ER"],
  ["sure", "ZH ER"],
  ["cial", "SH AH L"],
  ["augh", "AO"],
  ["ough", "AO"],
  ["eigh", "EY"],
  ["ight", "AY T"],
  ["ould", "UH D"],
  ["sch", "S K"],
  ["tch", "CH"],
  ["dge", "JH"],
  ["igh", "AY"],
  ["kn", "N"],
  ["gn", "N"],
  ["wr", "R"],
  ["sh", "SH"],
  ["ch", "CH"],
  ["th", "TH"],
  ["ph", "F"],
  ["wh", "W"],
  ["ck", "K"],
  ["ng", "NG"],
  ["qu", "K W"],
  ["ai", "EY"],
  ["ay", "EY"],
  ["ea", "IY"],
  ["ee", "IY"],
  ["ie", "IY"],
  ["ei", "EY"],
  ["oa", "OW"],
  ["oe", "OW"],
  ["oo", "UW"],
  ["ou", "AW"],
  ["ow", "AW"],
  ["oi", "OY"],
  ["oy", "OY"],
  ["au", "AO"],
  ["aw", "AO"],
  ["ue", "UW"],
  ["ui", "UW"],
  ["ew", "UW"],
  ["ir", "ER"],
  ["ur", "ER"],
  ["yr", "ER"],
];

const SINGLES: Record<string, string> = {
  a: "AE",
  e: "EH",
  i: "IH",
  o: "AA",
  u: "AH",
  y: "IY",
  b: "B",
  c: "K",
  d: "D",
  f: "F",
  g: "G",
  h: "HH",
  j: "JH",
  k: "K",
  l: "L",
  m: "M",
  n: "N",
  p: "P",
  q: "K",
  r: "R",
  s: "S",
  t: "T",
  v: "V",
  w: "W",
  x: "K S",
  z: "Z",
};

const DIPHTHONGS: Record<string, [string, string]> = {
  AY: ["AA", "IY"],
  AW: ["AA", "UH"],
  EY: ["EH", "IY"],
  OW: ["AO", "UW"],
  OY: ["AO", "IY"],
};

function letterToSounds(word: string): string[] {
  const sounds: string[] = [];
  let index = 0;
  while (index < word.length) {
    let matched = false;
    for (const [pattern, phones] of DIGRAPHS) {
      if (word.startsWith(pattern, index)) {
        for (const phone of phones.split(" ")) sounds.push(phone);
        index += pattern.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const letter = word[index];
    const next = word[index + 1];
    if (letter === "c" && next && "eiy".includes(next)) {
      sounds.push("S");
    } else if (letter === "g" && next && "eiy".includes(next)) {
      sounds.push("JH");
    } else if (letter === "s" && next && "aeiouy".includes(next) && index > 0) {
      sounds.push("Z");
    } else if (letter === "y") {
      sounds.push(index === 0 ? "AY" : "IY");
    } else {
      const single = SINGLES[letter];
      if (single) for (const phone of single.split(" ")) sounds.push(phone);
    }
    index += 1;
  }
  return sounds;
}

export function wordToSounds(word: string): string[] {
  let clean = word.toLowerCase().replace(/[^a-z']/g, "");
  if (!clean) return [];
  if (clean.length > 2 && clean.endsWith("e") && !/[aeiou]e$/.test(clean)) {
    clean = clean.slice(0, -1);
  }
  if (clean.length > 2 && clean.endsWith("le") && !/[aeiou]le$/.test(clean.slice(0, -2))) {
    clean = `${clean.slice(0, -2)} AH L`;
  }
  const sounds = letterToSounds(clean.replace(/'/g, ""));
  if (sounds.length > 1 && sounds[sounds.length - 1] === "IY" && clean.endsWith("y")) {
    sounds[sounds.length - 1] = "AY";
  }
  return sounds;
}

// ── The sound plan ──────────────────────────────────────────────────────────

const VOWELS: Record<string, { f: [number, number, number]; dur: number }> = {
  AA: { f: [730, 1090, 2440], dur: 150 },
  AE: { f: [660, 1720, 2410], dur: 150 },
  AH: { f: [640, 1190, 2390], dur: 105 },
  AO: { f: [570, 840, 2410], dur: 150 },
  EH: { f: [530, 1840, 2480], dur: 125 },
  ER: { f: [490, 1350, 1690], dur: 150 },
  IH: { f: [390, 1990, 2550], dur: 105 },
  IY: { f: [270, 2290, 3010], dur: 145 },
  UH: { f: [440, 1020, 2240], dur: 105 },
  UW: { f: [300, 870, 2240], dur: 145 },
};

const NASALS: Record<string, [number, number, number]> = {
  M: [250, 1100, 2300],
  N: [250, 1700, 2600],
  NG: [250, 2300, 2900],
};

const LIQUIDS: Record<string, [number, number, number]> = {
  L: [360, 1200, 2600],
  R: [490, 1180, 1600],
  W: [300, 610, 2200],
  Y: [280, 2200, 3000],
};

type Segment = {
  kind: "vowel" | "nasal" | "liquid" | "fricative" | "stop" | "silence";
  f: [number, number, number];
  dur: number;
  voiced: boolean;
  noise: number;
  center: number;
  bw: number;
  gain: number;
};

function vowelSegment(phone: string, rate: number): Segment {
  const entry = VOWELS[phone];
  return {
    kind: "vowel",
    f: entry.f,
    dur: entry.dur / rate,
    voiced: true,
    noise: 0,
    center: 0,
    bw: 0,
    gain: 1,
  };
}

function planSegment(phone: string, rate: number): Segment[] {
  if (DIPHTHONGS[phone]) {
    const [first, second] = DIPHTHONGS[phone];
    const one = vowelSegment(first, rate);
    const two = vowelSegment(second, rate);
    two.dur *= 0.75;
    return [one, two];
  }
  if (VOWELS[phone]) return [vowelSegment(phone, rate)];
  if (NASALS[phone]) {
    return [
      {
        kind: "nasal",
        f: NASALS[phone],
        dur: 70 / rate,
        voiced: true,
        noise: 0,
        center: 0,
        bw: 0,
        gain: 0.55,
      },
    ];
  }
  if (LIQUIDS[phone]) {
    return [
      {
        kind: "liquid",
        f: LIQUIDS[phone],
        dur: 65 / rate,
        voiced: true,
        noise: 0,
        center: 0,
        bw: 0,
        gain: 0.85,
      },
    ];
  }
  const fricatives: Record<string, [number, number, number, number]> = {
    // phone: centre frequency, bandwidth, duration, voicing
    F: [4200, 3000, 100, 0],
    TH: [5200, 2600, 95, 0],
    S: [6200, 2000, 110, 0],
    SH: [3000, 1400, 120, 0],
    HH: [1600, 4000, 70, 0],
    V: [3600, 2600, 80, 1],
    DH: [4800, 2600, 75, 1],
    Z: [5600, 2200, 95, 1],
    ZH: [2800, 1500, 100, 1],
  };
  const fric = fricatives[phone];
  if (fric) {
    return [
      {
        kind: "fricative",
        f: [fric[0], fric[0] * 1.4, fric[0] * 2],
        dur: fric[2] / rate,
        voiced: fric[3] === 1,
        noise: fric[3] === 1 ? 0.5 : 1,
        center: fric[0],
        bw: fric[1],
        gain: fric[3] === 1 ? 0.5 : 0.42,
      },
    ];
  }
  const stops: Record<string, [number, number, number]> = {
    // phone: burst centre, burst bandwidth, voicing after the burst (0 or 1)
    P: [900, 1200, 0],
    T: [3600, 2200, 0],
    K: [1900, 1800, 0],
    B: [700, 1000, 1],
    D: [3200, 2000, 1],
    G: [1800, 1600, 1],
  };
  const stop = stops[phone];
  if (stop) {
    return [
      {
        kind: "silence",
        f: [0, 0, 0],
        dur: 42 / rate,
        voiced: false,
        noise: 0,
        center: 0,
        bw: 0,
        gain: 0,
      },
      {
        kind: "fricative",
        f: [stop[0], stop[0] * 1.5, stop[0] * 2],
        dur: 12 / rate,
        voiced: false,
        noise: 1,
        center: stop[0],
        bw: stop[1],
        gain: 0.5,
      },
      {
        kind: "vowel",
        f: [500, 1500, 2500],
        dur: (stop[2] === 1 ? 55 : 45) / rate,
        voiced: stop[2] === 1,
        noise: stop[2] === 1 ? 0.08 : 0.35,
        center: 2500,
        bw: 3000,
        gain: stop[2] === 1 ? 0.7 : 0.3,
      },
    ];
  }
  if (phone === "CH" || phone === "JH") {
    const base = phone === "CH" ? ["T", "SH"] : ["D", "ZH"];
    return [...planSegment(base[0], rate), ...planSegment(base[1], rate)];
  }
  return [
    {
      kind: "silence",
      f: [0, 0, 0],
      dur: 30 / rate,
      voiced: false,
      noise: 0,
      center: 0,
      bw: 0,
      gain: 0,
    },
  ];
}

export type SpeechPlan = {
  segments: Segment[];
  durationMs: number;
  words: number;
};

export function planSpeech(text: string, voice: PreviewVoice): SpeechPlan {
  const words = text.split(/\s+/).filter(Boolean);
  const segments: Segment[] = [];
  for (const word of words) {
    const sounds = wordToSounds(word);
    for (const phone of sounds) segments.push(...planSegment(phone, voice.rate));
    segments.push({
      kind: "silence",
      f: [0, 0, 0],
      dur: 60 / voice.rate,
      voiced: false,
      noise: 0,
      center: 0,
      bw: 0,
      gain: 0,
    });
  }
  const durationMs = segments.reduce((total, segment) => total + segment.dur, 0);
  return { segments, durationMs, words: words.length };
}

// ── The synthesiser ─────────────────────────────────────────────────────────

class Resonator {
  private a = 0;
  private b = 0;
  private c = 0;
  private y1 = 0;
  private y2 = 0;
  constructor(
    private freq: number,
    private bandwidth: number,
    private sampleRate: number,
  ) {
    this.update();
  }
  set(freq: number, bandwidth: number) {
    this.freq = freq;
    this.bandwidth = bandwidth;
    this.update();
  }
  private update() {
    const r = Math.exp((-2 * Math.PI * this.bandwidth) / this.sampleRate);
    this.c = -r;
    this.b = 2 * r * Math.cos((2 * Math.PI * this.freq) / this.sampleRate);
    this.a = 1 - this.c;
  }
  run(input: number): number {
    const y = this.a * input + this.b * this.y1 + this.c * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

function shiftFormants(
  f: [number, number, number],
  shift: number,
): [number, number, number] {
  return [f[0] * shift, f[1] * shift, f[2] * shift];
}

/** Render a plan into mono samples at the page's own sample rate. */
export function renderPlan(plan: SpeechPlan, voice: PreviewVoice): Float32Array {
  const sampleRate = SAMPLE_RATE;
  const total = Math.ceil((plan.durationMs / 1000) * sampleRate) + 1024;
  const out = new Float32Array(total);
  let write = 0;
  let phase = 0;
  const period = sampleRate / voice.f0;

  const f1 = new Resonator(500, 70, sampleRate);
  const f2 = new Resonator(1500, 110, sampleRate);
  const f3 = new Resonator(2500, 170, sampleRate);
  const noise = new Resonator(4000, 2500, sampleRate);

  let previousFormants: [number, number, number] | null = null;

  for (const segment of plan.segments) {
    const count = Math.floor((segment.dur / 1000) * sampleRate);
    if (count <= 0) continue;
    const start = write;
    const target = shiftFormants(segment.f, voice.shift);
    const from = previousFormants ?? target;
    const transition = Math.min(count, Math.floor(sampleRate * 0.045));
    const isVoiced = segment.voiced;
    const glottalGain = segment.kind === "nasal" ? 0.55 : 1;

    for (let index = 0; index < count; index += 1) {
      if (write >= total) break;
      const t = index / count;
      const blend = index < transition ? index / Math.max(1, transition) : 1;
      const current: [number, number, number] = [
        from[0] + (target[0] - from[0]) * blend,
        from[1] + (target[1] - from[1]) * blend,
        from[2] + (target[2] - from[2]) * blend,
      ];
      if (index % 64 === 0) {
        f1.set(current[0], segment.kind === "nasal" ? 120 : 70);
        f2.set(current[1], segment.kind === "nasal" ? 200 : 110);
        f3.set(current[2], 170);
      }
      let source = 0;
      if (isVoiced) {
        phase += 1;
        if (phase >= period) {
          phase -= period;
          source = 1;
        }
      }
      let value = 0;
      if (isVoiced) {
        value = f1.run(source) * 1 + f2.run(source) * 0.63 + f3.run(source) * 0.32;
      }
      if (segment.noise > 0) {
        const white = Math.random() * 2 - 1;
        value += noise.run(white) * segment.noise * 0.5;
      }
      // A short fade at each edge keeps the speech free of clicks.
      const edge = Math.floor(sampleRate * 0.004);
      let envelope = 1;
      if (index < edge) envelope = index / edge;
      else if (index > count - edge) envelope = Math.max(0, (count - index) / edge);
      out[write] = value * envelope * segment.gain * glottalGain;
      write += 1;
    }
    if (write > start) previousFormants = target;
  }

  let peak = 0;
  for (let index = 0; index < write; index += 1) {
    const value = Math.abs(out[index]);
    if (value > peak) peak = value;
  }
  if (peak > 0) {
    const scale = 0.82 / peak;
    for (let index = 0; index < write; index += 1) out[index] *= scale;
  }
  return out.subarray(0, write);
}

export function synthesize(text: string, voice: PreviewVoice): Float32Array {
  return renderPlan(planSpeech(text, voice), voice);
}

/** The length of the audio a text will make, in milliseconds. */
export function estimateDuration(text: string, voice: PreviewVoice): number {
  return planSpeech(text, voice).durationMs;
}

// ── The file the visitor takes away ─────────────────────────────────────────

export function pcmToInt16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index]));
    out[index] = value < 0 ? value * 0x8000 : value * 0x7fff;
  }
  return out;
}

export function wavChunk(int16: Int16Array, sampleRate = SAMPLE_RATE): BlobPart {
  const buffer = new ArrayBuffer(44 + int16.length * 2);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  writeText(0, "RIFF");
  view.setUint32(4, 36 + int16.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, int16.length * 2, true);
  for (let index = 0; index < int16.length; index += 1) {
    view.setInt16(44 + index * 2, int16[index], true);
  }
  return buffer;
}

/** Encode mono samples as MP3 when an encoder is available, as WAV otherwise. */
export async function encodeAudio(samples: Float32Array): Promise<{ blob: Blob; type: string; extension: string }> {
  const int16 = pcmToInt16(samples);
  try {
    const module = (await import("@breezystack/lamejs")) as unknown as {
      Mp3Encoder: new (channels: number, sampleRate: number, kbps: number) => {
        encodeBuffer(left: Int8Array): Int8Array;
        flush(): Int8Array;
      };
    };
    const encoder = new module.Mp3Encoder(1, SAMPLE_RATE, 96);
    const block = 1152;
    const parts: BlobPart[] = [];
    for (let offset = 0; offset < int16.length; offset += block) {
      const slice = int16.subarray(offset, Math.min(offset + block, int16.length));
      const bytes = new Int8Array(slice.length);
      for (let index = 0; index < slice.length; index += 1) {
        bytes[index] = (slice[index] >> 8) & 0xff;
      }
      const encoded = encoder.encodeBuffer(bytes);
      if (encoded.length > 0) parts.push(new Uint8Array(encoded));
    }
    const tail = encoder.flush();
    if (tail.length > 0) parts.push(new Uint8Array(tail));
    if (parts.length > 0) {
      return { blob: new Blob(parts, { type: "audio/mpeg" }), type: "audio/mpeg", extension: "mp3" };
    }
  } catch {
    // No encoder in this browser: the WAV below is the file the visitor takes.
  }
  return {
    blob: new Blob([wavChunk(int16)], { type: "audio/wav" }),
    type: "audio/wav",
    extension: "wav",
  };
}
