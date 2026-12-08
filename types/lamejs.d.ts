// The MP3 encoder the export uses when the browser can load it. The package
// ships no types of its own, so the shape the page needs is declared here.
declare module "@breezystack/lamejs" {
  export class Mp3Encoder {
    constructor(channels: number, sampleRate: number, kbps: number);
    encodeBuffer(left: Int8Array, right?: Int8Array): Int8Array;
    flush(): Int8Array;
  }
}
