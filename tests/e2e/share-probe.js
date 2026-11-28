// E2E delivery probe. Run with:
//   E2E_PROBE=tests/e2e/share-probe.js npm run e2e
//
// The export can be HANDED TO THE PLATFORM SHARE SHEET when the browser
// supports sharing files, and must DOWNLOAD when it does not or when the user
// cancels. `shareOrDownload` takes its platform (`nav`) and its downloader as
// arguments so the decision is exercised with injected fakes — the real
// navigator cannot be given a working share sheet by a test.
//
// Criteria 1-4 call the module directly; criterion 5 drives the app's own
// export button and proves the download path is unchanged on a browser with no
// Web Share support (this harness's Chrome).
(async () => {
  const r = { steps: [], errors: [] };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const log = (k, v) => r.steps.push([k, v]);

  const recorder = () => {
    const calls = [];
    return { calls, fn: (blob, filename) => { calls.push([blob, filename]); } };
  };

  try {
    const mod = await import('./js/export.js?cb=' + Date.now());
    const { shareOrDownload } = mod;
    log('moduleHasShareOrDownload', typeof shareOrDownload === 'function');

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
    const name = 'photo_stickerface.jpg';

    // --- 1. share is used when the platform says it can share files --------
    let shared = null;
    const navYes = {
      canShare: () => true,
      share: (data) => { shared = data; return Promise.resolve(); },
    };
    const dl1 = recorder();
    const res1 = await shareOrDownload(blob, name, navYes, dl1.fn);
    const file = shared && shared.files && shared.files[0];
    r.shareUsedWhenSupported = res1 === 'shared'
      && !!file && file.name === name && file.type === 'image/jpeg'
      && dl1.calls.length === 0;
    log('shareResult', [res1, file && file.name, file && file.type, 'downloads=' + dl1.calls.length]);

    // --- 2. a platform with no share sheet downloads -----------------------
    const dl2 = recorder();
    const res2 = await shareOrDownload(blob, name, {}, dl2.fn);
    r.downloadUsedWhenUnsupported = res2 === 'downloaded'
      && dl2.calls.length === 1 && dl2.calls[0][1] === name && dl2.calls[0][0] === blob;
    log('unsupportedResult', [res2, 'downloads=' + dl2.calls.length]);

    // --- 3. share() present but canShare absent is NOT a share -------------
    // `navigator.share` exists on some browsers that cannot share FILES, so
    // calling it without canShare() is the bug this guards. Precondition: the
    // download must actually have happened, or "share was not called" passes
    // for a function that does nothing at all.
    let shareCalled = false;
    const navNoCanShare = { share: () => { shareCalled = true; return Promise.resolve(); } };
    const dl3 = recorder();
    const res3 = await shareOrDownload(blob, name, navNoCanShare, dl3.fn);
    r.noShareWithoutCanShare = res3 === 'downloaded' && !shareCalled && dl3.calls.length === 1;
    log('noCanShare', [res3, 'shareCalled=' + shareCalled, 'downloads=' + dl3.calls.length]);

    // --- 4. a cancelled share falls back to the download -------------------
    const navCancel = { canShare: () => true, share: () => Promise.reject(new Error('AbortError')) };
    const dl4 = recorder();
    const res4 = await shareOrDownload(blob, name, navCancel, dl4.fn);
    r.cancelledShareFallsBack = res4 === 'downloaded' && dl4.calls.length === 1;
    log('cancelled', [res4, 'downloads=' + dl4.calls.length]);

    // --- 5. the app's own export still downloads on this browser -----------
    // Integration half: this Chrome has no file share, so the real button must
    // still produce a download and say "Saved ...".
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
    // Guarded on this browser genuinely having no file-share support, so the
    // criterion measures the fallback rather than passing by accident.
    r.realExportDownloadsWhenShareIsUnavailable = !canShareHere && !!captured && /^Saved /.test(status);

    log('done', true);
  } catch (e) {
    r.errors.push(String((e && e.stack) || e));
  }
  return JSON.stringify(r);
})()
