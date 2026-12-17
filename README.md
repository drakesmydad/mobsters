# Mobsters

A solo mobile web recreation of the 2008–2009 Playdom game. Portrait, touch-first, saved in `localStorage` under `mobsters.v1`.

You start with $2,000 and one of four classes (Nightowl, Soldato, Mogul, Renegade). Run the 2009 jobs, arm a crew, buy turf, fight rivals, launder cash, and get stitched when you drop under 20 HP. Crew comes from recruits, missions, and properties — no friends list required. Timers default to a fast solo pace, with Classic 2008 in Settings.

## Scripts

```bash
npm install
npm test
npm run dev
npm run build
npm run preview
```

`base` is `./`, so the production build works at `https://drakesmydad.github.io/mobsters/`. Pushes to `main` deploy via GitHub Pages (`.github/workflows/deploy.yml`).

See `DESIGN.md` for the loop and the cut list, and `CREDITS.md` for the original-art note.
