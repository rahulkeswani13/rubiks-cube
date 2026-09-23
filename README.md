# Cube workbench

A beginner learns a 2×2 or a 3×3 on a virtual cube, then solves a fresh scramble without lesson hints. Each size keeps its own progress in the browser. There is no account.

Drag the cube to orbit it. Face turns, undo, zoom, and restart are on the page. Lessons can be opened in any order. Hints stay hidden until you ask. The last lesson hides them for a real scramble.

The cube, the turns, and the 3D view come from [cubing.js](https://js.cubing.net/).

## 2×2

1. Meet the cube
2. Build the white layer
3. Position the yellow corners
4. Orient the yellow corners
5. Independent solve

## 3×3

1. Meet the cube
2. White cross
3. White corners
4. Middle layer
5. Yellow cross
6. Yellow edges
7. Yellow corners
8. Twist corners
9. Independent solve

## Run it

```sh
npm install
npm run dev
```

`npm test` checks the lesson rules. `npm run build` writes the static site to `dist`.
