// The bundled sample photos for the empty stage (M19).
//
// These are committed assets: the app never fetches a third party for them, and
// the worker precaches both, so a sample still works offline on a cold install.
//
// Each sample carries a `face` hint: a normalized centre and width for the sticker
// that covers the face, in the same 0..1 space the store keeps everything in. The
// hint exists because there is no detector yet. It is what a detector WOULD supply,
// so tapping a sample shows what the tool is FOR instead of a bare photo. When M20
// makes detection real, this hint map is the thing to DELETE, not to keep alongside.
//
// The artwork is CC0, so no attribution is legally required. Provenance is recorded
// anyway in assets/samples/ATTRIBUTION.md, because this repo records where its
// assets come from.
export const SAMPLES = [
  {
    id: 'dog',
    label: 'a dog',
    path: 'assets/samples/dog-portrait.webp',
    // Checked against the artwork by eye, twice: the first draft (cx 0.60) sat on
    // the cheek, leaving one eye out and clipping the chin.
    face: { cx: 0.48, cy: 0.60, w: 0.47 },
  },
  {
    id: 'bust',
    label: 'a marble bust',
    path: 'assets/samples/marble-bust.webp',
    // A human-face detector finds this one (BlazeFace, confidence 0.81), so the
    // sample is also a preview of what M20 will do on faces.
    face: { cx: 0.50, cy: 0.48, w: 0.48 },
  },
];
