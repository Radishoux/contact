# Contact

A static React + TypeScript web app for running the word game Contact at a table
or in a voice call.

## Features

- Player setup with a selected defender.
- Hidden defender word and visible prefix.
- Clue submission with private clue words.
- Contact guesses with private words.
- Used-word tracking for the round.
- Challenge resolution that advances the prefix or declares a winner.
- Local browser persistence so a round can be paused and resumed.
- GitHub Pages deployment through GitHub Actions.

## Development

```bash
bun install
bun run dev
```

## Build

```bash
bun run build
```

## GitHub Pages

The Vite base path is set to `/contact/`, so the app is ready for a GitHub repo
named `contact`.

After pushing to GitHub, enable Pages with:

1. Repository settings.
2. Pages.
3. Source: GitHub Actions.

Every push to `main` will build and deploy the site.
