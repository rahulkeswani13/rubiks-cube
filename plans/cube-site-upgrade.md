
# Cube site: 10/10 upgrade plan

This plan is for an implementing agent with no prior context. Read it end to end before coding. Every decision below was confirmed with the owner; do not reopen them. Where a step says "verify", do the check before building on it.

Build in this order: **A, B, C, F, D, E, G, H**. Section numbers follow topics. Do not start D or E before F. After each phase, `npm test`, `npm run lint`, and `npm run build` must pass.

This plan supersedes [2x2-learning-site.md](2x2-learning-site.md) wherever they disagree. That file is the original course spec. It rules out scores, analytics, and 3×3 lessons. Those limits are lifted here: both sizes ship, Solve keeps personal stats in the browser, and Vercel Web Analytics is on. Accounts, sign-in, leaderboards, and a backend stay out (section 13).

## 0. Current state (read these files first)

- Stack: Vite 8 + React 19 + TypeScript, `cubing@0.63.6` pinned (bundles `three@0.170.0`), Vitest. Static site, no backend.
- [src/App.tsx](../src/App.tsx): one ~500-line component that holds all state (lesson, hints, attempt, theme, size) with many `useEffect`s. It will be split up (section 3).
- [src/cube/adapter.ts](../src/cube/adapter.ts): owns the learner `TwistyPlayer`. It reports a "settled" cube pattern, move history (`moveLog`), camera-moved, and undo count. All experimental cubing.js calls must stay in `src/cube/`.
- [src/engine/predicates.ts](../src/engine/predicates.ts): pure, orientation-independent stage checks (`evaluatePhases`) for 2x2 and 3x3. This is the core asset; reuse it everywhere.
- [src/lessons.ts](../src/lessons.ts) (2x2, 5 lessons) and [src/lessons-3x3.ts](../src/lessons-3x3.ts) (3x3, 9 lessons): lesson data (setupAlg, objective, instruction, hints, demo, preserve, complete).
- [src/engine/progress.ts](../src/engine/progress.ts): localStorage progress. Keys `pocket-cube-workbench-v2` (2x2) and `cube-workbench-3x3-v1` (3x3). Keep them readable (no data loss for existing users).
- [src/styles.css](../src/styles.css): felt-mat look. Tokens `--mat`, `--paper`, `--ink`, `--face-*`. Fonts: Barlow Condensed (display), Atkinson Hyperlegible (body), IBM Plex Mono (notation).
- [vite.config.ts](../vite.config.ts): `base: "./"`. This must become `"/"` once nested routes exist.
- Known bug: in the 2×2 "Build the white layer" lesson, hint 3 does not show the example viewer. The button renders. The lesson setup is `R U F R2 U' F'`, the demo setup is `R'`, so `demoMatchesCurrent` is false and [src/App.tsx](../src/App.tsx) shows the "different case" note instead of `DemoCube`.

## 1. Confirmed decisions

- **Structure:** two sections.
  - **Learn:** lessons, hints, no timer. The final independent solve stays untimed and ends in a shareable "graduation" card showing move count only.
  - **Solve:** a fresh scramble with a timer, move count, stats, and a share card.
  - Each section has a 2x2/3x3 picker, and every page has its own URL.
- **First visit:** a chooser overlaid on the live mat. There is no marketing page. Returning visitors go straight to their last page.
- **Visual:** keep the green felt card-table look and raise its quality. This is a refinement, not a redesign.
- **Input:**
  - A custom swipe-to-turn layer on the cube. Dragging on the empty mat orbits the view.
  - A compact turn pad pinned to the bottom on phones.
  - Keyboard: a face letter turns clockwise, Shift turns counterclockwise, `Z`/Cmd+Z undoes, Space starts a new case or scramble.
  - 3x3 middle-slice swipes are allowed (M/E/S).
- **Learn aids:** a "New case" button (random valid case per lesson), dimming of irrelevant stickers, live progress counts, and a move-sequence strip.
- **Lesson text:** rewrite it tighter (one-line goal, 2–4 short steps, a collapsible "Why this works"), keeping every existing idea.
- **Celebrations:** a quiet stamp plus a "Next lesson" button when a lesson is finished. One bigger moment for the graduation solve and for a Solve personal best. Everything respects reduced motion.
- **Solve details:**
  - The timer starts on the first turn.
  - Move count is the length of the move log. Each executed turn, including a half turn, counts as one. Undo removes one entry. Do not cancel inverse pairs (`R U U'` stays three moves until the learner undoes).
  - Stats: best time, a recent list, and an average of 5 (WCA rules).
  - Optional 15-second inspection, off by default.
  - Best times are kept per size in localStorage.
- **Sticker colors:** recolor the cubing.js stickers at runtime to the site palette. Keep this isolated in `src/cube/`, and fall back to the default colors if the patch finds nothing.
- **Shipping:**
  - Vercel Hobby, with the repo made public.
  - Vercel Web Analytics, cookie-free.
  - The name is a placeholder held in one constant (the owner will choose it).
  - Smart-cube (Bluetooth) support goes in the README roadmap only.
- **QA:**
  - Vitest unit tests.
  - Playwright browser tests, screenshot comparisons, and axe accessibility checks.
  - Lighthouse CI budgets.
  - All of it runs in GitHub Actions (free for public repos).

## 2. Metric targets (the definition of 10/10)

Each metric has acceptance criteria. The work is not done until every one is met.

- **Code quality:**
  - `App.tsx` is no more than 80 lines.
  - Lesson and timer state live in pure reducers with tests.
  - ESLint (typescript-eslint and react-hooks) passes with 0 warnings; `tsc -b` passes in strict mode.
  - Engine and solve modules have at least 90% line coverage.
- **Cube logic correctness:**
  - The 2x2 demo bug is fixed.
  - Every generated practice case passes its lesson's preserve/target checks, tested across 200 seeds per lesson.
  - The swipe geometry is unit-tested with known cases.
  - Timer and average-of-5 match WCA rules in tests.
