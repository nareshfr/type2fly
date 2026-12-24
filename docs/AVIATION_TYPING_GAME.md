# Type2Fly — Living Design Notes

**Status** — [Type2Fly](../flight.html) opens in Full flight. Fly from North Bay to Cape Meridian in about 3 minutes 52 seconds at target pace. Cruise and Landing are still available as separate practice modes. The editable game lives in `~/Desktop/Type2Fly/`. Open `index.html` to play offline. Select the speaker before typing to hear the initial clearance, warnings and landing callouts.

**Use this file when resuming work.** Read the current direction and next milestone first. Update this file when a design decision changes, a milestone ships, or a playtest answers an open question. Record new decisions and their reasons in the change log. Keep untested ideas under open questions.

## Current direction

Players fly the supplied A380 by continuously transcribing changing fictional Air Traffic Control (ATC) transmissions. Typing speed, accuracy, and consistency affect the aircraft in real time. The core mission is a complete flight from takeoff through a valid landing. Endurance remains central to cruise and is a candidate for a dedicated Survival Flight mode.

Each flight phase draws a new opening and shuffles its own pool of short phrases. The most recent opening per phase is saved locally when storage is available to avoid immediate repeats. Individual words and phrases can recur. Runway, call sign, crew commands and spoken cues stay consistent. The displayed typing passage is the source of truth for keyboard input.

Full transmissions are the primary input throughout the flight. Short cockpit commands appear during specific events, temporarily suspend transcription, and return the player to the same character afterward.

Existing games already use typing speed to control altitude and typos to cause turbulence. Our design focus is piloting one aircraft through radio-led flight phases with different consequences and a landing the player can control. See [Design Gaps and Build Workflow](AVIATION_TYPING_GAME_RESEARCH.md) for the evidence and playtest plan.

## Core gameplay

| Player input | Aircraft response |
| --- | --- |
| Accurate typing near the target pace | Maintains the intended flight path for the current phase. |
| Fast, accurate typing | Helps regain height in cruise. On approach it can leave the aircraft high and carry it beyond the touchdown zone. |
| Sustained typing below target | Gradual altitude loss in cruise, with warnings and time to recover. |
| Typing stops | A short grace period, followed by progressively worse flight performance. |
| Wrong character | Brief turbulence and reduced stability. Repeated errors can cause banking or drift. |
| A streak of correct words | Restores stability. Low stability makes navigation and landing harder. |

Measure pace over a rolling window so a brief hesitation or a passage transition feels fair. A 40 WPM target is an example for tuning. For that target, 30 WPM might produce a gentle descent and 20 WPM a stronger warning and faster altitude loss. Playtest the thresholds and recovery rates.

Start with curated templates that vary callsigns, airports, weather, directions, runway numbers, and instructions. Draw from departure, navigation, weather, approach, emergency, and final clearance categories. Increase complexity through passage length, vocabulary, numbers, and punctuation as well as target pace.

Example transmission:

> Falcon seven, maintain your current heading. Expect light turbulence near the coastline. Continue toward the eastern approach and prepare for further instructions.

The timed `rotate` and `flare` commands temporarily replace the radio line. Type the command and press Enter in the green zone. The aircraft keeps moving while the radio pace clock pauses.

## Flight phases

| Phase | What the player does |
| --- | --- |
| Takeoff | Transcribe the departure clearance to build speed within the available runway. Complete `rotate` on cue and sustain the initial climb. |
| Cruise | Keep a steady pace and recover stability through changing transmissions, weather, checkpoints, and occasional cockpit prompts. |
| Approach | Follow the descending target by matching the selected WPM. Correct mistakes with Backspace and type cleanly to recover from drift. |
| Landing | Type `flare` and time Enter. Resume the same radio message until touchdown. Braking is automatic. Manual braking and a go-around remain future ideas. |

### Full flight

