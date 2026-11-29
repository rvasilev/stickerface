// Sample-photo probe (M19).
//
// The empty stage offers bundled sample photos. The product rule is that a sample
// DEMONSTRATES the tool rather than merely loading a photo: one sticker must land on
// the face the sample declares, the sample must export, and the strip must come back
// after "Start over" (the empty stage is the only place it lives, so the M15 reset
// and this strip share a lifecycle).
//
// The hint is read from js/samples.js by dynamic import, so the probe compares the
// sticker against the data the app actually used rather than a copy pasted here.
// The yellow-pixel oracle is the one delete-probe.js uses: the default sticker is a
// yellow emoji, so counting it proves the sticker PAINTED, not merely that state says
// one exists.
(async () => {
  const r = { steps: [], errors: [] };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const log = (k, v) => r.steps.push([k, v]);
  const canvas = document.getElementById('stage-canvas');

  const measure = () => {
    const probe = document.createElement('canvas');
    probe.width = canvas.width; probe.height = canvas.height;
    const ctx = probe.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    const d = ctx.getImageData(0, 0, probe.width, probe.height).data;
    let yellow = 0;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2];
      if (R >= 235 && R <= 255 && G >= 184 && G <= 224 && B >= 57 && B <= 97) yellow++;
    }
    const wrap = document.getElementById('canvas-wrap');
    const empty = document.getElementById('stage-empty');
    const list = document.getElementById('samples-list');
    const buttons = list ? [...list.querySelectorAll('button.sample')] : [];
    return {
      yellowPixels: yellow,
      wrapVisible: !wrap.hidden && wrap.getBoundingClientRect().width > 0,
      emptyVisible: !empty.hidden,
      stripButtons: buttons.length,
      stripVisible: buttons.filter((b) => b.getBoundingClientRect().width > 0).length,
      canvasW: canvas.width,
      canvasH: canvas.height,
    };
  };

  /** Centroid and bounding box of every yellow pixel, normalized. Independent of the
      hint data, which is the point: measuring the sticker against js/samples.js is
      circular, because moving the hint moves the app and the check together. */
  const yellowStats = () => {
    const probe = document.createElement('canvas');
    probe.width = canvas.width; probe.height = canvas.height;
    const ctx = probe.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    if (!probe.width || !probe.height) return { count: 0 };
    const d = ctx.getImageData(0, 0, probe.width, probe.height).data;
    let n = 0, sx = 0, sy = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2];
      if (R >= 235 && R <= 255 && G >= 184 && G <= 224 && B >= 57 && B <= 97) {
        const px = (i / 4) % probe.width, py = Math.floor(i / 4 / probe.width);
        n++; sx += px; sy += py;
        if (px < x0) x0 = px; if (py < y0) y0 = py;
        if (px > x1) x1 = px; if (py > y1) y1 = py;
      }
    }
    if (!n) return { count: 0 };
    return {
      count: n,
      cx: (sx / n) / probe.width, cy: (sy / n) / probe.height,
      w: (x1 - x0 + 1) / probe.width, h: (y1 - y0 + 1) / probe.height,
    };
  };

  /** Yellow pixels inside a normalized box, which is how the hint is expressed. */
  const yellowInBox = (hint) => {
    const probe = document.createElement('canvas');
    probe.width = canvas.width; probe.height = canvas.height;
    const ctx = probe.getContext('2d');
    ctx.drawImage(canvas, 0, 0);
    const side = hint.w * probe.width;              // the sticker is square in pixels
    const x0 = Math.max(0, Math.round((hint.cx * probe.width) - side / 2));
    const y0 = Math.max(0, Math.round((hint.cy * probe.height) - side / 2));
    const w = Math.min(probe.width - x0, Math.round(side));
    const h = Math.min(probe.height - y0, Math.round(side));
    if (w <= 0 || h <= 0) return { count: 0, area: 0 };
    const d = ctx.getImageData(x0, y0, w, h).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const R = d[i], G = d[i + 1], B = d[i + 2];
      if (R >= 235 && R <= 255 && G >= 184 && G <= 224 && B >= 57 && B <= 97) n++;
    }
    return { count: n, area: w * h };
  };

  try {
    const { SAMPLES } = await import('./js/samples.js');
    const list = document.getElementById('samples-list');
    const buttons = list ? [...list.querySelectorAll('button.sample')] : [];
    const first = buttons[0];

    // The hint the app will use for the sample this probe taps. Set before the snapshot
    // helper, because each snapshot must measure the sticker against the canvas AS IT IS
    // THEN: reading the hint box at the end would measure the post-reset, cleared canvas.
    r.hint = SAMPLES[0] ? SAMPLES[0].face : null;

    r.stripBefore = measure();
    log('samples', SAMPLES.map((s) => [s.id, s.path, s.face && JSON.stringify(s.face)]));
    log('stripButtons', buttons.length);
    log('buttonSizes', buttons.map((b) => {
      const q = b.getBoundingClientRect();
      return [Math.round(q.width), Math.round(q.height)];
    }));

    // the app's own export path, captured where the Blob is created
    window.__sfExports = [];
    const realCreate = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      window.__sfExports.push({ type: blob.type, size: blob.size });
      return realCreate(blob);
    };

    // is each sample really in a cache the worker owns?
    const precached = {};
    try {
      await navigator.serviceWorker.ready;
      for (const s of SAMPLES) precached[s.id] = !!(await caches.match(s.path));
    } catch (e) {
      precached.error = String(e);
    }
    r.precached = precached;
    log('precached', precached);

    const centre = (el) => {
      const q = el.getBoundingClientRect();
      return [q.left + q.width / 2, q.top + q.height / 2];
    };

    window.__sfSnaps = {};
    window.__sfSnap = (name) => {
      const snap = measure();
      snap.yellow = yellowStats();
      if (r.hint) snap.hintBox = yellowInBox(r.hint);
      window.__sfSnaps[name] = snap;
      return true;
    };

    const exportBtn = document.getElementById('btn-export-png');
    const startOver = document.getElementById('btn-start-over');

    window.__sfNextInput = [
      { t: 'read', name: 'virgin' },
      { t: 'click', pts: [centre(first)], count: 1, ms: 1500 },   // the fetch + decode
      { t: 'read', name: 'afterSample' },
      { t: 'click', pts: [centre(exportBtn)], count: 1, ms: 900 },
      { t: 'read', name: 'afterExport' },
      { t: 'click', pts: [centre(startOver)], count: 1, ms: 250 }, // first press only arms
      { t: 'click', pts: [centre(startOver)], count: 1, ms: 500 }, // second press discards
      { t: 'read', name: 'afterReset' },
    ];

    window.__sfReadTouch = () => {
      const s = window.__sfSnaps;
      const out = { steps: [] };
      const virgin = s.virgin, after = s.afterSample, reset = s.afterReset;
      const hint = r.hint;

      out.steps.push(['virgin', virgin]);
      out.steps.push(['afterSample', after]);
      out.steps.push(['afterReset', reset]);
      out.steps.push(['precached', r.precached]);
      out.steps.push(['exports', window.__sfExports]);

      out.emptyStageOffersBothSamples = !!virgin && virgin.stripButtons === SAMPLES.length &&
        SAMPLES.length === 2 && SAMPLES.every((x) => x.path && x.label);
      out.sampleButtonsAreTapSized = buttons.length === SAMPLES.length && buttons.every((b) => {
        const q = b.getBoundingClientRect();
        return q.width >= 32 && q.height >= 32;
      });
      out.everySampleHasAFaceHintInRange = SAMPLES.every((x) => x.face &&
        x.face.w > 0.05 && x.face.w < 0.95 &&
        x.face.cx - x.face.w / 2 >= 0 && x.face.cx + x.face.w / 2 <= 1 &&
        x.face.cy > 0.05 && x.face.cy < 0.95);

      // a sample loads through the ordinary photo path
      out.tappingASampleLoadsIt = !!after && after.wrapVisible && !after.emptyVisible &&
        after.canvasW > 0 && after.canvasH > 0;

      // exactly one sticker, and it sits where the COMMITTED hint says. The expectation
      // is pinned here on purpose: read from js/samples.js it would be circular, since a
      // moved hint moves the app and the assertion together (a 0.48 -> 0.10 mutation
      // proved that: the criterion stayed green until this constant existed).
      const y = after && after.yellow;
      const want = { cx: 0.48, cy: 0.60, w: 0.47 };
      out.aSamplePlacesExactlyOneSticker = !!y && y.count > 20000 && y.count < 400000;
      out.theStickerSitsOnTheFace = !!y &&
        Math.abs(y.cx - want.cx) <= 0.05 && Math.abs(y.cy - want.cy) <= 0.05 &&
        Math.abs(y.w - want.w) <= 0.08;
      out.steps.push(['yellow', y, want]);

      // the sample exports through the app's own button. The LAST captured blob is the
      // export: loading the sample object-URLs the fetched file first, so the first
      // capture is the sample's own bytes, not the export's.
      const ex = (window.__sfExports || []).filter((e) => e.size > 0);
      const last = ex.length ? ex[ex.length - 1] : null;
      out.theSampleExports = !!last && /^image\//.test(last.type) && last.size > 1000;
      out.steps.push(['export', last]);

      out.bothSamplesArePrecached = !!r.precached &&
        SAMPLES.every((x) => r.precached[x.id] === true);

      // the M15 reset and the strip share the empty stage, so the strip must return
      out.startOverBringsTheStripBack = !!reset && reset.emptyVisible && !reset.wrapVisible &&
        reset.stripButtons === SAMPLES.length && reset.stripVisible === SAMPLES.length;

      out.steps.push(['final', reset]);
      return JSON.stringify(out);
    };

    log('armed', true);
  } catch (e) {
    r.errors.push(String((e && e.stack) || e));
  }
  return JSON.stringify(r);
})()
