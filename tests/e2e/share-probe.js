// E2E export-delivery probe. Run with:
//   E2E_PROBE=tests/e2e/share-probe.js npm run e2e
//
// The export goes to the platform share sheet when the browser can share FILES, and DOWNLOADS
// otherwise or on cancellation. `shareOrDownload` takes its platform and its downloader as
// arguments, so every branch runs with injected fakes; criterion 5 drives the real button.
(async () => {
  const r = { steps: [], errors: [] };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const log = (k, v) => r.steps.push([k, v]);
  const recorder = () => {
    const calls = [];
    return { calls, fn: (blob, filename) => { calls.push([blob, filename]); } };
  };

  try {
    const { shareOrDownload } = await import('./js/export.js?cb=' + Date.now());
    log('moduleHasShareOrDownload', typeof shareOrDownload === 'function');

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
    const name = 'photo_stickerface.jpg';

    // 1. a platform that can share files -> the share sheet, and no download
    let shared = null;
    const navYes = { canShare: () => true, share: (d) => { shared = d; return Promise.resolve(); } };
    const dl1 = recorder();
    const res1 = await shareOrDownload(blob, name, navYes, dl1.fn);
    const file = shared && shared.files && shared.files[0];
    r.shareUsedWhenSupported = res1 === 'shared'
      && !!file && file.name === name && file.type === 'image/jpeg'
      && dl1.calls.length === 0;
    log('shareResult', [res1, file && file.name, file && file.type, 'downloads=' + dl1.calls.length]);

    // 2. no share sheet -> the download
    const dl2 = recorder();
    const res2 = await shareOrDownload(blob, name, {}, dl2.fn);
    r.downloadUsedWhenUnsupported = res2 === 'downloaded'
      && dl2.calls.length === 1 && dl2.calls[0][1] === name && dl2.calls[0][0] === blob;
    log('unsupportedResult', [res2, 'downloads=' + dl2.calls.length]);

    // 3. share() WITHOUT a file-capable canShare() must not be called. The download is the
    // precondition: without it, "share was not called" passes for a function that does nothing.
    let shareCalled = false;
    const navNoCanShare = { share: () => { shareCalled = true; return Promise.resolve(); } };
    const dl3 = recorder();
    const res3 = await shareOrDownload(blob, name, navNoCanShare, dl3.fn);
    r.noShareWithoutCanShare = res3 === 'downloaded' && !shareCalled && dl3.calls.length === 1;
    log('noCanShare', [res3, 'shareCalled=' + shareCalled, 'downloads=' + dl3.calls.length]);

    // 4. a cancelled share falls back to the download
    const navCancel = { canShare: () => true, share: () => Promise.reject(new Error('AbortError')) };
    const dl4 = recorder();
    const res4 = await shareOrDownload(blob, name, navCancel, dl4.fn);
    r.cancelledShareFallsBack = res4 === 'downloaded' && dl4.calls.length === 1;
    log('cancelled', [res4, 'downloads=' + dl4.calls.length]);

    // 5. the app's own button still downloads on this browser (no file share), and says "Saved".
    const fixtureRes = await fetch(`tests/e2e/fixture.jpg?cb=${Date.now()}`, { cache: 'no-store' });
    const fx = await fixtureRes.blob();
    const dt = new DataTransfer();
    dt.items.add(new File([fx], 'fixture.jpg', { type: 'image/jpeg' }));
    const input = document.getElementById('file-input');
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    for (let i = 0; i < 80 && document.getElementById('canvas-wrap').hidden; i++) await sleep(100);

    let captured = null;
    const real = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (b) => { if (b instanceof Blob) captured = b; return real(b); };
    document.getElementById('btn-export-png').click();
    for (let i = 0; i < 120 && !captured; i++) await sleep(100);
    URL.createObjectURL = real;
    const status = document.getElementById('export-status').textContent;
    const canShareHere = typeof navigator.canShare === 'function';
    log('realExport', [!!captured, canShareHere, status.slice(0, 40)]);
    // Guarded on the browser genuinely having no file share, so it measures the fallback.
    r.realExportDownloadsWhenShareIsUnavailable = !canShareHere && !!captured && /^Saved /.test(status);

    log('done', true);
  } catch (e) {
    r.errors.push(String((e && e.stack) || e));
  }
  return JSON.stringify(r);
})()