North Bay and Cape Meridian share one 3D route. The first correct letter starts the roll. Match the selected pace to accelerate. At 140 kt type `rotate`, then press Enter between 150 and 170 kt before the runway ends. Resume the highlighted radio text and reach at least 900 ft before the first headland. The climb target is 1,200 ft.

Cruise lasts 60 seconds. Two randomized crew checks and two emergencies interrupt cruise as weather changes. Finish cruise in the safe band to start a gradual descent from the actual aircraft height. Follow the diamond into final approach. Forward travel, height, typing progress, errors and stability carry across phases. Each radio handoff preserves the current word. A single report covers the entire attempt, including rotation speed, time in band, flight duration, landing quality and typing results.

### Weather, night flight and randomized challenges

Use the moon button in any flight mode to switch to night. The sun restores daylight. The setting carries through retries until the page reloads. Night flight adds moonlight on water, stars, runway and apron lighting, glowing coastal settlements, cabin windows, wingtip lights and a landing light beam.

Each new run draws its own conditions. The weather readout sits below altitude. Clear skies, overcast, mist, gusts, rain and squalls change visibility and light. Wind and rain also affect sound. Gusts disturb roll and altitude during cruise. Reduced motion suppresses rain streaks and reduces aircraft shake. Landing practice starts in its assigned arrival weather with gear down, so players can rehearse the flare without an emergency interrupting it.

Cruise practice includes at least one squall per minute. Full flight draws weather at random. A squall produces branching lightning with brief illumination on clouds, water, terrain and aircraft. Thunder follows from the same direction after about 1.5 to 4.2 seconds. The simulated distance affects the delay, volume and tone. Reduced motion disables lightning, including the change in scene brightness. Sound remains independently selectable.

A full flight includes seven mid-flight prompts in addition to rotation and flare. Gear up, flaps 1 and gear down stay in their respective flight phases with variable timing. Each half of cruise draws one routine task and one emergency in random order. Neither command repeats within that minute. Cruise practice uses the same four encounters. Events are spaced to allow the longest timer at 25 WPM to expire before the next prompt.

Type the command including spaces and press Enter before time runs out. Backspace clears mistakes. The radio cursor and pace window pause, but the flight continues. Routine checks include belts on, check in, radar on, lights on and set trim. A missed routine check costs 20 stability points and the copilot performs it. A missed red alert ends the run. The report identifies the command and counts recoveries separately from copilot assists.

| Red alert | Arcade recovery command |
| --- | --- |
| Severe turbulence | `LEVEL WINGS` |
| Downdraft | `MAX THRUST` |
| Wing icing | `ANTI ICE` |
| Engine 2 out | `RELIGHT 2` |
| Pitch upset | `TRIM UP` |

These fictional commands are game mechanics. Each incident changes roll and descent. A successful response restores control and briefly boosts thrust. Keep typing the radio to regain altitude. The engine incident also slows one synthesized fan, and icing changes wing color. Flaps affect airflow sound only.

### Airport scale and sound

