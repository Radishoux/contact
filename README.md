# Contact

A small web app for playing **Contact**, the word game where everyone teams up
to crack the defender's secret word through clever clues, contacts, and
challenges.

The app is built with **React**, **TypeScript**, **Vite**, and **Bun**, and is
hosted as a static site on GitHub Pages.

## Play Online

Once deployed, the game is available at:

https://radishoux.github.io/contact/

## What the App Does

Contact is usually played with no equipment. This app keeps the table organized
without taking over the social part of the game.

- Add or remove players.
- Pick a defender for the round.
- Store the defender's secret word privately.
- Show the current revealed prefix.
- Add public clues with private clue words.
- Let other players privately declare contact.
- Resolve challenges automatically.
- Lock contacts once a challenge is called.
- Add extra clue details when nobody contacts yet.
- Track used clue words so they cannot be reused.
- Detect when a clue reveals the defender's word and names the winner.
- Keep a short history of recent round winners.
- Save the current game in the browser so you can pause and resume.

## How Contact Works

One player is the defender and secretly chooses a word. The defender reveals the
first letter. Everyone else gives clues for other words that start with that
same prefix.

If another player thinks they know a clue word, they declare contact. The
defender then has a chance to guess the clue word. If the defender cannot guess
it, the clue giver and contacted players reveal their words.

If at least one contact matches the clue giver's word, the defender reveals one
more letter. If the clue word is the defender's secret word, the clue giver wins
and becomes the next defender.

## Local Development

Install dependencies:

```bash
bun install
```

Start the development server:

```bash
bun run dev
```

Build the static site:

```bash
bun run build
```

Preview the production build:

```bash
bun run preview
```

## Deployment

The app is configured for a GitHub repository named `contact`.

- Vite uses `base: "/contact/"`.
- GitHub Actions builds the app with Bun.
- GitHub Pages serves the generated `dist` artifact.

Every push to `main` triggers a new deployment.
