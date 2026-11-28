// E2E EXIF-orientation probe. Run with:
//   E2E_PROBE=tests/e2e/exif-probe.js npm run e2e
//
// A JPEG tagged EXIF Orientation=6 must display ROTATED: a 1200x800 stored
// image becomes 800x1200 on screen. The app loads via `new Image()`, so this
// asserts the browser's own orientation handling reaches the stage, the app's
// geometry, and the export — the three places a rotated photo would be wrong.
// Nothing here is mocked; the export path really runs canvas.toBlob.
(async () => {
  const r = { steps: [], errors: [] };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const log = (k, v) => r.steps.push([k, v]);

  try {
    // --- load the rotated fixture through the app's real file input ----------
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

    // Orientation 6 turns the 1200x800 source into a PORTRAIT stage. A browser
    // that ignored the tag would render 1200x800 -> landscape, so this is the
    // criterion that can actually fail.
    r.orientationAppliedToStage = canvas.height > canvas.width;

    // And the CSS box must keep that aspect (invariant 6): a portrait backing
    // store in a landscape box is a stretched photo to place against.
    const distortion = (rect.width / rect.height) / (canvas.width / canvas.height);
    r.previewAspectPreserved = Math.abs(distortion - 1) < 0.02;

    // The app reads naturalWidth/Height for all its geometry, so those must be
    // the ORIENTED dimensions, not the stored ones.
    const app = window.__stickerface;
    const nw = app.image.naturalWidth;
    const nh = app.image.naturalHeight;
    log('natural', [nw, nh]);
    r.naturalSizeIsOriented = nh > nw && nw === canvas.width && nh === canvas.height;

    // --- export must match the oriented size, and drop the tag --------------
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
