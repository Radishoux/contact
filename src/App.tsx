import { FormEvent, useEffect, useMemo, useState } from "react";

type Player = {
  id: string;
  name: string;
};

type ContactGuess = {
  playerId: string;
  guess: string;
};

type ClueStatus = "open" | "void" | "success" | "winner";

type Clue = {
  id: string;
  giverId: string;
  text: string;
  word: string;
  contacts: ContactGuess[];
  status: ClueStatus;
  result?: string;
};

type GameState = {
  players: Player[];
  defenderId: string;
  secretWord: string;
  prefixLength: number;
  usedWords: string[];
  clues: Clue[];
  winnerId?: string;
};

const STORAGE_KEY = "contact-game-state";

const defaultPlayers: Player[] = [
  { id: createId(), name: "Defender" },
  { id: createId(), name: "Player 2" },
  { id: createId(), name: "Player 3" },
];

function createId() {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

function normalizeWord(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function titleCase(value: string) {
  return value.trim().replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getInitialState(): GameState {
  return {
    players: defaultPlayers,
    defenderId: defaultPlayers[0].id,
    secretWord: "",
    prefixLength: 1,
    usedWords: [],
    clues: [],
  };
}

function App() {
  const [game, setGame] = useState<GameState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return getInitialState();

    try {
      return JSON.parse(saved) as GameState;
    } catch {
      return getInitialState();
    }
  });
  const [newPlayer, setNewPlayer] = useState("");
  const [setupWord, setSetupWord] = useState("");
  const [clueText, setClueText] = useState("");
  const [clueWord, setClueWord] = useState("");
  const [clueGiverId, setClueGiverId] = useState("");
  const [contactPlayerId, setContactPlayerId] = useState("");
  const [contactGuess, setContactGuess] = useState("");
  const [activeContactClueId, setActiveContactClueId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  }, [game]);

  const defender = game.players.find((player) => player.id === game.defenderId);
  const attackers = game.players.filter((player) => player.id !== game.defenderId);
  const activePrefix = game.secretWord.slice(0, game.prefixLength).toUpperCase();
  const hasRound = game.secretWord.length > 0;
  const openClues = game.clues.filter((clue) => clue.status === "open");
  const activeContactClue = openClues.find(
    (clue) => clue.id === activeContactClueId,
  );
  const contactPlayers = attackers.filter(
    (player) => player.id !== activeContactClue?.giverId,
  );

  const playerNames = useMemo(
    () =>
      new Map(game.players.map((player) => [player.id, player.name] as const)),
    [game.players],
  );

  function addPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newPlayer.trim();
    if (!name) return;

    setGame((current) => ({
      ...current,
      players: [...current.players, { id: createId(), name }],
    }));
    setNewPlayer("");
  }

  function removePlayer(playerId: string) {
    if (game.players.length <= 3) {
      setError("Contact needs at least three players.");
      return;
    }

    setGame((current) => {
      const players = current.players.filter((player) => player.id !== playerId);
      const defenderId =
        current.defenderId === playerId ? players[0].id : current.defenderId;

      return {
        ...current,
        players,
        defenderId,
        clues: current.clues.map((clue) => ({
          ...clue,
          contacts: clue.contacts.filter((contact) => contact.playerId !== playerId),
        })),
      };
    });
  }

  function startRound(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const secretWord = normalizeWord(setupWord);

    if (game.players.length < 3) {
      setError("Add at least three players before starting.");
      return;
    }

    if (!/^[a-z][a-z -]*$/i.test(secretWord)) {
      setError("Use a word or phrase that starts with a letter.");
      return;
    }

    setGame((current) => ({
      ...current,
      secretWord,
      prefixLength: 1,
      usedWords: [],
      clues: [],
      winnerId: undefined,
    }));
    setSetupWord("");
    setError("");
  }

  function addClue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = clueText.trim();
    const word = normalizeWord(clueWord);

    if (!hasRound) {
      setError("Start a round before adding clues.");
      return;
    }

    if (!clueGiverId) {
      setError("Choose who is giving the clue.");
      return;
    }

    if (!text || !word) {
      setError("Add both the public clue and the private answer word.");
      return;
    }

    if (!word.startsWith(game.secretWord.slice(0, game.prefixLength))) {
      setError(`The clue word must start with ${activePrefix}.`);
      return;
    }

    if (game.usedWords.includes(word)) {
      setError("That clue word has already been used this round.");
      return;
    }

    setGame((current) => ({
      ...current,
      usedWords: [...current.usedWords, word],
      clues: [
        {
          id: createId(),
          giverId: clueGiverId,
          text,
          word,
          contacts: [],
          status: "open",
        },
        ...current.clues,
      ],
    }));
    setClueText("");
    setClueWord("");
    setError("");
  }

  function addContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const guess = normalizeWord(contactGuess);

    if (!activeContactClueId || !contactPlayerId || !guess) {
      setError("Choose a clue, a player, and the contact word.");
      return;
    }

    const clue = game.clues.find((candidate) => candidate.id === activeContactClueId);
    if (clue?.giverId === contactPlayerId) {
      setError("The clue giver cannot contact their own clue.");
      return;
    }

    setGame((current) => ({
      ...current,
      clues: current.clues.map((clue) => {
        if (clue.id !== activeContactClueId) return clue;
        if (clue.contacts.some((contact) => contact.playerId === contactPlayerId)) {
          return clue;
        }

        return {
          ...clue,
          contacts: [...clue.contacts, { playerId: contactPlayerId, guess }],
        };
      }),
    }));
    setContactGuess("");
    setError("");
  }

  function defenderSolved(clueId: string) {
    setGame((current) => ({
      ...current,
      clues: current.clues.map((clue) =>
        clue.id === clueId
          ? {
              ...clue,
              status: "void",
              result: "The defender guessed the clue word. Nothing changes.",
            }
          : clue,
      ),
    }));
  }

  function resolveChallenge(clueId: string) {
    setGame((current) => {
      const clue = current.clues.find((candidate) => candidate.id === clueId);
      if (!clue || clue.contacts.length === 0) return current;

      const secretWord = normalizeWord(current.secretWord);
      const matchingContact = clue.contacts.find(
        (contact) => normalizeWord(contact.guess) === clue.word,
      );
      const isWinningWord = clue.word === secretWord;
      const nextPrefixLength = Math.min(
        current.prefixLength + 1,
        current.secretWord.length,
      );

      return {
        ...current,
        prefixLength:
          matchingContact || isWinningWord
            ? nextPrefixLength
            : current.prefixLength,
        winnerId: isWinningWord ? clue.giverId : current.winnerId,
        clues: current.clues.map((candidate) => {
          if (candidate.id !== clueId) return candidate;

          if (isWinningWord) {
            return {
              ...candidate,
              status: "winner",
              result: `${playerNames.get(clue.giverId)} revealed the defender's word and wins the round.`,
            };
          }

          if (matchingContact) {
            return {
              ...candidate,
              status: "success",
              result: `${playerNames.get(matchingContact.playerId)} matched "${titleCase(clue.word)}". Reveal the next letter.`,
            };
          }

          return {
            ...candidate,
            status: "void",
            result: "No contact matched the clue giver. Nothing changes.",
          };
        }),
      };
    });
  }

  function resetRound(nextDefenderId?: string) {
    setGame((current) => ({
      ...current,
      defenderId: nextDefenderId ?? current.winnerId ?? current.defenderId,
      secretWord: "",
      prefixLength: 1,
      usedWords: [],
      clues: [],
      winnerId: undefined,
    }));
    setSetupWord("");
    setError("");
  }

  function resetEverything() {
    setGame(getInitialState());
    setSetupWord("");
    setError("");
  }

  return (
    <main className="shell">
      <section className="hero">
        <p className="eyebrow">Word game table helper</p>
        <h1>Contact</h1>
        <p>
          Pick a defender, hide their secret word, and let everyone else race to
          make contacts without reusing clue words.
        </p>
      </section>

      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}

      <section className="grid">
        <div className="card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">Players</p>
              <h2>Table</h2>
            </div>
            <button className="ghost" type="button" onClick={resetEverything}>
              Reset all
            </button>
          </div>

          <form className="inline-form" onSubmit={addPlayer}>
            <input
              aria-label="New player name"
              value={newPlayer}
              onChange={(event) => setNewPlayer(event.target.value)}
              placeholder="Add player"
            />
            <button type="submit">Add</button>
          </form>

          <div className="player-list">
            {game.players.map((player) => (
              <div className="player" key={player.id}>
                <span>{player.name}</span>
                {player.id === game.defenderId && <strong>Defender</strong>}
                <button
                  className="ghost danger"
                  type="button"
                  onClick={() => removePlayer(player.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <p className="eyebrow">Round</p>
          <h2>{hasRound ? "Current Prefix" : "Start a Round"}</h2>

          {hasRound ? (
            <div className="prefix-panel">
              <span className="prefix">{activePrefix}</span>
              <p>
                Defender: <strong>{defender?.name}</strong>
              </p>
              <p>{game.usedWords.length} clue words used this round.</p>
              {game.winnerId && (
                <div className="winner">
                  {playerNames.get(game.winnerId)} wins. They become defender
                  next round.
                </div>
              )}
              <button type="button" onClick={() => resetRound()}>
                New round
              </button>
            </div>
          ) : (
            <form className="stack" onSubmit={startRound}>
              <label>
                Defender
                <select
                  value={game.defenderId}
                  onChange={(event) =>
                    setGame((current) => ({
                      ...current,
                      defenderId: event.target.value,
                    }))
                  }
                >
                  {game.players.map((player) => (
                    <option value={player.id} key={player.id}>
                      {player.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Secret word
                <input
                  type="password"
                  value={setupWord}
                  onChange={(event) => setSetupWord(event.target.value)}
                  placeholder="Only the defender should see this"
                />
              </label>
              <button type="submit">Start round</button>
            </form>
          )}
        </div>
      </section>

      <section className="grid">
        <div className="card">
          <p className="eyebrow">No turns</p>
          <h2>Give a Clue</h2>
          <form className="stack" onSubmit={addClue}>
            <label>
              Clue giver
              <select
                value={clueGiverId}
                onChange={(event) => setClueGiverId(event.target.value)}
                disabled={!hasRound}
              >
                <option value="">Choose player</option>
                {contactPlayers.map((player) => (
                  <option value={player.id} key={player.id}>
                    {player.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Public clue
              <textarea
                value={clueText}
                onChange={(event) => setClueText(event.target.value)}
                placeholder="Example: A type of flower"
                disabled={!hasRound}
              />
            </label>
            <label>
              Private clue word
              <input
                type="password"
                value={clueWord}
                onChange={(event) => setClueWord(event.target.value)}
                placeholder={hasRound ? `Must start with ${activePrefix}` : ""}
                disabled={!hasRound}
              />
            </label>
            <button type="submit" disabled={!hasRound}>
              Add clue
            </button>
          </form>
        </div>

        <div className="card">
          <p className="eyebrow">Contact</p>
          <h2>Join a Clue</h2>
          <form className="stack" onSubmit={addContact}>
            <label>
              Open clue
              <select
                value={activeContactClueId}
                onChange={(event) => setActiveContactClueId(event.target.value)}
                disabled={openClues.length === 0}
              >
                <option value="">Choose clue</option>
                {openClues.map((clue) => (
                  <option value={clue.id} key={clue.id}>
                    {clue.text}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Contact player
              <select
                value={contactPlayerId}
                onChange={(event) => setContactPlayerId(event.target.value)}
                disabled={!activeContactClueId}
              >
                <option value="">Choose player</option>
                {attackers.map((player) => (
                  <option value={player.id} key={player.id}>
                    {player.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Private contact word
              <input
                type="password"
                value={contactGuess}
                onChange={(event) => setContactGuess(event.target.value)}
                placeholder="What word do you think it is?"
                disabled={!activeContactClueId}
              />
            </label>
            <button type="submit" disabled={!activeContactClueId}>
              Declare contact
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-heading">
          <div>
            <p className="eyebrow">Live clues</p>
            <h2>Challenge Board</h2>
          </div>
          <span>{openClues.length} open</span>
        </div>

        <div className="clue-list">
          {game.clues.length === 0 && (
            <p className="muted">No clues yet. Anyone can add one anytime.</p>
          )}

          {game.clues.map((clue) => (
            <article className={`clue ${clue.status}`} key={clue.id}>
              <div>
                <p className="clue-text">{clue.text}</p>
                <p className="muted">
                  From {playerNames.get(clue.giverId)} · {clue.contacts.length}{" "}
                  contact{clue.contacts.length === 1 ? "" : "s"}
                </p>
              </div>

              {clue.contacts.length > 0 && (
                <ul className="contacts">
                  {clue.contacts.map((contact) => (
                    <li key={contact.playerId}>
                      {playerNames.get(contact.playerId)} is in contact
                    </li>
                  ))}
                </ul>
              )}

              {clue.result && <p className="result">{clue.result}</p>}

              {clue.status === "open" && (
                <div className="actions">
                  <button type="button" onClick={() => defenderSolved(clue.id)}>
                    Defender solved it
                  </button>
                  <button
                    type="button"
                    onClick={() => resolveChallenge(clue.id)}
                    disabled={clue.contacts.length === 0}
                  >
                    Challenge
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="rules card">
        <p className="eyebrow">Quick rules</p>
        <h2>How This Helper Maps to Contact</h2>
        <ul>
          <li>The defender chooses a hidden word and reveals only the prefix.</li>
          <li>Clue words must start with the current prefix and cannot repeat.</li>
          <li>Contacts enter their guessed word privately before a challenge.</li>
          <li>A matched challenge reveals one more letter.</li>
          <li>If the clue word is the defender's word, the clue giver wins.</li>
        </ul>
      </section>
    </main>
  );
}

export default App;