- **Accessibility:**
  - Zero axe violations on every route in both themes.
  - All actions work by keyboard, focus is visible, targets are at least 44px on touch screens, and nothing depends on hover.
  - A live region announces turns, progress, and completion.
  - Route changes focus the page heading.
  - Reduced-motion and forced-colors modes are supported.
  - Everything works at 200% zoom.
- **Teaching content:**
  - Every lesson has a goal, steps, a "why" section, a sequence (where one applies), a focus mask, a progress counter, and a case generator.
  - The text covers every situation a random case can produce (for example, a flipped middle edge stuck in its slot, or no yellow corners in the right place).
- **Visual design:**
  - One coherent felt/paper/ink system driven by tokens.
  - Sticker colors match the palette.
  - No empty gaps, and hint text has proper spacing.
  - The screenshot set (section 11) is reviewed and approved.
- **Performance:**
  - Lighthouse (mobile, on the preview deploy): Performance at least 90; Accessibility, Best Practices, and SEO all 100.
  - LCP under 2.5s, CLS under 0.02, TBT under 200ms.
  - The app shell, before the dynamically imported viewer chunk and the scramble chunk, is 180 KB gzipped or less. The viewer chunk (cubing.js and three) is separate and is not part of that 180 KB. Welcome, Learn, and Solve all load it.
- **Desktop usability:** at 1280x720 and 1440x900, the cube, the goal, and the turn controls are all visible without scrolling.
- **Mobile usability:**
  - At 360x640, 390x844, and 430x932, the goal line, the cube, and the turn pad are visible at the same time.
  - Landscape (844x390) uses two columns.
- **Originality:** the three differentiators are visible in the first 30 seconds of Learn: the site checks your real cube, dims the pieces that matter to the lesson, and shows live progress.
- **Ready to share:**
  - OG/Twitter card metadata, favicon set, and manifest are in place.
  - The graduation and Solve share cards work on mobile (share sheet) and desktop (post, copy, or download).
  - The site is deployed on Vercel with analytics.
  - README, LICENSE, and credits are written.

## 3. Target architecture

```mermaid
flowchart TD
  main[main.tsx] --> AppShell[app/App.tsx]
  AppShell --> Router[app/router.ts]
  Router --> Welcome[pages/Welcome.tsx]
  Router --> LearnPage[pages/LearnPage.tsx]
  Router --> SolvePage[pages/SolvePage.tsx]
  LearnPage --> CubeStage[ui/CubeStage.tsx]
  SolvePage --> CubeStage
  CubeStage --> useCube[cube/useCube.ts]
  useCube --> Adapter[cube/adapter.ts]
  Adapter --> Palette[cube/stickerColors.ts]
  Adapter --> Masks[cube/masks.ts]
  CubeStage --> Gestures[cube/useGestures.ts]
  Gestures --> Geometry[cube/gestures.ts pure]
  CubeStage --> Keyboard[cube/keyboard.ts]
  LearnPage --> Session[learn/useLessonSession.ts reducer]
  Session --> Predicates[engine/predicates.ts]
  Session --> Counts[engine/counts.ts]
  Session --> Sequence[engine/sequence.ts]
  Session --> Cases[engine/cases.ts]
  SolvePage --> Timer[solve/timer.ts reducer]
  SolvePage --> Stats[solve/stats.ts]
  SolvePage --> Share[share/card.ts and share/share.ts]
  LearnPage --> Share
```

File layout: create new files and split the existing ones as needed.
- `src/brand.ts`: `APP_NAME`, `TAGLINE`, and `SITE_URL`, read from `import.meta.env.VITE_APP_NAME` / `VITE_SITE_URL`, with the fallbacks `"Rubik’s Cube Workbench"` and `""`. Nothing else may hard-code the name.
- `src/app/router.ts`: a tiny History API router (no dependency). Routes:
  - `/`: Welcome for first-time visitors. Returning visitors are redirected to the route stored under the localStorage key `cube-last-route-v1`.
  - `/learn/:size/:lessonId?`: `size` is `2x2` or `3x3`. A missing or unknown lesson falls back to the stored last lesson, then the first lesson.
  - `/solve/:size`
  - Anything else goes to `/`.
  - Expose `useRoute()` and `navigate(path, {replace})`, listen to `popstate`, and set `document.title` per route. On a route change, move focus to the page `h1`, which has `tabIndex=-1`.
  - Every `navigate()` to a path other than `/` writes that path to `cube-last-route-v1`. Never write `/`. Welcome reads the key and redirects; it does not invent a default beyond the rules above.
- `src/styles/`: split `styles.css` into `tokens.css`, `base.css`, `layout.css`, and `components.css`, imported in that order.
- `vercel.json`:
  - A rewrite from `/(.*)` to `/index.html`, with filesystem routes first.
  - Headers: `Cache-Control: public, max-age=31536000, immutable` for `/assets/(.*)`.
- `vite.config.ts`:
  - Set `base: "/"`.
  - Replace the deprecated `optimizeDeps.esbuildOptions` with `optimizeDeps.rolldownOptions` or remove it, then confirm the dev server still works with cubing.js workers.
  - Load the cube viewer through `import()` so cubing.js and `three` land in their own chunk. Load `cubing/scramble` through a second `import()` (section 8). The shell must not statically import either.

## 4. Phase A: Fixes and foundations (do first)

1. **Fix the demo example logic for all lessons.**
   - The Example hint always plays its own sample case in the separate `DemoCube`, labeled "Sample case, not your cube".
   - When `demoMatchesCurrent` is true, show the label "This matches your cube: these are your next moves" instead.
   - The old "different case" message is removed. This fixes the 2x2 bug by construction.
   - Also give the 2x2 white-layer demo a setup where its alg makes visible progress. Verify the result in a unit test: `setup + alg` has more white corners placed than `setup`, using the new counts in section 7.3.
