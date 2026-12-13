# Keycap profile comparison

Compare mechanical keyboard keycap profiles: row heights, sculpt, row tilt and
dish shape, drawn to scale, plus a rotatable 3D model and a spec table.

## Develop

```sh
npm install
npm run dev          # local dev server
npm test             # unit tests (data integrity + geometry)
npm run build        # dist/ for GitHub Pages
npm run build:single # dist-single/index.html, one self-contained file
```

## Deploy

`.github/workflows/pages.yml` tests, builds and deploys `dist/` to GitHub Pages
on every push to `main`. In the repository settings, under **Pages → Build and
deployment**, set the source to **GitHub Actions** once.

## Layout

```
data/
  profiles.json   researched specs (manufacturer charts, community measurements, estimates)
  cad.json        dimensions read from open-source 3D-printable CAD models
src/
  data/           merge research + CAD (merge.js), fill gaps (normalize.js)
  lib/            geometry (dish surfaces, side sections), rows, colour, DOM helpers
  views/          one module per section: sidebar, side, heights, dish, model3d, table, details
  store.js        selection, colour slots, saved preferences, pub/sub
  styles/         CSS split by section
test/             vitest suites
```

## Data

See `data/README.md`. Heights are to the highest point of the top surface.
Where a profile has a CAD model, row tilt, dish depth and top size come from
the model; heights come from the model only where the research figure was an
estimate. Each profile's details dialog says where every number came from.
