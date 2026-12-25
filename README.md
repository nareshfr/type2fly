# Type2Fly

Fly an A380 from North Bay to Cape Meridian by typing ATC transmissions and responding to cockpit prompts. The draft includes a full flight, 60-second cruise practice, and a landing approach with a timed flare.

Open `index.html` in a browser with WebGL 2 and choose **Flight** or **Afterlight**. The selector uses stills captured from the two local scenes. Each experience opens its own page and has a Home link.

Choose **Flight** for the typing game. Start typing the highlighted passage to fly. Use Backspace to correct an error, Enter to confirm a cockpit command, and Escape to pause. The speaker button enables radio, engine and weather audio. All game assets are bundled for offline play.

After the flight, close the report to see the final frame, or select Replay to watch and scrub through the ending.

Choose **Afterlight** for the futuristic typing run. Select **Start run** and type the displayed transmission. Correct keys build speed, lift and stability. Press Backspace after an error and continue at the highlighted character. Escape pauses or resumes. A depleted drive ends the run and shows your results. Select **Ambient preview** before starting, or open `afterlight.html` directly, for the vehicle-free traversal.

## Development

The game uses plain JavaScript and a bundled Three.js renderer. Run the flight, audio and six-hour simulated Afterlight checks with Node.js.

```sh
node tests/test-route.cjs
node tests/test-approach.cjs
node tests/test-communications.cjs
node tests/test-afterlight.cjs
```

For repeatable Afterlight previews, open `afterlight.html?seed=658&speed=24&fov=46&debug`. Speed is nominal metres per second. FOV is vertical degrees and defaults to 70 in portrait and 46 in landscape. With `debug` present, pause and use `afterlight.seek(480)` in the browser console to inspect the first join. Use `afterlight.stats()` for renderer counts and route position. See [world progress](WORLD_PROGRESS.md) for validation and limitations.

Open `afterlight.html?debug=preview&speed=100` for the developer district selector. Pick Holographic, Midnight or Amber to jump in ambient mode. Turn on **Lock** to keep generating that district, or select **Auto route** to resume natural transitions from the selected district’s entry. **New seed** regenerates the selected view. To bring the controls back after **Hide UI**, press **F8**. From a typing run, open `afterlight.html?mode=play&debug=preview` and use **Ambient** to leave the run and preview without penalties. The selector lists the entries in `afterlightDistricts` in `afterlight-preview.js`. Register future districts there with their gameplay entry point, section mapping and climate.

Afterlight defaults to `quality=high`. Append `&quality=medium` or `&quality=low` to the debug URL to reduce pixel density, shadow resolution and rain count. `rain` (0–2), `mist` (0.5–1.5) and `glow` (0–1.5) scale streak brightness, fog density and fixture halos. Each defaults to 1. Pause freezes the weather and the route. For a fixed view and weather time in seconds, use `afterlight.seek(810, 7.5)`. Omitting the time resets it to zero. [Review the Amber approach](docs/validation/phase-7-review.html), the [Phase 6.5 traversal](docs/validation/phase-6.5-review.html), or the [Holographic opening comparison](docs/validation/holographic-review.html). In debug previews, add `&displays=0` to compare the city without active displays or their illumination.

See the [living design notes](docs/AVIATION_TYPING_GAME.md) for gameplay decisions and playtest notes. Font and renderer licenses are in `assets/`.