2. Add ESLint (flat config, `typescript-eslint` strict, `eslint-plugin-react-hooks`) and a `lint` script. Keep the existing code style: double quotes, semicolons, 2 spaces.
3. Add `three@0.170.0` as a direct dependency with the exact version cubing.js resolves. Check with `npm ls three` that only one copy is installed; use it only for `Raycaster`, `Vector2`, `Vector3`, `Box3`, and `Color` types/classes.
4. Add `.env.example` with `VITE_APP_NAME=` and `VITE_SITE_URL=`.
5. Add `@vercel/analytics` and call `inject()` from `main.tsx`, production only. Route changes count as pageviews, and lesson routes act as the learning funnel. Add custom events only if the owner's Vercel plan supports them; otherwise rely on pageviews.
6. Self-host the fonts with `@fontsource/barlow-condensed` (600, 700), `@fontsource/atkinson-hyperlegible` (400, 700, 400 italic), and `@fontsource/ibm-plex-mono` (500, 600), latin subset only.
   - Remove the Google Fonts `<link>`s from [index.html](../index.html).
   - Preload the Barlow Condensed 700 woff2.
   - Keep `font-display: swap`.

## 5. Phase B: Split App and add reducers

- `src/cube/useCube.ts`: a hook that creates and disposes `CubeAdapter` for a host ref and puzzle size.
  - Returns `{ ready, pattern, flags, history, cameraMoved, undoCount, lastMoveAt, api }`.
  - `api` exposes `applyMove`, `undo`, `restart`, `setSetup`, `zoom`, `resetView`, `orbitBy(dLat, dLon)`, `setMask`, and `celebrateSpin`.
  - This replaces the adapter plumbing currently in `App.tsx`.
- `src/learn/useLessonSession.ts`: `useReducer` plus a pure `lessonReducer(state, action)`.
  - State: `lessonId`, `hintTier`, `achieved`, `note`, `attemptOpen`, `meetLatch`, `caseSeed`, `progress`, `justCompleted`.
  - Actions: `OPEN_LESSON`, `SETTLED(flags, history, cameraMoved, undoCount)`, `SHOW_HINT(tier)`, `NEW_CASE(seed)`, `START_ATTEMPT`, `END_ATTEMPT`, `DISMISS_COMPLETE`.
  - Move the existing logic over unchanged: disturbance messages, the Meet latches, completion only when `ready`, and the rule that the independent lesson counts only during an open attempt.
  - Unit-test the reducer (`src/learn/lessonReducer.test.ts`), porting the existing expectations from [src/engine/lessons.test.ts](../src/engine/lessons.test.ts).
- `src/pages/LearnPage.tsx`, `src/pages/SolvePage.tsx`, `src/pages/Welcome.tsx`, and `src/app/App.tsx` (the shell: theme, router outlet, live region, shortcuts dialog).
- Theme logic moves to `src/app/theme.ts`. Keep the `pocket-cube-theme` key and the inline script in `index.html`.

## 6. Phase C: Input (swipe, keyboard, pad)

### 6.1 Adapter additions ([src/cube/adapter.ts](../src/cube/adapter.ts))

- Keep `experimentalMovePressInput: "none"`; the built-in tap is one-directional on touch screens. All turns go through `applyMove(move)`, so `moveLog` stays the single source of history.
- Record `performance.now()` in `applyMove` and include `lastMoveAt` in the settled state. The Solve timer uses this so the final time does not include the animation.
- `async initScene()`: after the player connects, cache these for synchronous use during gestures:
  - `canvas = (await player.experimentalCurrentCanvases())[0]`
  - `camera = await first(await player.experimentalCurrentVantages()).camera()`. The camera object is mutated in place by orbit controls; verify this by logging `camera.position` after an orbit.
  - `puzzleObject = await player.experimentalCurrentThreeJSPuzzleObject(() => scheduleRender)`
- `orbitBy(dLat, dLon)`: set `orbitCoordinatesRequest`, with latitude clamped to ±89. This is used by the arrow keys, and it also counts as `cameraMoved` for the Meet lesson.
- `celebrateSpin()`: animate the camera longitude +360° over 900ms with ease-in-out via `requestAnimationFrame` and `orbitCoordinatesRequest`. Do nothing when reduced motion is on.
- `setMask(mask | null)`: sets `player.experimentalStickeringMaskOrbits` (section 7.2).

### 6.2 Swipe geometry (pure): `src/cube/gestures.ts`

Everything is in puzzle-local coordinates. Convert world points with `puzzleObject.worldToLocal`. Compute `half` from `new Box3().setFromObject(puzzleObject)` in local space, as half the largest extent. Pull out pure functions and test them without the DOM:

- `faceFromPoint(p, half)`: the axis with the largest `|p_i|`, returning `{axis: "x"|"y"|"z", sign: 1|-1}` as the outward normal `n`.
- `chooseDragAxis(n, screenDelta, projectAxis)`:
  - Candidates are the two local axes perpendicular to `n`, in both signs.
  - `projectAxis(axisVec)` returns that axis's direction on screen: project `p` and `p + 0.1*axisVec` to CSS pixels, then take the difference.
  - Pick the candidate with the smallest angle to `screenDelta`.
  - Reject the swipe (return null) if the best angle is over 35°.
- `moveFor(n, d, p, size)`:
  - The rotation axis is `r = n × d`, snapped to a signed unit axis.
  - Layer coordinate `c = p · |r|`, with `u = 2*half/3` for 3x3.
  - On 3x3: `c > u/2` is the positive outer layer, `c < -u/2` the negative outer layer, and anything else the middle slice.
  - On 2x2: `c > 0` is positive and `c < 0` is negative; there are no slices.
  - The physical turn is +90° (right-hand rule) about `r`, which moves `n` toward `d`.
  - Face table (verify in 6.4): +x is R, -x is L, +y is U, -y is D, +z is F, -z is B.
  - Standard (unprimed) notation is -90° about the layer's outward normal `f`. So if `f` points the same way as `r`, the move is primed; if opposite, it is unprimed.
  - Slices: M follows L (normal -x), E follows D (normal -y), S follows F (normal +z). Apply the same rule using those normals.
