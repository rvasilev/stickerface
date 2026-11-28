// Unit gate for the export delivery seam: shareOrDownload() chooses the platform
// share sheet when the browser can share FILES, and downloads otherwise. Both
// the platform (`nav`) and the downloader are arguments, so every branch is
// exercised without a browser.
import { describe, expect, it } from 'vitest';

import { shareOrDownload } from '../js/export.js';

const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' });
const name = 'photo_stickerface.webp';

const downloads = () => {
  const calls = [];
  return { calls, fn: (b, f) => { calls.push([b, f]); } };
};

describe('shareOrDownload', () => {
  it('shares a File when the platform can share files, and does not download', async () => {
    let shared = null;
    const nav = { canShare: () => true, share: (d) => { shared = d; return Promise.resolve(); } };
    const dl = downloads();
    const outcome = await shareOrDownload(blob, name, nav, dl.fn);
    expect(outcome).toBe('shared');
    expect(shared.files).toHaveLength(1);
    expect(shared.files[0].name).toBe(name);
    expect(shared.files[0].type).toBe('image/webp');
    expect(dl.calls).toEqual([]);
  });

  it('downloads when the platform has no share sheet', async () => {
    const dl = downloads();
    const outcome = await shareOrDownload(blob, name, {}, dl.fn);
    expect(outcome).toBe('downloaded');
    expect(dl.calls).toEqual([[blob, name]]);
  });

  it('does not call share() without canShare(), and downloads instead', async () => {
    let called = false;
    const nav = { share: () => { called = true; return Promise.resolve(); } };
    const dl = downloads();
    const outcome = await shareOrDownload(blob, name, nav, dl.fn);
    expect(outcome).toBe('downloaded');
    expect(called).toBe(false);
    expect(dl.calls).toEqual([[blob, name]]);
  });

  it('downloads when canShare() refuses', async () => {
    let called = false;
    const nav = { canShare: () => false, share: () => { called = true; return Promise.resolve(); } };
    const dl = downloads();
    const outcome = await shareOrDownload(blob, name, nav, dl.fn);
    expect(outcome).toBe('downloaded');
    expect(called).toBe(false);
    expect(dl.calls).toEqual([[blob, name]]);
  });

  it('falls back to the download when a share is cancelled', async () => {
    const nav = { canShare: () => true, share: () => Promise.reject(new Error('AbortError')) };
    const dl = downloads();
    const outcome = await shareOrDownload(blob, name, nav, dl.fn);
    expect(outcome).toBe('downloaded');
    expect(dl.calls).toEqual([[blob, name]]);
  });
});
