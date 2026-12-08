# STEVE — Sakib Hossen Portfolio (Spectra Studio)

Static portfolio site: plain HTML + CSS + vanilla JS, no framework.
Look: warm off-white canvas, frosted glass, Playfair Display + Inter Tight + Inter.

## Folder map

```
index.html                 home page (hero → about → education → services → work → motion → vibe coding → contact)
projects/*.html            case-study pages (2 campaigns, 3 vibe-coding tools)
css/styles.css             all styles (tokens at the top)
js/main.js                 shared behaviour: reveal-on-scroll, nav, lightbox, 3D video ring, sliders, visit counter
js/selected-gallery.js     curved WebGL poster carousel (Work section) — the WORKS list lives at the top
assets/
  work/ editorial/         gallery posters (.webp, 800px wide)
  campaign/                campaign case-study images
  videos/                  reels + posters for the Motion ring
  icons/ brand/            tool icons, favicon, logo
  vendor/ogl/              OGL WebGL library (only the modules the gallery imports are loaded)
scripts/build.mjs          copies the public files into dist/
_archive/                  NOT deployed — original full-size images, unused assets, parked JS experiments
_demo/                     NOT deployed — Pinpost demo-video storyboard (used by ../scripts/render-pinpost.py)
```

## Common edits

- **Add / change a gallery poster:** drop an 800px-wide `.webp` in `assets/work/` and add an entry to `WORKS` in `js/selected-gallery.js`. Update the "30 works" counts in the `index.html` hero if the total changes.
- **Add a reel:** add `video-NN.mp4` + `video-NN-poster.jpg` in `assets/videos/` and raise the count in the `VIDEOS` list in `js/main.js`.
- **After editing CSS or JS:** bump the `?v=` number on the `<link>` / `<script>` tags in `index.html` and `projects/*.html` so browsers fetch the new file.

## Run locally

```powershell
npx --yes serve -l 5500
```

Open http://localhost:5500

## Deploy — Cloudflare Pages

```powershell
npm install
npm run deploy
```

`npm run deploy` runs `npm run build` (creates `dist/` with only the public files) and uploads `dist/`.
If you use the Cloudflare dashboard's Git integration instead, set **Build command** `npm run build` and **Output directory** `dist`.

## Deploy — Docker / Coolify

```powershell
docker compose up --build -d
```

Open http://localhost:8080. The Dockerfile copies `index.html`, `css/`, `js/`, `projects/` and `assets/` into nginx (port 80).

## Contact wired in

- WhatsApp: +8801406313103
- Email: Shantomds422@gmail.com
- Social: Behance, Instagram, Facebook, Pinterest, Spectra Studio FB