- Required unit tests (`src/cube/gestures.test.ts`), assuming +z = F and +y = U:
  - Front face, right column, swipe up gives `R`; swipe down gives `R'`.
  - Front face, left column, swipe up gives `L'`.
  - Front face, top row, swipe left gives `U`; swipe right gives `U'`.
  - Top face, front row, swipe right gives `F`.
  - Right face, front column, swipe up gives `F'`.
  - Front face, middle column (3x3), swipe up gives `M'`.
  - 2x2: a middle-ish point on the front face maps to an outer layer, never a slice.
  - A 45° diagonal swipe returns null.

### 6.3 DOM wiring: `src/cube/useGestures.ts`

- Attach a capture-phase `pointerdown` listener to the mat host (the wrapper around `twisty-player`). The capture phase runs before the library's orbit handler.
- Raycast synchronously:
  - Compute normalized device coordinates from `canvas.getBoundingClientRect()`.
  - Call `raycaster.setFromCamera` and `raycaster.intersectObject(puzzleObject, true)`.
  - Filter out hits whose object or any ancestor has `visible === false`; hint stickers are invisible but still raycastable.
- **On a hit:** call `stopPropagation()` and `preventDefault()`, then `setPointerCapture`, and store the start point, `p`, and `n`.
  - On `pointermove`, once the pointer has travelled at least 12 CSS px (16px when `(pointer: coarse)`), run `chooseDragAxis` and `moveFor`, call `applyMove`, and ignore the rest of that gesture.
  - Release on `pointerup` or `pointercancel`.
- **On a miss:** do nothing, so cubing.js orbits the camera as it does today.
- Multi-touch: if a second pointer arrives, cancel the swipe.
- If `initScene` fails (for example, an API change), disable swipes silently in production (log in dev only). The pad and keyboard still work.

### 6.4 Verify the coordinate mapping (Playwright, required)

Write `e2e/gestures.spec.ts`:
- Load `/learn/3x3/meet` with reduced motion.
- Swipe up across the right third of the front face at the default camera. Assert the move log shows `R`, exposed via a `data-last-move` attribute on the mat.
- Repeat with a top-row swipe left, expecting `U`.
- If the mapping is mirrored, fix the face table in `gestures.ts` and update the unit tests.

### 6.5 Keyboard: `src/cube/keyboard.ts`

- A global `keydown` listener, active only on Learn and Solve.
- Ignore the event when focus is inside an input or textarea, or when Alt or Ctrl/Meta is held (Cmd/Ctrl+Z excepted).

Mappings:
- `u d l r f b` turn that face; with Shift, the counterclockwise version.
- `m e s` turn slices, 3x3 only.
- `z` or Cmd/Ctrl+Z undoes.
- There is no half-turn key. Half turns exist only on the desktop turn pad (section 6.6).
- The arrow keys call `orbitBy` (±15°).
- `?` opens the shortcuts dialog.
- `Esc` closes dialogs.
- Space means New case in Learn, or New scramble in Solve when idle or solved. It only fires when `document.activeElement` is the body or the mat, so a focused button still activates normally.

Every turn is announced through the live region ("Right, clockwise"), throttled to at most one announcement per 400ms (the latest wins).

### 6.6 Turn pad: `src/ui/TurnPad.tsx` (replaces `TurnTray`)

- **Desktop/tablet:** a 6-column grid with one column per face: a colored top rule, then clockwise, prime, and half-turn buttons. It sits directly under the mat. Keep the existing `aria-label`s, such as "Right red clockwise".
- **Phone (under 768px):** a fixed bottom bar with safe-area padding (`env(safe-area-inset-bottom)`).
  - 2 rows by 6 columns. Row 1 is clockwise (`U D L R F B`); row 2 is prime. Every target is at least 44x44.
  - There are no half turns on phones (two taps do the same).
  - A grip toggle collapses the pad to a 28px handle for swipe users. The state is saved under `cube-pad-collapsed-v1`.
- The notation explainer moves out of the pad into a "How turns are written" popover (a `?` icon next to the pad) and into the shortcuts dialog.

## 7. Phase D: Learn features

### 7.1 Lesson data model (extend `Lesson` in [src/lessons.ts](../src/lessons.ts))

Add these fields:
- `goal(ctx)`: one line.
- `steps(ctx): string[]`: 2–4 items.
- `why: string`
- `sequences?: {label: string; moves: string[]}[]`
- `focus?: FocusSpec`
- `counter?: CounterId`
- `newCase?: (rng) => string`

Remove `instruction` and `objective` once the text is migrated. `goal` replaces `objective`. Do not keep both fields.

Text rules:
- Sentences of 20 words or fewer, second person, colors named explicitly.
- Define a term before using it.
- No "simply" or "just".
- Keep every idea from the current text.
- Add handling for random-case situations:
  - Middle layer: an edge in its slot but flipped gets popped out with either insert.
  - Yellow cross: dot, L, or line.
  - Yellow edges: if none match, turn the top until two do.
  - Yellow corners: if no corner is in its right slot, run the cycle once from any angle.
  - Twist: the last corner may need its trigger repeated up to 4 times.

Example of the target voice, for the 3x3 middle layer:
- Goal: "Fill the four middle edges. Keep the white layer on the bottom."
- Steps:
  1. "Find a top edge with no yellow on it."
  2. "Turn the top until its front color matches the front center."
  3. "Its top color says where it goes. Right: U R U' R' U' F' U F. Left: U' L' U L U F U' F'."
  4. "An edge stuck in its slot the wrong way? Run either sequence there to pop it out, then repeat step 1."
