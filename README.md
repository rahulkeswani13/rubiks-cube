# Rubik’s Cube Workbench

Learn to solve a 2×2 or 3×3 on an interactive cube, then time yourself on a fresh scramble. The workbench is free and saves lesson progress and solve history in your browser.

[Open the live workbench](https://rubiks-cube-sable.vercel.app/)

## Learn

Follow guided lessons that check the cube as you turn it. The 3×3 course teaches the daisy before the white cross and ends with a reference-assisted full solve and an independent attempt. Concept, target, and example hints stay hidden until you ask for them.

Turn the cube with swipes, keyboard shortcuts, or the on-screen turn pad. In Learn mode, you can also rotate or flip the whole cube to follow the lesson from a different angle.

![The 2×2 Meet the cube lesson with a virtual cube and turn controls](docs/meet-2x2.png)

*Meet the 2×2 and learn how its corner stickers move together.*

![The 3×3 White Cross lesson with white petals around the yellow center](docs/screenshot.png)

*Match the white petals to their side centers to build the 3×3 white cross.*

![The Yellow Cross lesson with dot, L, and line diagrams](docs/yellow-cross.png)

*Use the diagrams to recognize and orient dot, L, and line patterns.*

![A scrambled 3×3 beside the expanded full-solve reference](docs/full-solve.png)

*Open the stage-by-stage reference without changing the practice scramble.*

## Solve

Practice on fresh 2×2 or 3×3 scrambles. Optional inspection gives you time to plan. The timer starts on your first move and stops when the cube is solved. The workbench tracks your best time and average of five for each cube size.

![A scrambled 3×3 with the timer, inspection button, and timing statistics](docs/solve.png)

*Time a fresh scramble and track your best time and average of five.*

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Run `npm test` for unit tests, `npm run lint` for lint checks, and `npm run build` for the production build in `dist`.

`VITE_APP_NAME` sets the app wordmark and defaults to `Rubik’s Cube Workbench`. `VITE_SITE_URL` sets the public origin used by site links and the share image. To regenerate `public/og.png`, build the site and run `npm run og` with Chrome installed.

## Deploy

Import the repository as a Vite project on Vercel. Use `npm run build` as the build command and `dist` as the output directory. Set `VITE_SITE_URL` to the production URL and `VITE_APP_NAME` to your preferred wordmark.

## License

The workbench is built with React, TypeScript, and Vite. The cube, turn engine, and 3D view use the unmodified [cubing.js](https://js.cubing.net/) package (`cubing@0.63.6`, MPL-2.0 OR GPL-3.0-or-later). This repository’s own code is MIT-licensed. See [LICENSE](LICENSE).

## Roadmap

- Bluetooth smart-cube support through `cubing/bluetooth`.
- More puzzles on the same workbench.
