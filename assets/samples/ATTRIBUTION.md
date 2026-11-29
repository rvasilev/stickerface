# Sample photo attribution

The two WebP files in this directory are the empty stage's sample photos (M19). Both
are **CC0 1.0** (public domain dedication), so no attribution is legally required and
no credit line is needed in the UI. The provenance is recorded here anyway, because
this repository records where every bundled asset came from.

| File | Source | Licence | Original |
|---|---|---|---|
| `dog-portrait.webp` | [Karjalankarhukoira (Karelian Bear Dog), head with tracking collar](https://commons.wikimedia.org/wiki/File:Karjalankarhukoira,_Karelian_Bear_Dog,_head_with_tracking_collar.jpg) | CC0 1.0 | 1788x2384 JPEG, Wikimedia Commons |
| `marble-bust.webp` | [Portrait Head of Augustus, front](https://commons.wikimedia.org/wiki/File:Portrait_Head_of_Augustus,_front_-_Getty_Museum_(78.AA.261).jpg) | CC0 1.0 | 5412x6549 JPEG, J. Paul Getty Museum via Wikimedia Commons |

Both were downscaled to a 1600 px long edge and encoded as WebP quality 80 by
`scripts/fetch-samples.py`, which prints the SHA-256 of each file it would write so
the committed bytes can be checked.

## Why these two

They were chosen by screening, not by taste. Of roughly seventy licence-clean
candidates, these were the only two that passed all three filters:

1. **A face is present and large enough to cover.** The licence filter is easy; this
   one is not. One otherwise perfect CC0 candidate turned out to be a top-down photo
   of a group's shoelaces, with no faces in frame at all.
2. **No likeness exposure.** CC0 waives copyright, not personality rights, so a
   photograph of an identifiable private individual is not automatically usable to
   advertise a product. A dog and a marble bust carry no such rights, and both are
   still genuinely photographable subjects for this tool.
3. **A modern, deliberate photograph.** Public-domain portraits on Commons are almost
   all 19th-century archival material with faces a few pixels wide, which makes for a
   poor demonstration.

Two consequences worth knowing, both measured on these exact files with the v2
detector (BlazeFace `full_range`, confidence 0.5):

- `marble-bust.webp` **is** detected, one box at 0.81, so the sample previews M20.
- `dog-portrait.webp` is **not** detected by either BlazeFace variant, because
  BlazeFace detects human faces. The dog demonstrates the animal stickers, not the
  detector. The `face` hint in `js/samples.js` places that sticker by hand.