- Why: "Each sequence lifts the slot's corner out of the way, drops the edge in, and puts the corner back. The white layer breaks for a moment and returns."

### 7.2 Focus masks: `src/cube/masks.ts`

- `FocusSpec = { regular: PieceSet; dim: PieceSet; ignored: PieceSet }`, where a `PieceSet` lists piece identities per orbit (EDGES, CORNERS, CENTERS), matching kpuzzle identities in the solved state. In cubing's 3x3x3 kpuzzle, EDGES 0–3 and CORNERS 0–3 are the U-layer (white) pieces, 4–7 the D-layer (yellow) pieces, and EDGES 8–11 the middle layer. This matches how [src/engine/predicates.ts](../src/engine/predicates.ts) uses them.
- **Verify first:** find out whether the library's masks follow piece identity or slot position.
  - Mask only EDGES piece 0 as regular and everything else as dim, apply `F`, and screenshot.
  - If the highlight moved with the piece, masks follow identity: build the mask once per lesson.
  - If it stayed put, masks follow slot: rebuild the mask on every settle from `pattern.patternData[orbit].pieces` (slot to identity).
  - Hide this behind `buildMask(spec, pattern)` either way.
- Per-lesson focus (3x3):
  - `meet`: none.
  - `white-cross`: white edges and centers regular; everything else dim.
  - `white-corners`: white edges, white corners, and centers regular; the rest dim.
  - `middle-layer`: yellow edges and yellow corners dim; everything else regular.
  - `yellow-cross` and `yellow-edges`: yellow edges regular, yellow corners ignored, first two layers dim.
  - `yellow-corners`: yellow corners regular, the rest dim.
  - `yellow-orient` and `solve`: none.
- Per-lesson focus (2x2):
  - `white-layer`: white corners regular, yellow dim.
  - `yellow-place`: yellow regular, white dim.
  - `yellow-orient` and `solve`: none.
- Add a "Highlight" toggle in the mat toolbar, on by default in Learn, saved under `cube-focus-v1`. Masks never apply in Solve or during an attempt.
- If the 2x2 renderer ignores masks, degrade silently. Record which renderers support masks in a code comment in `masks.ts`.

### 7.3 Progress counts: `src/engine/counts.ts` (pure, tested)

`countFor(lessonId, size, pattern): {done: number; total: 4; label: string} | null`

- For 3x3, use the same home orientation as `evaluate3x3`; export that helper from `predicates.ts`.
  - Cross: white edges home. Label: "White edges placed".
  - Corners: white corners home. Label: "White corners placed".
  - Middle: middle edges home.
  - Yellow cross: yellow edges with yellow facing up.
  - Yellow edges: yellow edges home. Take the maximum over the four U turns for display, and add the subtext "turn the top to line them up" when the maximum is above the current value.
  - Yellow corners: corners in their slot.
  - Twist: yellow corners with orientation 0.
- For 2x2:
  - White layer: for each of the 24 orientations and each of the 4 cyclic U shifts, count indices 0..3 where `pieces[i] === shift[i]` and `orientation[i] === 0`. Take the maximum.
  - Yellow place and orient: as above, evaluated in whichever orientation has the white layer solved.
- UI: four pips plus the label, drawn on the mat's top-left. Below the pips, the muted note "Counts dip in the middle of a sequence. That's normal." appears only for lessons that have sequences.
- Tests cover solved (4/4), the lesson setup states, and one near-miss state per counter.

### 7.4 Sequence strip: `src/engine/sequence.ts` plus `src/ui/SequenceStrip.tsx`

- `matchProgress(history, moves)` returns the largest `k` such that the last `k` history moves equal `moves[0..k)`. Normalize strings by trimming, and accept `2'` as the same as `2`. Also return `reps`, the number of full back-to-back matches at the end of the history.
- UI: chips for each move along the bottom edge of the mat.
  - Completed moves are filled ink, the next move is outlined with a focus-color underline, and the rest are muted.
  - Show "x{reps}" when above 1.
  - If a lesson has two sequences (left/right insert), show a tiny left/right switch.
- It is informational only: never blocking, and never labeling a move "wrong".
- In the Meet lesson, the "Look / You saw" slip takes this spot instead.

### 7.5 Practice cases: `src/engine/cases.ts` plus `src/engine/rng.ts`

- `rng.ts`: a seeded `mulberry32`.
- `generateCase(size, lessonId, seed): string` builds `frame + body`, then validates the result with `evaluatePhases`. It retries up to 50 times and falls back to the lesson's `setupAlg`.
- `frame` keeps each lesson's current orientation convention. 3x3 lesson setups start with `x2`, so yellow is on top and white on the bottom. 2x2 setups are wrapped in `x2 … x2`; keep the same wrapper.
- Generators, randomly composed:
  - 3x3 `white-cross`: a random "daisy" (white edges on the yellow face, white facing up) made by interleaving random `U`/`U'`/`U2` with each of `F2 R2 B2 L2` from solved, plus a random prefix of 0–3 extra `U` turns. Must satisfy: 4 white edges oriented on top, and `whiteCross` false. Also offer a secondary link, "Try from a full scramble", which uses `legalScramble("3x3")`.
  - 3x3 `white-corners`: 3–6 blocks of `{U^k, y^k, (R U R' U')^n}`. Must satisfy: `whiteCross` true, `whiteLayer` false.
  - 3x3 `middle-layer`: 3–6 blocks of `{U^k, y^k, MIDDLE_INSERT, its mirror}`. Must satisfy: `whiteLayer` true, `middleLayer` false.
  - 3x3 `yellow-cross`: `{U^k, "F R U R' U' F'"}` repeated 1–4 times. Must satisfy: `middleLayer` true, `yellowCross` false.
  - 3x3 `yellow-edges`: `{U^k, YELLOW_EDGES}` repeated 1–3 times. Must satisfy: `yellowCross` true, and `yellowEdges` false after every U turn (no case that one top turn would solve).
  - 3x3 `yellow-corners`: `{y^k, YELLOW_CORNERS}` repeated 1–2 times. Must satisfy: `yellowEdges` true, `yellowPlaced` false.
  - 3x3 `yellow-orient`: 1–2 twist pairs `U^i (R' D' R D)x2 U^(j-i) (R' D' R D)x4 U^-j` with `i != j`. Must satisfy: `yellowPlaced` true, `solved` false.
  - 2x2 `white-layer`: `legalScramble("2x2")`.
  - 2x2 `yellow-place`: `{y^k, "U R U' L' U R' U' L"}` repeated 1–2 times.
  - 2x2 `yellow-orient`: twist pairs as for 3x3.
  - `meet` and `solve`: no New case button.
