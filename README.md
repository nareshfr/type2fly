# Type2Fly

Fly an A380 from North Bay to Cape Meridian by typing ATC transmissions and responding to cockpit prompts. The draft includes a full flight, 60-second cruise practice, and a landing approach with a timed flare.

Open `index.html` in a desktop browser with WebGL 2. Start typing the highlighted passage to fly. Use Backspace to correct an error, Enter to confirm a cockpit command, and Escape to pause. The speaker button enables radio, engine and weather audio. All game assets are bundled for offline play.

After the flight, close the report to see the final frame, or select Replay to watch and scrub through the ending.

## Development

The game uses plain JavaScript and a bundled Three.js renderer. Run the flight and audio checks with Node.js.

```sh
node tests/test-route.cjs
node tests/test-approach.cjs
node tests/test-communications.cjs
```

See the [living design notes](docs/AVIATION_TYPING_GAME.md) for gameplay decisions and playtest notes. Font and renderer licenses are in `assets/`.
