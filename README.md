# Cube workbench

Learn a 2×2 or a 3×3 on the cube itself, then time a fresh scramble. Every step checks the virtual cube. There is no video to pause, and there is no account. Progress stays in this browser.

![Learn page, on the white cross](docs/screenshot.png)

What is different here:

- Lessons play out on the cube, not in a video. Hints stay hidden until you ask.
- Swipes, the keyboard, and the turn pad all turn the same cube.
- The last 3×3 lesson offers a reference-assisted full solve before an independent attempt. Solve mode times you and keeps best and average of 5 in the browser.

The cube, the turns, and the 3D view come from [cubing.js](https://js.cubing.net/) (`cubing@0.63.6`, MPL-2.0 OR GPL-3.0-or-later). This site depends on that package unmodified and does not relicense it. The rest of this repository is MIT. See [LICENSE](LICENSE).

## Run it

```sh
npm install
npm run dev
```

`npm test` checks the lesson rules, the timer, and the stats. `npm run lint` checks the source. `npm run build` writes the static site to `dist`.

Optional env vars, also set on the host:

- `VITE_APP_NAME` — the wordmark. Defaults to `Cube workbench`.
- `VITE_SITE_URL` — the public origin, used for links and the share image. After you set it, run `npm run og` to refresh `public/og.png`.

## Deploy

On Vercel, import this repo and choose the Vite framework. Set `VITE_APP_NAME` and `VITE_SITE_URL`, then deploy. The build command is `npm run build` and the output directory is `dist`.

## Roadmap

- A Bluetooth smart cube, through `cubing/bluetooth`.
- More puzzles, still on the same table.

Not planned: accounts, sync, leaderboards, or a backend.