One world unit represents one meter. Both fictional airports use a 3,600 × 60 m runway, 15 m shoulders on each side and a 30 m parallel taxiway. The supplied A380 spans 79.75 m and measures 72.73 m nose to tail, so each wingtip extends about 10 m beyond the runway edge when centered. See [Airbus planning dimensions](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=34) and the [runway and taxiway example](https://mediaassets.airbus.com/pm_38_947_947448-2ahmdopq8d.pdf?fileName=airbus-commercial-aircraft-ac-a380-dec-2026.pdf#page=161). Runway length, performance and the coastal route are game design choices. The camera and simulation share the same threshold positions, with knots converted to meters per second. Final approach follows a three-degree path before flare.

Sound starts off. Use the speaker button to hear the idle engines. During takeoff, the THR percentage below airspeed follows the same smoothed throttle that controls acceleration. In flight it estimates power from the phase and typing pace. Four synthesized fans, airflow, tire noise and exhaust respond to power and speed. REV indicates automatic reverse thrust after touchdown. It drops out at 55 kt. Pause silences the engine mix.

The second audio pass models four slightly detuned fans with separate spool lag, a blade-passing whine and shaft harmonics at high thrust. See the [Rolls-Royce Trent 900 fan diagram](https://www.rolls-royce.com/~/media/Files/R/Rolls-Royce/documents/civil-aerospace-downloads/High-Res-posters/High-Res-poster_Trent-900.pdf#page=1) and [NASA turbofan acoustics discussion](https://ntrs.nasa.gov/api/citations/19730017104/downloads/19730017104.pdf?attachment=true#page=2). Pitch range, response times and mix levels are estimates. The sound is synthesized offline in the browser.

### Radio and cockpit audio

The controller and pilot exchange short clearances, handoffs and readbacks at flight milestones. The voice lines provide context. Players keep typing the longer on-screen message. Engine and weather audio drop under speech. The prototype uses offline synthetic voices rendered with macOS Samantha and Daniel. The radio has a narrow frequency range, static and squelch. Cockpit voices stay clear. Review voice sourcing before public release.

Routine prompts use a chime. Red alerts use a repeated warning tone and a spoken hazard. Low altitude, excessive sink rate and deviation below the glide path have separate warnings with cooldowns. Cockpit calls take priority over routine radio. Landing heights have the highest priority. The cues are fictional gameplay aids.

Callouts trigger once per downward crossing at 1,000, 500, 400, 300, 200, 100, 50, 40, 30, 20, 10 and 5 ft. Landing practice begins at 350 ft, so its first callout is 300. The pilot acknowledges the clearance between 300 and 200 ft on a steady approach. Reverse thrust and the transfer to ground follow touchdown. Muting and pausing stop active audio. A new flight clears pending thunder and resets callouts.

### Runway 18 practice

The arcade model starts at 350 ft, about 1,790 m before the threshold at 145 kt. A four-second typing window lets players change the descent faster than the eight-second cruise window. The diamond on the height tape marks the target. Speed up when low and ease off when high. The steady approach score measures time within 10 ft of the path and 2 m of the centerline before the flare prompt.

At 60 ft the cockpit takes keyboard focus for about six seconds. Radio position and the WPM clock freeze. Type `flare` and press Enter in the green section near 22 ft. Early Enter leaves the command ready. A late flare risks a hard touchdown. The radio then resumes on the same character so clean typing can correct drift. The game checks for contact in the first 900 m of runway, within 6 m of center, at a descent rate of at most 390 ft/min. These are game tuning values. The 30-second rollout is automatic.

Score successful completion, accuracy, pace, consistency, checkpoints, and landing quality. Keep raw speed from outweighing accuracy or landing. Separate results for typing, navigation, stability, and landing could show players where to improve.

### Flight report, replay and camera

The camera button opens a 0.75× to 1.70× zoom slider. Reset returns to 1×. The chosen zoom carries into replay and retries until reload. The report shows radio pace, accuracy, flight time, a sampled altitude trace, peak altitude and relevant flight checks or landing metrics. Its tip reflects the outcome.

Close the report with × or Escape to see the final frame. Select Replay to watch the ending, pause or drag the timeline, then use Flight report or Escape to return. A retry replaces the recording. The game keeps about seven seconds of flight state in memory, sampled at up to 30 Hz. For successful landings it keeps the seven seconds leading into touchdown and the full braking sequence. Replay reconstructs engine, weather ambience and impact audio. Radio and crew voice tracks only play during live flight.

A missed emergency can trigger a short cinematic descent. Impacts, short landings and excessive touchdown rates trigger a slow-motion blast with debris, fire, smoke and synthesized sound. Routine failures such as an aborted takeoff do not trigger a blast. Reduced motion suppresses the crash animation and lightning. The speaker controls sound independently. Scoring and the altitude graph stop when the game resolves the attempt, before any added cinematic descent.

## Visual direction

Use a view from behind the aircraft, bright 3D scenery, and a clean, dark flight display. A coastal route is the first setting. Show route, phase, timer, pause, altitude, airspeed, warnings, live and target WPM, accuracy, and stability.

The scenery fills the viewport. A translucent glass strip near the top keeps the active word close to the center of the flight view, above the runway. Each correct space slides the line left one word. Completed letters turn green, the current character is amber, and errors turn red. Mistakes and turbulence leave the text position unchanged. Reduced motion skips the slide animation. The flare prompt occupies the same strip and restores the exact typing position afterward. A compact lower strip holds stats and target WPM.

The proposed first region is a fictional headland with a harbor breakwater, lighthouse, and runway. Name the landmarks in the ATC text so they show progress. Start with a calm rear camera, a readable horizon, and a pace warning and altitude trend beside the radio line. In reduced motion, communicate turbulence through an icon and label. See [Flight Simulator References](AVIATION_TYPING_GAME_FLIGHT_REFERENCES.md) for the OleoFlight observations and comparisons.

## Roadmap

1. **Cruise practice.** The 60-second coastal flight is built. Next, observe players with different typing speeds. Check whether they can explain a descent, correct a typo, recover without coaching, and want another try. Compare time airborne with time inside the safe band before tuning the pace targets or recovery rate.
2. **Approach and landing.** Runway 18 and the timed flare are playable. Observe whether new players notice the shift to the cockpit, time Enter, resume typing, and understand the landing report without coaching.
3. **First complete flight.** The connected coastal route, climb and cruise checkpoints, weather events and flight report are playable. Observe how first-time players handle the switch back to radio typing after rotation and the start of descent.
4. **Replay and depth.** Compare replaying a fixed route to improve a personal best with playing an escalating endurance run. Use observed replay choices to decide how prominently to feature each. Expand the transmission pool, weather, difficulty, practice, and visuals after proving the controls.
5. **Multiplayer.** After the solo flight works, try private rooms and Airport Sprint for two to four players. Share the route, aircraft performance, passages, typing targets, and weather. The winner is the first to clear the checkpoints and make a valid landing. Ghost aircraft can show other players without collisions. Consider server-validated results, then precision landing, survival, co-op cockpit, formation flight, or a player-run tower.

## Open questions and starting assumptions

- **Flight model.** Start with automatic forward travel, a bounded climb or descent rate that changes gradually with sustained pace, and a brief stability disturbance for typos. Tune the response separately by phase and keep motion rules separate from the camera and renderer.
- **Mistake correction.** Try Backspace correction with an accuracy penalty. Verify that recovery feels fair and players can read feedback while typing.
- **Timing.** Test the rolling WPM window, idle grace period, cockpit deadlines, and how pace measurement pauses during a cockpit prompt. Decide how the manual pause works.
- **Failure and recovery.** Define when altitude loss, instability, missed actions, or a bad landing end the run, and when the player can recover or go around.
- **Passage generation.** Start with templates. Revisit dynamic generation only after seeing how much repetition players notice.
- **Competitive fairness.** Use shared targets and equivalent conditions in each lobby. Pick multiplayer tooling when that milestone begins.

## Change log

- **Initial reference.** Captured the pasted project overview and its design decisions. Set the first test around continuous ATC transcription and visible aircraft response. Timing, physics, scoring, and multiplayer details remain proposals.
- **Research and workflow.** Scoped the first build to Cruise Check, with a landing test before the full route. Added playtest criteria to separate unclear feedback from difficult tuning and test interest in endurance. Prototype timings and targets remain hypotheses.
- **Flight simulator references.** Added the fictional headland, stable follow view, and gradual flight response as prototype proposals. The landing test should use repeatable conditions and report approach stability, alignment, and touchdown quality.
- **2026-12-20 · First playable flight.** Cruise Check starts over Cape Meridian at 1,200 ft. Pick 25, 40 (default), or 55 WPM. The first correct character starts the clock. Pace uses up to eight seconds of recent input. Slow typing or idling causes descent. Typos rock the wings until Backspace correction and clean typing restore stability. Esc pauses. Finish at 900–1,500 ft after 60 seconds to pass. Reaching the water ends the flight early. Browser checks covered recovery, water contact, pause, retry, and a complete flight. Difficulty still needs player feedback.
- **2026-12-20 · Approach and landing.** Added direct practice and a handoff from the cruise report to the same approach so retries are comparable. Chose one timed command and automatic braking to isolate the flare decision. Browser checks covered a missed flare, successful landings at the 25 and 40 WPM presets, Backspace during the command, and returning to the saved radio character. Model tests covered all presets, recovery, short and long approaches, drift, and hard contact.
- **2026-12-20 · Scrolling radio.** Replaced the lower typing panel with a single line over the sky so players can watch the aircraft as they type. Browser checks covered cruise correction and a full 40 WPM landing with the timed flare. Check whether players can follow the glide path without looking down at their stats.
- **2026-12-20 · Full flight.** Connected North Bay takeoff to Cape Meridian landing. One browser flight at 40 WPM took 2m 32s of active time, with a centered touchdown. Automated checks covered 25, 40 and 55 WPM, continuity of height and position, command correction, missed rotation, runway exhaustion, altitude loss and both practice modes. Timing values remain arcade tuning choices.
- **2026-12-20 · Type2Fly.** Converted the supplied a380/a380.igs assembly to a 93,585-triangle browser mesh. Added navy and gold paint, automatic gear and an offset camera that centers during takeoff. Throttle, pitch, banking, descent and braking respond more gradually. The 240 kt cruise and 145 kt approach are arcade settings on a compressed route. Browser checks covered takeoff, climb and landing practice. Full route simulations passed at all three presets.

- **2026-12-20 · Airport scale and engine audio.** Rebuilt both airports around the A380 dimensions and extended the roll distances to make the runway markings and speed readout agree. Added gates, apron aircraft, approach lights, coastal villages, shipping, wind turbines and stereo engine sound. Browser checks covered the three views and engine spool-up. Simulated full flights at 25, 40 and 55 WPM stopped on the runway. Check whether the 30-second automatic rollout feels too long during repeated practice.

- **2026-12-20 · Second realism pass.** Added forested ridges, altitude-based snow, layered moving clouds, cloud shade, tree and building contact shadows and a real-time shadow map for the jet and gear. Added five crew checks, timed copilot assistance, gear movement and revised fan sound. Browser checks covered the departure, gear retraction, cruise command correction, resumed radio cursor, flight views and spool-up. Automated checks covered full routes at 25, 40 and 55 WPM, all five assists, gear deployment and landing.

- **2026-12-21 · Dynamic flights.** Added weather fronts, night flying, timed emergency recovery and randomized crew checks. Verified night approach in mist, recovery from icing and a missed pitch alert in the browser. Capped combined gust and idle descent. Simulation tests covered three typing speeds and 1,000 schedules. Playtest how much reaction time players need when returning to radio typing after a red alert.

- **2026-12-21 · Radio, warnings and storms.** Added 49 offline voice clips, cockpit tones, height callouts and lightning with delayed directional thunder. Heard the clearance, 300 ft and readback in the browser. Flew to touchdown and recovered from a night downdraft. Compared the same lightning event with reduced motion on and off. Automated checks covered voice priority, muted crossings, thunder timing, flight resets, approaches, full flights at 25, 40 and 55 WPM and 1,000 randomized schedules. Next, check whether spoken radio distracts players from the displayed text.

- **2026-12-21 · Flight report and replay.** Added a dismissible report, altitude graph, camera zoom, replay timeline, randomized ATC passages and slow-motion crash effects. Browser tests covered landing and impact reports, zoom, scrubbing through touchdown, a night emergency with sound enabled, restart and Escape. Automated checks covered successful routes at 25, 40 and 55 WPM, 1,000 schedules, 500 ATC passages and impact audio scheduling. Next, playtest how quickly players find the replay controls and whether the new passages feel varied.
