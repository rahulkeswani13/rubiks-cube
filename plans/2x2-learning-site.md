# Interactive 2×2 Cube Learning Site

> Launch work follows [cube-site-upgrade.md](cube-site-upgrade.md). Where the two files disagree, that file wins.

## Outcome and boundaries

Build a public, beginner-friendly website where someone with no cubing knowledge learns to solve a 2×2 Rubik's Cube on a virtual cube, then completes a fresh scramble without lesson-specific help. Success means an independent solve, not merely finishing guided screens.

This is a focused puzzle workbench, not a game or business. No Jev, AI, probabilities, scores, streaks, account, analytics, physical-cube tracking, 3×3 lessons, or custom cube renderer. Use the published `cubing.js` package as-is; do not modify or fork it.

## Learner experience

- The first viewport shows a large interactive 3D 2×2 cube, one clear current objective, and turn/undo controls. There is no marketing hero before the activity.
- Learners may freely turn any legal face. Direct turns on the cube are enabled only if `cubing.js` exposes each completed turn reliably to the lesson state; labeled on-screen controls remain available regardless. Dragging/orbiting changes the view, not the logical cube state. Provide zoom in/out and reset-view controls through the library's camera settings.
- Present short predict-then-try exercises before introducing notation or a repeatable move sequence. Explain what a move did to corner pieces. Do not copy another tutorial's wording or artwork.
- Correct goal completion is recognized automatically. Exploratory moves are never labeled wrong or blocked. Hints appear only when requested: (1) concept clue, (2) target corner and destination, (3) an applicable worked example in a separate `cubing.js` viewer. A worked example must not be presented as the exact next move unless the current state matches its preverified case; otherwise offer undo or restart from the lesson checkpoint.
- Lessons remain browsable in any order. Save completed lesson IDs and the last-opened lesson in local storage. No account or cross-device sync.

## Course and deterministic rules

Use original explanations of a consistent layer-by-layer beginner method:

1. **Meet the cube.** Identify corners and their three colors; orbit the cube; predict and try quarter-turns, inverse turns, and undo. Teach notation only after the physical movement is clear.
2. **Build the white layer.** Place one white corner, then the other three so the side colors match too. Demonstrate the four-move right-hand trigger `R U R' U'` and why repeating it moves a corner. A solid white face alone does not pass.
3. **Position the yellow corners.** Keep the white layer solved; recognize which upper corners belong in which slots, regardless of their twist. Teach the corner-cycle sequence `U R U' L' U R' U' L` through an animated example.
4. **Orient the yellow corners.** Explain the difference between a corner's slot and its orientation. Teach the repeated corner-twist trigger `R' D' R D`, turning only the instructed layer to bring the next unsolved corner into the working position. Explain that the white layer can appear disrupted during this stage; do not judge its completion from an intermediate turn. Check the full cube after the final corner and layer alignment.
5. **Independent solve.** Generate a fresh legal 2×2 scramble. Hide lesson-specific hints and demonstrations during the attempt; keep a basic notation reference, orbit, zoom, turn, undo, and restart available. The learner may end the attempt to review help. Completion requires the entire cube solved, regardless of viewing angle.

Lesson data contains an ID, starting setup, objective, completion predicate, original instruction copy, hint tiers, and preverified demonstration cases. Evaluate predicates from the actual corner permutation/orientation after each settled move, not from the number of scripted moves performed. Treat cube orientation consistently: the camera may orbit freely, and solved/phase checks must compare relative piece colors rather than assume a visible front face. If earlier work is disturbed, state which lesson condition is no longer met without forcing a reset.

## Implementation

- Build a static React + TypeScript website with `cubing.js` for the 2×2 puzzle, moves, patterns, and 3D rendering. Keep its version pinned. Isolate any experimental `cubing.js` state-listener or move-input API in one adapter so a package upgrade has a small verification surface.
- The adapter owns the `TwistyPlayer`, exposes the settled cube pattern and move history to the lesson engine, and handles turn, undo, lesson setup, replay, camera controls, and reset. The lesson engine is pure deterministic code; it does not call a model or network API.
- Use a compact turn tray covering all six faces and clockwise, counterclockwise, and half turns, with clear accessible labels. Use a second, read-only `TwistyPlayer` for demonstrations so replay never changes the learner's active cube.
- Keep the interface responsive and keyboard-operable, with visible focus, readable instructions, reduced-motion support, and text equivalents for color-coded cues. Keep the cube prominent on mobile without horizontal scrolling.
- Publish the finished static site publicly. The GitHub repository may remain private; publication must not expose secrets or require server-side credentials.

## Verification and acceptance

- Unit-check lesson predicates against solved, scrambled, and near-miss states: especially a white face with mismatched side colors, correctly positioned but twisted yellow corners, and a visually rotated solved cube.
- Test that arbitrary legal turns, direct-turn input when enabled, button turns, undo, reset, demonstration replay, zoom, and lesson switching keep the rendered cube and lesson state synchronized.
- Walk through all five stages on desktop and mobile, then complete a fresh scramble without hints. Confirm that ending the attempt restores access to lesson help without falsely recording an unaided solve.
- Reload mid-course and verify only the agreed local progress persists. Check keyboard navigation, touch targets, screen-reader labels, reduced motion, and no blocking browser errors.
- Before publication, verify the production build and hosted site. Do not call the site complete until a real beginner can finish the independent challenge through the deployed experience.

## References

- [`cubing.js` 2×2 and viewer configuration](https://js.cubing.net/cubing/api/interfaces/twisty.TwistyPlayerConfig.html)
- [`cubing.js` pattern operations](https://js.cubing.net/cubing/api/classes/kpuzzle.KPattern.html)
- [J Perm's beginner 2×2 progression](https://jperm.net/2x2) — pedagogical reference only; write original content and create original demonstrations.