- Tests: for each lesson, 200 seeds, all valid, and at least 20 distinct results.
- UI:
  - A "New case" button in the lesson card header (Space shortcut). It resets hints, notes, and history, like `openLesson`.
  - The first load of a lesson still uses the hand-authored `setupAlg`.
  - Show "Case 3" (a counter) so users know it changed.

### 7.6 Completion and graduation

- **Lesson complete:**
  - A "DONE" rubber stamp appears on the card: `scale(1.25) rotate(-8deg)` to `scale(1) rotate(-6deg)`, 180ms ease-out, in ink on paper.
  - The lesson chip's number fills with felt green.
  - A primary button "Next: {title}" appears. Do not steal focus.
  - The live region says "Lesson complete".
  - With reduced motion there is no animation.
- **Graduation:** the independent solve during an open attempt.
  - Call `celebrateSpin()`.
  - A result sheet slides up (200ms) with "You solved a {2x2|3x3} on your own", the move count, and the buttons Share, Try Solve mode (goes to `/solve/:size`), and Close.
  - Store `graduatedAt` in progress. Show a small "Graduated" badge in the Learn header afterwards.

## 8. Phase E: Solve section

- `src/solve/timer.ts`: a pure reducer.
  - States: `idle` (scramble loaded), `inspecting` (optional), `running`, `solved`, and `dnf`.
  - Events: `SCRAMBLED(scramble)`, `START_INSPECTION(now)`, `MOVE(now)`, `SETTLED(solved, lastMoveAt)`, `GIVE_UP`, `NEW`.
  - The first `MOVE` in `idle` or `inspecting` starts the timer at that move's timestamp.
  - `SETTLED` with solved stops at `lastMoveAt`.
  - Inspection (when enabled) follows WCA: a +2 penalty if the first move comes between 15 and 17 seconds, DNF after 17.
  - While inspecting, the timer face is a countdown from 15. A late start shows +2 on the result. If no move has happened at 17 seconds, record DNF and stop.
  - Orbiting and zooming never count as moves.
- `src/solve/stats.ts`:
  - Storage key `cube-solves-v1-{size}`: an array of `{ms, moves, penalty: 0 | 2000 | "DNF", at, scramble}`, capped at 500 entries.
  - `best` excludes DNFs.
  - `ao5` follows WCA: take the last 5, drop the best and worst, and average the middle 3. A DNF counts as the worst; two or more DNFs make the average DNF.
  - Provide delete-solve and clear-all, the latter with a confirm dialog.
  - Tests cover penalties, the DNF average, and fewer than 5 solves (show "–").
- Scrambles: make `legalScramble` lazy with `await import("cubing/scramble")`, and prefetch it with `requestIdleCallback` when entering Solve or the last Learn lesson.
- Solve layout:
  - The mat is large.
  - A huge timer (IBM Plex Mono 600, `font-variant-numeric: tabular-nums`, `clamp(3rem, 10vw, 6rem)`) above the mat on desktop, and overlaid at the top of the mat on phones.
  - Under the timer: the move count and the scramble text (mono, wraps).
  - Buttons: "New scramble" (Space), "Give up" (while running), and an "Inspection" toggle.
  - The stats card shows best, ao5, and a list of the last 12 solves with penalty controls (+2 or DNF per solve).
  - On a personal best, the stamp reads "BEST" and `celebrateSpin()` runs.
  - The result sheet has Share, New scramble, and Close.

## 9. Phase F: Visual system (refine the felt table)

The design thesis: a cube on a card table under a lamp. The felt mat is the stage, paper index cards hold the words, the ink-black controls are square-edged, and notation is set in mono. Keep the current fonts and the felt/paper/ink palette. If the implementing agent has the `impeccable` skill, run its `adapt` and then `polish` passes against this spec.

Phase F ships layout shells before Phase D fills them. Render the progress-pip row and the sequence-strip slot in this phase, empty. Phase D connects them to counts and sequences. Do not block F on those features.

- **Tokens** (`src/styles/tokens.css`):
  - Spacing scale on a 4px base (`--s-1` = 4px through `--s-8` = 48px).
  - Type scale with `clamp()`: display `clamp(2.2rem, 4vw, 3.2rem)`, h2 `clamp(1.6rem, 2.6vw, 2.15rem)`, body 1.0625rem at line-height 1.5, small 0.9rem.
  - Radius 0 everywhere; keep it square.
  - Shadows: mat `0 18px 30px rgb(0 0 0 / .38)`, card `0 1px 0 rgb(0 0 0 / .08), 0 8px 18px rgb(0 0 0 / .12)`.
  - Motion: `--ease-out: cubic-bezier(.2,.8,.2,1)`; durations 120, 180, and 240ms.
