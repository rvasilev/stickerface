// E2E EXIF-orientation probe. Run with:
//   E2E_PROBE=tests/e2e/exif-probe.js npm run e2e
//
// A JPEG tagged EXIF Orientation=6 must display ROTATED: 1200x800 stored becomes 800x1200 on
// screen. The app loads via `new Image()`, so the tag must reach the stage, the geometry and the
// export. Nothing is mocked; the export really runs canvas.toBlob.
(async () => {
  const r = { steps: [], errors: [] };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const log = (k, v) => r.steps.push([k, v]);

  try {
    const res = await fetch(`tests/e2e/fixture-rotated.jpg?cb=${Date.now()}`, { cache: 'no-store' });
    const blob = await res.blob();
    r.rotatedFixtureLoaded = res.ok && blob.size > 1000 && blob.type.startsWith('image/');
    log('fixture', [res.status, blob.type, blob.size]);

    const dt = new DataTransfer();
    dt.items.add(new File([blob], 'rotated.jpg', { type: 'image/jpeg' }));
    const input = document.getElementById('file-input');
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 80 && document.getElementById('canvas-wrap').hidden; i++) await sleep(100);
    r.imageLoads = !document.getElementById('canvas-wrap').hidden;

    const canvas = document.getElementById('stage-canvas');
    const rect = canvas.getBoundingClientRect();
    log('backing', [canvas.width, canvas.height]);
    log('cssBox', [Math.round(rect.width), Math.round(rect.height)]);

    // Orientation 6 makes the stage PORTRAIT; ignoring the tag renders 1200x800 landscape.
    r.orientationAppliedToStage = canvas.height > canvas.width;
    // The CSS box must keep that aspect (invariant 6), or stickers sit against a stretched photo.
    const distortion = (rect.width / rect.height) / (canvas.width / canvas.height);
    r.previewAspectPreserved = Math.abs(distortion - 1) < 0.02;
    // Every geometric read in ui.js uses naturalWidth/Height, so those must be the ORIENTED size.
    const app = window.__stickerface;
    const nw = app.image.naturalWidth;
    const nh = app.image.naturalHeight;
    log('natural', [nw, nh]);
    r.naturalSizeIsOriented = nh > nw && nw === canvas.width && nh === canvas.height;

    // The export must match the oriented size: the re-encode drops the tag, not the pixels.
    let captured = null;
    const real = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b) => { if (b instanceof Blob) captured = b; return real(b); };
    document.getElementById('btn-export-png').click();
    for (let i = 0; i < 120 && !captured; i++) await sleep(100);
    URL.createObjectURL = real;
    r.exportProducesBlob = !!captured;
    if (captured) {
      const out = await createImageBitmap(captured);
      log('export', [out.width, out.height]);
      r.exportMatchesOrientedSize = out.width === nw && out.height === nh && out.height > out.width;
    } else {
      r.exportMatchesOrientedSize = false;
    }

    log('done', true);
  } catch (e) {
    r.errors.push(String((e && e.stack) || e));
  }
  return JSON.stringify(r);
})()
