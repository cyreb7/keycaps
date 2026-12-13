# Keycap profile data

`profiles.json` is an array of keycap profile objects.

## Row naming convention

R1 = top alphanumeric row (number row, plus the function row if the profile has no separate F-row mold); R2 = QWERTY/Tab row; R3 = home/ASDF row; R4 = bottom/ZXCV row. Optional R0 = dedicated function-row mold (MT3, KAT, DCS row 5, Akko OSA). Optional R5 = separate spacebar/modifier-row mold. Profiles with other native numbering (Signature Plastics DCS 5=function; KAT/WASD 5..1 reversed; Akko ASA/JDA/OEM labels R4=top) were converted to this convention, as noted per entry.

For sculpted profiles, R1 (or R0, where present) is the tallest row.

## Heights

Total height in mm from the bottom of the skirt to the highest point of the top surface (usually the back or front edge). Official SP numbers measured to the dish center are noted separately.

## Row angles

Degrees of top-surface tilt. Negative = top surface faces the typist (tilted toward user, typical of upper rows); positive = faces away (lower rows). Follows Signature Plastics drawing signs.

## keycaps.info-derived values

Some heights were derived from keycaps.info's SVG silhouettes (190x200 viewBox at about 10px per mm: DSA silhouette = 7.39mm, matching SP's official 0.291in). They are approximate (±0.5mm).

## Confidence

- `measured/official`: manufacturer drawing or chart (Signature Plastics family PDFs, Akko profile chart).
- `community-measured`: keycaps.info silhouettes, reviews, guides.
- `estimated`: best guess, flagged in `notes`. Treat these as placeholders.

`dishDepth` is an estimate for every profile; no manufacturer publishes it. `bottomWidth`/`bottomDepth` default to 18.2mm (MX 1u) unless stated otherwise.

Generated 2026-12-12.

## cad.json: CAD-model dimensions

Dimensions read from open-source parametric keycap models made for 3D printing:

- [KeyV2](https://github.com/rsheldiii/KeyV2) (rsheldiii), `src/key_profiles/*.scad`: Cherry, SA, DCS, DSS, MT3, OEM, Hi-Pro.
- [PseudoMakeMeKeyCapProfiles](https://github.com/pseudoku/PseudoMakeMeKeyCapProfiles) (pseudoku): DES (saddle dish) and Chicago Steno.

Links in the file are pinned to the commits read. KeyV2 gives height at the centre of the top (`heightAt: "centre"`); the page converts it to the highest point with `centre + topDepth/2 · |sin(tilt)|`. Converted that way, KeyV2's Cherry and SA heights match the independent research figures within 0.6 mm, which a unit test checks.

How the two files merge (`src/data/merge.js`):

- Row tilt, dish depth, top and base size come from the CAD model when one exists.
- Heights come from the CAD model only if the research figure is marked estimated, or the profile exists only in cad.json.
- `useHeights: false` keeps research heights regardless; it is set on OEM, where KeyV2's model is "some form of OEM".