- **Palette:** `src/cube/palette.ts` is the single source of truth. It exports sticker hex values and writes the `--face-*` CSS variables at startup:
  - white `#F5F3EC`
  - yellow `#F6C343`
  - red `#D0343F`
  - orange `#F07C24`
  - green `#34B05F` (must stay distinct from the felt `#12824E`, with the black cube body separating them)
  - blue `#2563C9`
  - Dim color = the sticker color mixed 65% toward `#2B2F2B`.
  - Check all text and background pairs for WCA AA contrast in both themes. Add a unit test using a small contrast function.
- **Sticker patch:** `src/cube/stickerColors.ts` `applyPalette(player)`.
  - Get `await player.experimentalCurrentThreeJSPuzzleObject(scheduleRender)`, then `traverse`.
  - 3x3 renderer (Cube3D): meshes use a shared `MeshBasicMaterial` whose `color` equals `new Color(defaultHex).convertLinearToSRGB()`. Compare against each default hex converted the same way, for both regular and dim colors, and set the palette color converted the same way. Materials are shared, so patch each material once.
  - 2x2 renderer (PG3D): the stickers use a per-vertex `color` attribute of byte triples. Remap every triple matching a default RGB (defaults are in `node_modules/cubing/dist/lib/cubing/puzzle-geometry/index.js`: U `#ffffff`, F `#44ee00`, R `#ff0000`, D `#f4f400`, B `#2266ff`, L `#ff8000`), then set `needsUpdate = true`.
  - Apply to the learner cube and to every `DemoCube`, and re-apply after a puzzle change.
  - If zero materials or vertices matched, log once in dev and leave the defaults.
  - Guard with the pinned version. A unit test asserts that `cubing`'s installed version equals `0.63.6`, so an upgrade forces re-verification.
- **Desktop layout** (1024px and wider):
  - Header row: the wordmark (`APP_NAME` in Barlow Condensed 700) on the left. In the center, a Learn/Solve segmented control styled as ink tabs on the table. On the right, the size segmented control and the theme toggle, labeled "Light table" or "Dark table".
  - The lesson strip is a single row. With 9 lessons on 3x3, use compact chips (number plus short title, ellipsis) with the full title in `title` and `aria-label`. The current chip is paper; completed chips have a filled number.
  - The main area is a two-column grid, `minmax(0, 1.2fr) minmax(20rem, 0.8fr)`, aligned to the top.
  - **Left column:** the mat (height `min(64vh, 36rem)`) with a HUD:
    - Top-left: progress pips.
    - Top-right: the toolbar, as square icon buttons with visible text labels on hover or focus and `aria-label`s: zoom in, zoom out, reset view, highlight toggle, undo, restart.
    - Bottom: the sequence strip.
    - The turn pad goes directly under the mat.
  - **Right column:** the lesson card, sticky at `top: var(--s-4)` with `max-height: calc(100vh - 2rem)` and internal scroll. Contents: kicker, `h2`, goal, a numbered steps list, a "Why this works" disclosure (`<details>`), New case, the hints block (three tier buttons; each revealed hint gets a spaced paragraph with `margin-top: var(--s-3)` and a tier label), and the demo block.
  - No empty gap may appear under the mat. The turn pad fills the left column below it.
- **Phone layout** (under 768px), a "cockpit":
  - The header scrolls away; it is compact, with the wordmark, a Learn/Solve toggle, and an overflow menu for size and theme.
  - A sticky block at the top holds the lesson chip strip (scrolls horizontally, current chip centered), the one-line goal with pips, and the mat at `height: 42svh`.
  - The turn pad is fixed at the bottom.
  - The card content (steps, why, hints, demo) scrolls in between, with `padding-bottom` equal to the pad height.
  - Landscape phones (height under 500px and wider than tall): two columns, the mat on the left at full height, the card on the right, and the pad at the bottom of the right column.
- **Welcome** (`/`, first visit):
  - The live 3x3 sits solved on the mat, idle. A paper card overlays it: h1 "Learn to solve a Rubik's Cube on the cube itself." and the subline "Every step checks your real cube. No video to pause."
  - Three buttons: "Learn the 3×3" (primary), "Start with a 2×2 (quicker)", and "I can solve: time me".
  - A footer line: "Free. No account. Progress stays in your browser."
- **States:**
  - A loading poster: an inline SVG of an isometric cube inside the mat, shown until `ready`, to prevent layout shift.
  - Without WebGL, a paper note "Your browser can't draw the 3D cube. Try another browser." while the lessons stay readable.
  - Stale storage parse errors are already handled; keep that.
- **Forced colors:** give buttons a `1px solid ButtonText` border, and make sure pips and stamps have text equivalents.

## 10. Phase G: Launch readiness

- `index.html`: add `<meta name="theme-color" content="#232722">` and `viewport-fit=cover`. Use Vite HTML env replacement for `%VITE_APP_NAME%` and `%VITE_SITE_URL%` in the following tags:
  - `og:title`, `og:description`, `og:image` (the absolute `%VITE_SITE_URL%/og.png`), `og:url`, `og:type=website`
  - `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`
  - `link rel=canonical`
- `public/`:
  - `favicon.svg` (a tiny 2x2 cube glyph in the palette on felt) and `favicon.ico`, generated from it at 32px.
  - `apple-touch-icon.png` (180px).
  - `site.webmanifest` (name, short_name, theme and background colors, icons at 192 and 512).
  - `og.png` at 1200x630.
- `scripts/make-og.mjs`: a Playwright script that opens the built preview at `/?og=1`. Here `Welcome` renders a special composition: a big solved 3x3 on the felt, the wordmark, the tagline "Learn to solve a Rubik's Cube on the cube itself.", and the URL. It screenshots `public/og.png` at 1200x630. Commit the image.
- **Share cards:** `src/share/card.ts`, pure Canvas 2D with no dependencies.
  - 1200x630, the felt background with the stitched inner border (as in `.mat::after`), and a paper card on the right.
  - The left side has a flat isometric solved cube drawn with paths in palette colors. Draw it; do not screenshot WebGL.
  - Text: Barlow Condensed for the headline, Plex Mono for numbers. Wait for `document.fonts.load(...)` before drawing.
  - Variants:
    - Solve: "3×3 in 1:42.37", "87 moves", "Best 1:38.02 · ao5 1:51.10" when available, date, and `SITE_URL`.
    - Graduation: "I learned to solve a 3×3", "First solve on my own · 143 moves", and `SITE_URL`.
