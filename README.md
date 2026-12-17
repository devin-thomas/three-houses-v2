# Three Houses — v2

Devin Thomas's luxury editorial monograph, rebuilt on the 20-repo design list shared by @Voxyz_ai (Dec 16, 2026). v1 stays live at https://devin-editorial.pages.dev/ for comparison; v2 is at https://three-houses-v2.pages.dev/.

Static Vite build (vanilla JS, no framework). Deployed directly with Wrangler to Cloudflare Pages; no GitHub Actions.

## What each repo contributes

| Repo | License | How it is used |
|---|---|---|
| [nateherkai/scroll-craft](https://github.com/nateherkai/scroll-craft) | MIT | Page grammar and scroll engine: acts with a lerped playhead (0.18), a pinned Houses act, a lateral `pan` lookbook, kinetic preface words, `reveal` clip-path wipes, `count` figures (cubic ease-out, 1.4s, once), and its taste floor (two families, 4px scale, `cubic-bezier(0.23,1,0.32,1)`). |
| [iart-ai/motion-skills](https://github.com/iart-ai/motion-skills) | MIT | Easing and spring vocabulary from `animation-principles/references/easing-curves.md`: easeOutExpo for entrances, easeInOutCubic for exits, spring `{stiffness:300, damping:30}` for icons and the drawer. |
| [rvanwijnen/spectral.js](https://github.com/rvanwijnen/spectral.js) | MIT | Runtime Kubelka-Munk pigment mixing (`spectral.mix`): the Houses ground, accent and accent-ink are re-mixed every frame from paper, ink and the two neighbouring house pigments; the hero atmosphere bar and the nav swatch show the live mix; ledger rows are inked as pigment 72% + ink 28%. |
| [kepano/flexoki](https://github.com/kepano/flexoki) | MIT | Every colour token: paper #FFFCF0, base-50 #F2F0E5, black #100F0F, base-600 #6F6E69; pigments blue-600 (Uppercut Labs), magenta-600 (Lil Gohan), orange-600 (Gohan FGC). |
| [github/mona-sans](https://github.com/github/mona-sans) | OFL-1.1 | Display and text face, using its width axis (125% for display, 100% for text) and italic for emphasis. |
| [subframe7536/maple-font](https://github.com/subframe7536/maple-font) | OFL-1.1 | Maple Mono for index numbers, labels, timestamps and the figure ledger. |
| [guillermolg00/morphicons](https://github.com/guillermolg00/morphicons) | MIT | `createMorph` spring morphs: menu ↔ close, the dossier glyph (code → audio lines → mic as the house changes), tab plus ↔ minus, close-button plus → X, scroll cue arrow → chevrons. |
| [megh-bari/pattern-craft](https://github.com/megh-bari/pattern-craft) | MIT | "Top Fade Grid" pattern, re-inked in Flexoki, behind the Houses stage and the Index. |
| [DavidHDev/canvas-ui](https://github.com/DavidHDev/canvas-ui) / [MengTo/threeui](https://github.com/MengTo/threeui) | MIT + Commons Clause / MIT | Concept only: real HTML with a WebGL surface beneath it. The hero light-plane shader (`src/gl.js`) is original code; no component source was copied (Canvas UI's Commons Clause forbids redistribution). |
| [educlopez/smoothui](https://github.com/educlopez/smoothui) | MIT | Drawer pattern only (it is React + Motion); the dossier drawer is a vanilla build on `motion`'s spring `animate`. |

## Develop

```
npm install
npm run dev
npm run build   # → dist/
WRANGLER_CACHE_DIR=/tmp/wrangler-cache npx wrangler pages deploy dist --project-name three-houses-v2 --branch main
```

`qa/shoot.cjs` captures desktop (1440×900) and mobile (390×844) states and reports console errors, failed requests and broken images.

Photographs are Devin's own; figures and copy are carried over from v1.
