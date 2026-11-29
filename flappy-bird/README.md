# Little Bird, Big Sky

A small Flappy Bird-style game built with React and Vite. The game is drawn
with the Canvas API, so it does not need extra image or game-engine packages.
The layout fits the browser window without page scrolling and scales the game
to suit the available space.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite to play.

## Controls

- Press **Space** or **Up Arrow** to flap.
- Click or tap the playfield to flap.
- Press **P** or use the pause button to pause and resume.
- Your best score, theme, and background-motion setting are saved in this browser.

## Other commands

- `npm run lint` checks the source code.
- `npm run build` creates a production build in `dist`.
- `npm run preview` serves the production build locally.

## Host on GitHub Pages

The GitHub Actions workflow builds and deploys the game whenever app files are
updated on `main`. Once the first deployment succeeds, play at:

<https://niksalunke.github.io/test_flappy_bird_vibe_coding/>

GitHub Pages is free for public repositories within GitHub's usage limits.