- **Sharing:** `src/share/share.ts`.
  - If `navigator.canShare?.({files:[file]})`, call `navigator.share({files, text, url})`.
  - Otherwise show a small menu:
    - "Post on X": opens `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(SITE_URL)}`.
    - "Copy image": `navigator.clipboard.write([new ClipboardItem({"image/png": blob})])`, hidden when unsupported.
    - "Download PNG".
  - Text templates:
    - Solve: `I solved a 3×3 in 1:42.37 (87 moves) on ${APP_NAME}`
    - Graduation: `I just learned to solve a 3×3 on ${APP_NAME}. It checks every step on the cube itself.`
- **README:** add a screenshot or GIF, what makes the site different, how to run, how to deploy (Vercel: import the repo, framework "Vite", set the env vars), credits (cubing.js, with a link and license note; check cubing.js's license and credit it in a footer link too), and a roadmap (smart-cube Bluetooth via `cubing/bluetooth`, more puzzles).
- **LICENSE:** MIT for this repo's own code. `cubing@0.63.6` is `MPL-2.0 OR GPL-3.0-or-later`. Depend on it unmodified, do not copy its source into the repo, and keep the footer credit. Do not relicense cubing's files.
- **Footer** (small, on every page): "Built with cubing.js · Source on GitHub · Progress stays in your browser."

## 11. Phase H: QA and CI

- Vitest: keep `environment: node` for the engine. Add `jsdom` tests only for the reducers if needed. Coverage via `@vitest/coverage-v8`, with the section 2 thresholds in the config.
- Playwright (`playwright.config.ts`): projects for `chromium-desktop` (1440x900), `chromium-mobile` (Pixel 7), and `webkit-mobile` (iPhone 14). Use `webServer` running `npm run build && npm run preview`. Specs:
  - `e2e/learn.spec.ts`:
    - Welcome leads to Learn 3x3.
    - Complete Meet via orbit (arrow keys), `U`, `Shift+U`, `z`.
    - Open White cross, press New case, and see the case counter change.
    - Hint 3 shows the sample label.
    - Reloading keeps progress.
    - The final lesson: start the attempt, solve by injecting the inverse scramble through keyboard presses, and see the graduation sheet appear.
  - `e2e/solve.spec.ts`: a scramble loads; the first keypress starts the timer; solving via the inverse stops it; stats update; a PB shows the stamp; "Give up" records a DNF.
  - `e2e/gestures.spec.ts`: section 6.4.
  - `e2e/a11y.spec.ts`: `@axe-core/playwright` on `/`, `/learn/2x2`, `/learn/3x3/middle-layer`, and `/solve/3x3`, in both themes, with zero violations.
  - `e2e/visual.spec.ts`: `toHaveScreenshot` for the same routes at desktop, 390x844, and 844x390. Mask the timer digits.
  - A layout assertion test: at 1280x720 and 390x844, the goal element, the mat, and the first turn-pad button are all inside the viewport (`boundingBox` checks).
- Test hooks: expose `data-last-move`, `data-flags` (JSON), and `data-ready` on the mat element. No global window hacks.
- Lighthouse CI (`lighthouserc.json`): run against the local preview with the mobile preset, assert the section 2 budgets, and upload to temporary public storage (free).
- GitHub Actions (`.github/workflows/ci.yml`), on push and PR: `npm ci`, then `lint`, then `tsc -b`, then `vitest --coverage`, then `build`, then `playwright install --with-deps chromium webkit`, then `playwright test`, then `lhci autorun`. Upload the Playwright report as an artifact on failure.
- Manual device pass before launch, on a real iPhone (Safari) and a real Android (Chrome):
  - Swipe accuracy: 20 swipes; there should be no wrong moves, and ambiguous swipes should do nothing.
  - Pad reachability, the share sheet, and landscape.

## 12. Build order and checkpoints

Run `npm test`, `npm run lint`, and `npm run build` after every phase. Do not start a phase until the previous one passes.

1. Phase A (fixes and foundations).
2. Phase B (split and reducers). Checkpoint: behavior is identical and the existing tests are ported.
3. Phase C (input). Checkpoint: gesture unit tests and the section 6.4 e2e mapping pass.
4. Phase F (visual system and layouts). This comes before D and E so new UI lands in the final layout. Checkpoint: screenshot set captured and reviewed.
5. Phase D (Learn features).
6. Phase E (Solve).
7. Phase G (launch).
8. Phase H (full CI green). Then deploy to Vercel preview, run Lighthouse against the preview URL, do the manual device pass, and promote to production.

## 13. Out of scope (do not build)

Accounts, sign-in, sync, backend, Bluetooth smart cubes (README roadmap only), sounds, streaks, daily challenges, leaderboards, other puzzles, i18n, progress export/import, and a service worker for offline use.

- **No sign-in.** Lesson progress stays in `pocket-cube-workbench-v2` and `cube-workbench-3x3-v1`. Solve stats stay in `cube-solves-v1-{size}`. Theme, highlight, turn-pad collapsed state, and last route stay in the browser. Progress is per browser. Clearing site data wipes it. Vercel Web Analytics stays cookie-free and does not identify anyone. "Post on X" opens X's compose screen; this site never asks for credentials.
- **No leaderboards.** A board needs a backend and an identity. Virtual times are trivial to fake: the browser tests in section 11 solve by playing the inverse scramble, and `cubing.js` ships a solver. Solve shows only this browser's best, average of 5, and recent list. The share card is the social surface.
