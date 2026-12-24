# TYPE2FLY — FUTURISTIC WORLD DEVELOPMENT

## Project context

Type2Fly already has a working draft. Before implementing anything,
inspect the existing repository, understand its architecture, rendering
pipeline, dependencies, camera system and current implementation.

I have added a folder containing visual references for a completely
different environment inspired by the atmosphere, cinematography,
architecture and environmental storytelling of Blade Runner 2049.

Carefully inspect ALL the images in the reference folder before making
design decisions. Visually analyse them instead of relying on their
filenames.

Understand their:

- Architectural language
- Environmental composition
- Lighting and shadows
- Atmospheric density
- Colour grading
- Scale of structures
- Weather conditions
- Camera perspective
- Depth and visibility
- Distribution of artificial lighting
- Use of negative space
- Overall emotional atmosphere

The reference images represent the visual quality and direction
I want to achieve.

The references contain different environments. Treat them as different
regions of a continuous futuristic world that the player can travel
through.

Use them as visual inspiration to create an original environment with
its own architecture, infrastructure and identity.

## CURRENT SCOPE

This development phase is exclusively focused on WORLD DESIGN,
ENVIRONMENTAL RENDERING and the introduction of a new experience
selection screen.

The existing flight experience must remain accessible and functional.

Do not redesign the existing gameplay mechanics.
Do not introduce new gameplay rules.
Do not implement new typing mechanics.
Do not implement the futuristic vehicle yet.
Do not implement multiplayer, progression, missions or backend systems.

We will develop the vehicle and integrate the remaining systems in a
later phase.

For now, the priority is building an exceptionally beautiful,
immersive and endlessly traversable futuristic world.

The environment itself should be compelling enough to experience
without any additional gameplay elements.

---

# 1. CREATIVE DIRECTION

Create a cinematic, atmospheric, dystopian science-fiction world
inspired by the environmental design of Blade Runner 2049.

The primary aesthetic should combine:

- Neo-noir science fiction
- Monumental brutalist architecture
- Retrofuturism
- Industrial futurism
- Atmospheric minimalism
- Environmental storytelling
- Dreamlike surrealism
- Melancholic beauty
- Technological isolation

The world should feel enormous, lonely, mysterious, peaceful,
occasionally intimidating and strangely comforting.

Imagine a civilisation that advanced technologically beyond anything
we know today, but eventually became almost entirely deserted.

Its infrastructure continues functioning.

Advertisements continue playing.
Buildings remain illuminated.
Automated transportation systems continue operating.
Industrial facilities continue releasing steam.
Warning beacons continue blinking.
Holographic installations continue projecting into the fog.
Enormous machines continue performing their assigned functions.

Yet human presence is almost completely absent.

The player should constantly feel as though they are passing through
the remains of something unimaginably large.

There should be an underlying sense of mystery.

What happened here?
Who built these structures?
Why are the advertisements still running?
Where is everyone?

Communicate these ideas entirely through environmental design.

Do not explicitly explain the world through text, lore screens,
dialogue or exposition.

The environment should tell its own story.

---

# 2. HOME SCREEN AND EXPERIENCE SELECTION

Introduce a new minimal, cinematic home screen for Type2Fly.

The home screen should allow the player to choose between two
independent experiences:

01. FLIGHT
    The existing Type2Fly aviation experience.

02. AFTERLIGHT
    The new atmospheric futuristic world.

AFTERLIGHT is a temporary working name. Keep it configurable.

The existing experience should remain intact, including its existing
functionality and visual direction.

Both experiences should have their own independent environments,
rendering configurations and presentation.

Provide a straightforward way to return to the home screen.

## Home screen design direction

Create an immersive, visually driven landing screen.

Consider a full-screen split composition with two large, cinematic,
edge-to-edge environmental previews.

LEFT SIDE:
The existing aviation world, representing open skies, natural
landscapes, freedom and warmth.

RIGHT SIDE:
The new futuristic world, representing immense architecture,
atmospheric fog, artificial lighting and isolation.

The contrast between these two worlds should immediately communicate
that the player is choosing between two different experiences.

Use:

- Minimal typography
- A subtle Type2Fly identity
- Generous negative space
- Restrained transitions
- Smooth hover and focus interactions
- Clear experience names
- Cinematic environmental previews

When hovering over either experience, subtly expand or emphasise the
selected environment while gently reducing emphasis on the other.

The interaction should feel deliberate and elegant.

Avoid excessive zoom animations.

Avoid:

- Generic SaaS-style cards
- Dashboard layouts
- Excessive rounded rectangles
- Large promotional paragraphs
- Decorative badges
- Unnecessary navigation elements
- Excessive glassmorphism
- Oversaturated gradients
- Generic gaming UI
- Unnecessary instructions

Keep the home screen visually sophisticated and extremely simple.

Do not load two complete, expensive 3D environments simultaneously
on the home screen. Use lightweight previews where appropriate.

---

# 3. FUTURISTIC WORLD ARCHITECTURE

The architecture is one of the most important aspects of this project.

Buildings should feel monumental, oppressive and structurally
convincing.

Avoid generating a generic skyline consisting of randomly sized
rectangular buildings with uniformly illuminated windows.

The architecture should look intentionally designed.

## Architectural vocabulary

Develop a modular architectural system containing a variety of
structural families:

- Enormous concrete monoliths
- Tapered skyscrapers
- Pyramidal megastructures
- Sloped and angular facades
- Terraced towers
- Massive industrial buildings
- Suspended architectural complexes
- Elevated highways
- Multi-level transportation corridors
- Bridges connecting skyscrapers
- Enclosed skybridges
- Deep vertical shafts
- Industrial chimneys
- Rooftop machinery
- Cooling towers
- Communication antennas
- Large ventilation systems
- Suspended maintenance platforms
- Recessed windows
- Deep structural openings
- Illuminated landing platforms
- Gigantic retaining walls
- Concrete support pillars
- Elevated pipelines
- Electrical infrastructure
- Abandoned transportation stations

Buildings should have recognisable silhouettes.

Some structures should appear so large that their tops disappear
into the atmosphere above, while their foundations disappear into the
darkness below.

The player should frequently be unable to see the ground.

Use layered architectural composition:

FOREGROUND:
Detailed structures passing close enough to communicate movement,
including cables, pipes, maintenance platforms, illuminated windows
and architectural edges.

MIDGROUND:
The main architectural forms, bridges, towers, industrial machinery,
advertisements and navigable corridors.

BACKGROUND:
Enormous silhouettes barely visible through atmospheric fog.

FAR DISTANCE:
Abstract shapes fading into the sky, creating the impression that
the world continues indefinitely.

Prioritise strong silhouettes, convincing scale, composition and
lighting before adding small decorative details.

## Architectural imperfection

The city should feel aged, weathered and lived in, even though it
appears deserted.

Include subtle signs of deterioration:

- Water stains
- Oxidised metal
- Surface discolouration
- Uneven concrete
- Weathered panels
- Accumulated dust
- Broken or inactive lighting
- Occasional exposed infrastructure
- Maintenance patches
- Abandoned rooftop installations

Avoid making the world look newly constructed, perfectly clean or
overly polished.

---

# 4. MULTIPLE ENVIRONMENTAL REGIONS

The futuristic experience should contain multiple visually distinct
regions inspired by the reference folder.

These regions should coexist within one continuously traversable
world.

They should gradually transition into one another as the camera
moves forward.

They should not feel like separate levels with loading screens,
teleportation or abrupt changes in colour filters.

Each region should have its own architectural language, lighting,
atmospheric conditions, colour palette, environmental effects and
density.

Implement the following regions as a starting direction. Adapt them
based on the actual references provided.

## REGION A — MIDNIGHT DISTRICT

The primary urban environment.

A colossal futuristic metropolis submerged in darkness, rain and
blue-grey atmospheric fog.

Visual direction:

- Deep charcoal architecture
- Desaturated blue-grey surroundings
- Sparse warm amber windows
- Wet concrete and metallic surfaces
- Thin rain streaks
- Enormous buildings disappearing into clouds
- Elevated bridges
- Dark vertical shafts
- Occasional moving searchlights
- Illuminated rooftop platforms
- Sparse distant autonomous traffic
- Steam emerging from infrastructure

The environment should feel quiet despite its enormous scale.

Most buildings should remain dark.

Artificial lighting should be carefully distributed, creating isolated
pockets of warmth within an otherwise cold environment.

Suggested starting palette:

#080C13
#192733
#36515F
#B48448
#76C2D5

## REGION B — HOLOGRAPHIC DISTRICT

A more surreal commercial region buried inside the city.

This district introduces large-scale digital advertisements,
holographic projections and coloured atmospheric lighting.

Visual direction:

- Massive vertical advertisements covering parts of buildings
- Translucent holographic installations
- Muted pink and cyan illumination
- Enormous abstract projections
- Soft violet fog
- Rain interacting with artificial lighting
- Animated commercial displays
- Empty transportation corridors
- Wet reflective architectural surfaces

Advertisements should feel almost disturbingly alive in an otherwise
deserted world.

Avoid turning this into a colourful arcade environment.

Keep the architecture dark and restrained, allowing a small number
of enormous advertisements to dominate the lighting.

Suggested starting palette:

#111421
#30334D
#655A91
#C26B9F
#67AEBD

## REGION C — THE AMBER EXPANSE

A deserted futuristic metropolis engulfed in an enormous atmospheric
dust storm.

This region should feel completely different from the rainy city.

Visual direction:

- Dense orange atmospheric haze
- Almost monochromatic colour grading
- Burnt orange sunlight
- Deep rust-coloured shadows
- Deserted elevated highways
- Abandoned megastructures
- Colossal architectural silhouettes
- Half-buried infrastructure
- Broken bridges
- Dust particles drifting across the environment
- A barely visible sun behind thick atmospheric dust
- Almost no artificial lighting
- Almost no traffic

Introduce large, open spaces between architectural formations.

Allow structures to emerge slowly from the dust as the player
approaches them.

Use extremely soft distant contrast and stronger foreground
silhouettes.

The atmosphere should feel hauntingly beautiful, mysterious and
almost dreamlike.

Suggested starting palette:

#57260F
#9E4715
#CA6B1E
#EB9D36
#F8D18B

## REGION D — WHITE SILENCE

A snow-covered, almost completely abandoned futuristic district.

Visual direction:

- Pale grey concrete
- Snow-covered rooftops
- Massive architecture disappearing into white fog
- Soft snowfall
- Desaturated surfaces
- Flat, diffused daylight
- Empty landing platforms
- Minimal artificial illumination
- Occasional warm lights behind distant windows
- Frozen industrial infrastructure

The horizon should become difficult to distinguish from the sky.

This region should feel peaceful, empty and meditative.

Avoid excessive contrast or bright blue winter-game aesthetics.

Suggested starting palette:

#343C43
#68757F
#9CAAB2
#CED5D9
#F0F2F3

## REGION E — THE FLOOD BARRIER

A monumental coastal region built around an enormous artificial
sea wall protecting the remains of civilisation.

Visual direction:

- Colossal concrete flood barriers
- Dark, turbulent oceans
- Heavy rain
- Sea mist
- Large waves crashing against infrastructure
- Offshore industrial platforms
- Sparse white searchlights
- Amber maintenance lighting
- Massive drainage openings
- Elevated service corridors
- Distant industrial silhouettes
- Water cascading down concrete walls

The scale difference between the player and the environment should
be particularly noticeable here.

Use subdued blue-green colours, dark steel, wet concrete and
scattered warm lights.

Suggested starting palette:

#10171D
#263943
#4F6268
#788B8E
#C1C8C5

## REGION F — INDUSTRIAL WASTELAND

A vast industrial region containing the abandoned remains of
large-scale manufacturing and disposal infrastructure.

Visual direction:

- Endless industrial machinery
- Mountains of discarded materials
- Massive cranes
- Deteriorating factories
- Grey-green fog
- Large ventilation shafts
- Steam and smoke
- Rusted pipelines
- Enormous automated industrial platforms
- Distant autonomous cargo vessels
- Occasional industrial lights

The world should feel as though enormous automated systems are still
operating despite the disappearance of their original purpose.

## REGION G — THE OUTER FIELDS

An isolated region consisting of enormous geometric industrial
landscapes stretching toward the horizon.

Visual direction:

- Circular agricultural installations
- Repetitive solar structures
- Industrial fields
- Long transmission lines
- Geometric patterns across the terrain
- Low industrial buildings
- Flat overcast skies
- Soft atmospheric gradients
- Vast areas of negative space

This region should create an almost hypnotic sensation of continuous
movement.

Use it as a quieter transition between more visually dense regions.

---

# 5. PROCEDURAL ADVERTISEMENTS AND HOLOGRAMS

Advertisements are an essential part of the world's identity.

The city should feel commercially active despite its lack of visible
human inhabitants.

Create an original fictional advertising ecosystem.

Possible fictional brands and corporations:

- ORISON
- VANTA
- SOLUM
- AETHER
- NARA
- HALCYON
- MONO
- VEIL
- KAIROS
- SYNTH INDUSTRIES

These are working names and can be replaced.

Create several types of advertising installations:

1. Giant vertical LED displays attached to buildings.
2. Wide panoramic screens wrapping around architectural corners.
3. Translucent holographic projections suspended in the air.
4. Minimal illuminated corporate logos.
5. Large, slowly animated commercial imagery.
6. Partially malfunctioning advertisements.
7. Building identification numbers and district signage.
8. Directional industrial signs.
9. Abstract light sculptures.
10. Projected advertisements visible through fog.

Possible advertisement content:

- Artificial memories
- Synthetic food
- Off-world travel
- Atmospheric purification
- Artificial companionship
- Futuristic consumer electronics
- Luxury living
- Synthetic nature
- Identity preservation
- Human enhancement
- Fictional pharmaceutical products

Use short, unsettling, original advertising copy where appropriate.

Examples:

"REMEMBER SOMETHING BEAUTIFUL."
"THE SKY IS STILL YOURS."
"A BETTER YESTERDAY."
"NEVER BE ALONE AGAIN."
"BEYOND THE WEATHER."
"YOUR MEMORIES. FOREVER."
"WE ARE STILL HERE."

Advertisements should have varied visual treatments, including
abstract animated graphics, fictional product photography, elegant
typography, original synthetic portraits and atmospheric imagery.

Do not rely on plain floating text as the primary advertising visual.

Use intentional graphic design.

Some displays should flicker occasionally, lose individual pixels,
experience subtle scanline distortion or remain frozen on an old
advertisement.

Keep these effects restrained.

The coloured illumination from large advertisements should influence
nearby architecture, rain, fog and reflective surfaces.

Avoid filling every building with advertisements. Their rarity and
scale should make them memorable.

No real-world advertising brands or copied film advertisements.

---

# 6. ENDLESS WORLD GENERATION

Design the futuristic world around endless traversal from the
beginning.

There should be no visible end of the map.

Create a continuous procedural world generation system using modular
environment sections, streaming or another appropriate technique
compatible with the existing rendering architecture.

Requirements:

- Generate upcoming sections ahead of the camera.
- Unload or recycle sections that are sufficiently far behind.
- Keep memory usage bounded during long sessions.
- Avoid visible geometry spawning.
- Avoid obvious repeating patterns.
- Avoid visible seams between sections.
- Avoid camera intersections with generated architecture.
- Maintain convincing depth and distant silhouettes.
- Prevent floating-point precision problems during extended travel.
- Support seeded deterministic generation for reproducible testing.

The player should be able to travel for extended periods without
encountering the edge of the world or increasing memory usage
indefinitely.

## World composition

Do not simply generate an endless straight corridor of buildings.

The traversal path should include:

- Wide open aerial spaces
- Gradual turns
- Expansive city reveals
- Narrower architectural corridors
- Gentle altitude changes
- Passages beneath elevated structures
- Large industrial openings
- Travel alongside colossal buildings
- Occasional descents toward lower urban layers
- Ascents above rooftops and cloud layers
- Distant landmarks slowly coming into view

Use a continuous, smooth route system such as a spline-based path
where appropriate.

Maintain a consistently clear navigable corridor.

Create moments of compression and release.

For example:

A relatively enclosed urban passage gradually opens into an enormous
fog-filled skyline.

A long isolated highway leads toward a massive abandoned city.

A dark industrial tunnel opens onto a stormy coastline.

A densely illuminated commercial district slowly disappears beneath
a layer of clouds.

The world should feel authored even when procedurally generated.

---

# 7. SEAMLESS ENVIRONMENT TRANSITIONS

The different regions should gradually transition into one another
as the player travels forward.

Avoid instantaneous changes to lighting, sky colours and weather.

Create a system that interpolates environmental parameters based on
travel distance.

Transition the following properties:

- Fog colour
- Fog density
- Sky gradient
- Ambient light
- Directional light
- Exposure
- Colour temperature
- Atmospheric scattering
- Weather particle density
- Rain and snow intensity
- Surface wetness
- Window illumination
- Advertisement density
- Architectural style
- Traffic density
- Background silhouettes
- Environmental sound parameters, when audio is integrated

Architectural changes must happen spatially.

For example, when leaving the Midnight District, the next sections
gradually introduce fewer skyscrapers, more exposed industrial
structures, warmer atmospheric lighting and increasingly dusty
surfaces.

Do not suddenly transform existing visible buildings into entirely
different models.

Use transitional regions such as:

- Industrial outskirts
- Transportation tunnels
- Cloud layers
- Elevated highways
- Abandoned checkpoints
- Coastal infrastructure
- Dust fronts
- Mountain passes
- Long bridges
- Atmospheric weather fronts

These should naturally conceal or introduce significant environmental
changes.

Example world progression:

Midnight District
→ Holographic District
→ Industrial outskirts
→ Industrial Wasteland
→ Dust front
→ Amber Expanse
→ Outer Fields
→ Frozen industrial outskirts
→ White Silence
→ Coastal infrastructure
→ Flood Barrier
→ Return toward the city

This is an example route, not a mandatory fixed sequence.

Allow the generator to create different journeys using compatible
region transitions.

Keep each major region long enough for the player to absorb its
atmosphere. Avoid changing environments every few seconds.

As a starting point, experiment with 2–4 minutes per major region
and 20–45 seconds for substantial transitions at the default preview
speed.

Keep these values configurable.

---

# 8. ATMOSPHERE AND LIGHTING

Lighting is one of the highest priorities of this project.

The environment should achieve its visual quality through
composition, atmospheric depth, lighting and colour grading.

## Fog

Implement convincing spatial fog with gradual depth falloff.

Consider:

- Height-based fog
- Exponential distance fog
- Layered atmospheric haze
- Localised fog volumes
- Subtle animated noise
- Low-resolution volumetric approximations
- Illuminated mist around large light sources
- Fog collecting between buildings

Avoid a flat, uniform fog overlay.

Near objects should retain surface definition, while distant
structures gradually dissolve into the atmosphere.

Fog should create depth and reveal architecture progressively.

## Lighting

Use physically convincing lighting where practical.

Include:

- Restrained emissive materials
- Soft indirect lighting approximations
- Selective bloom
- Diffused sunlight
- Atmospheric light shafts
- Wet surface reflections
- Red aviation beacons
- Warm industrial lighting
- Slowly moving searchlights
- Light interaction with rain and fog

Avoid excessive bloom and high saturation.

Dark areas should retain subtle visible detail.

Avoid illuminating every object equally.

Allow parts of the world to disappear into darkness.

## Post-processing

Consider subtle implementations of:

- Cinematic tone mapping
- Colour grading
- Selective bloom
- Ambient occlusion
- Fine film grain
- Gentle vignette
- Atmospheric scattering
- Minimal motion blur, if appropriate

Keep everything restrained and configurable.

Do not use excessive chromatic aberration, lens distortion,
depth-of-field blur or artificial cinematic effects that reduce
visibility.

Do not add cinematic black bars.

The result should feel like a premium real-time atmospheric
experience.

---

# 9. WEATHER AND ENVIRONMENTAL MOVEMENT

The environment must never feel like a static background image.

Add subtle motion throughout the world.

Possible effects:

- Rain particles moving through illuminated areas
- Fine snow drifting through the air
- Dust particles carried by wind
- Slowly moving cloud layers
- Steam emerging from vents
- Smoke drifting between buildings
- Rotating industrial machinery
- Distant moving searchlights
- Blinking obstruction lights
- Animated holographic advertisements
- Moving elevator platforms
- Occasional distant autonomous vehicles
- Water moving beneath coastal structures
- Slow waves and sea spray

Weather must be appropriate to the current region.

Rain should feel spatial and interact visually with the world.

Snow should feel light and peaceful.

Dust should gradually obscure the environment.

Avoid treating weather as a simple uniform screen-space overlay.

---

# 10. HUMAN PRESENCE AND ENVIRONMENTAL STORYTELLING

The world should contain almost no visible human life.

Do not populate streets or rooftops with crowds.

Avoid large numbers of civilian vehicles.

Avoid bustling city behaviour.

The atmosphere should communicate an advanced civilisation that
continues to function automatically despite its emptiness.

Use environmental details such as:

- Empty stations with active lighting
- Illuminated windows in otherwise enormous dark buildings
- Advertisements playing to nobody
- Unoccupied rooftop landing pads
- Abandoned transportation infrastructure
- Automated maintenance systems
- Occasional distant cargo craft
- Industrial machinery operating without workers
- Flickering signs
- Empty buildings with active digital displays
- Vast transportation corridors with almost no traffic

If autonomous traffic is included, keep it sparse and distant.

Seeing another moving object should occasionally feel significant.

Silence, stillness and negative space are essential parts of the
experience.

Do not mistake emptiness for a lack of environmental detail.

---

# 11. CAMERA AND WORLD PREVIEW

The futuristic vehicle will be implemented in a later phase.

Do not create the flying car or use the existing airplane as its
temporary replacement.

For now, implement a smooth cinematic camera travelling through the
environment.

The camera should allow us to evaluate how the world will look
during actual movement.

Requirements:

- Continuous automatic forward travel
- Smooth, gentle directional changes
- Subtle easing into turns
- Natural acceleration and deceleration where appropriate
- Stable horizon
- Smooth altitude changes
- A strong sense of environmental scale
- Configurable field of view
- Configurable preview speed
- No unnecessary camera shaking
- No constant zooming in and out
- No repetitive cinematic camera cuts

Use a perspective compatible with the future addition of a
third-person flying vehicle.

Keep the main forward route visible.

Reserve enough visual space in the composition for the vehicle that
will eventually appear in the lower-middle portion of the screen.

The preview should already feel immersive even with no vehicle
visible.

Include optional developer-only controls to:

- Pause and resume world movement
- Adjust travel speed
- Jump directly to a specific region
- Preview region transitions
- Inspect the environment with a free camera
- Toggle performance statistics

Keep developer controls hidden during the normal experience.

---

# 12. USER INTERFACE IN THE NEW WORLD

Remove all existing aviation-specific ATC interfaces and controls
from the new futuristic experience.

Do not carry over the previous flight HUD into this mode.

For this development phase, the new world should have an almost
completely unobstructed viewport.

No:

- ATC text panels
- Typing passages
- WPM counters
- Cockpit action cards
- Altitude indicators
- Flight instruments
- Mission overlays
- Floating instructions
- Checkpoint rings
- Racing arrows
- Progress bars
- Decorative crosshairs

Only include a minimal way to pause and return to the home screen.

We will design the appropriate interface for this experience after
the environment has been established.

All existing controls and interfaces belonging to the original
flight experience must continue working inside that experience.

---

# 13. TECHNICAL QUALITY AND PERFORMANCE

Inspect the existing rendering stack and extend it appropriately.

Do not unnecessarily migrate the project to a completely different
framework or game engine.

Prioritise browser performance and visual consistency.

Where appropriate, use:

- GPU instancing
- Modular architectural assets
- Shared geometry and materials
- Geometry merging
- Level-of-detail systems
- Frustum culling
- Distance-based culling
- Object pooling
- Texture atlases
- Procedural material variation
- Efficient shaders
- Baked lighting approximations
- Low-resolution atmospheric passes
- Efficient particle systems
- Dynamic render resolution
- Resource disposal and cleanup
- Floating-origin or camera-relative rendering

Avoid thousands of individual dynamic lights.

Avoid excessive high-resolution textures.

Avoid expensive effects that contribute very little to the final
appearance.

Use geometry and material variation intelligently to prevent
repetition.

Prioritise stable frame pacing and smooth traversal.

Target 60 FPS on capable hardware, with scalable quality settings
for lower-powered devices.

Provide LOW, MEDIUM and HIGH graphics configurations where useful.

The environment should preserve its art direction across quality
settings.

Lowering quality should reduce rendering cost without destroying
the visual identity of the world.

Monitor actual performance before claiming that the target has
been reached.

---

# 14. IMPLEMENTATION APPROACH

Develop this in structured milestones within the existing repository.

## Milestone 1 — Repository and reference analysis

Inspect the codebase and every supplied reference image.

Identify the most important visual characteristics and determine how
to implement them within the existing technology.

Create a concise WORLD_DESIGN.md document containing the environmental
art direction, region definitions and architectural decisions.

Proceed to implementation after the analysis.

## Milestone 2 — Home screen and isolated world preview

Implement the new experience selection screen.

Ensure the existing flight experience remains functional.

Create a separate futuristic environment with automatic camera
movement and no existing ATC interface.

## Milestone 3 — Midnight District

Build the first fully realised environment.

Focus on:

- Architectural variety
- Monumental scale
- Atmospheric depth
- Rain
- Artificial lighting
- Visual composition
- Advertisements
- Smooth camera movement
- Endless generation

Polish this environment carefully.

## Milestone 4 — Holographic District and Amber Expanse

Develop two strongly contrasting regions.

Implement their unique architecture, materials, lighting and
atmospheric effects.

Establish seamless spatial transitions between them and the
Midnight District.

## Milestone 5 — Remaining world regions

Extend the established system to support:

- White Silence
- Flood Barrier
- Industrial Wasteland
- Outer Fields

Ensure these regions contain their own architectural and
environmental characteristics.

A simple fog-colour change is insufficient.

## Milestone 6 — Optimisation and refinement

Test long-duration traversal.

Inspect scenery repetition, rendering performance, memory usage,
geometry continuity, camera intersections, lighting transitions and
overall composition.

Capture screenshots from each completed region using the actual
running application.

Review the screenshots against the supplied references.

Identify significant visual differences and improve the
implementation accordingly.

Do not stop at an attractive static screenshot. Verify the world
while it is moving.

---

# 15. VISUAL QUALITY EXPECTATIONS

The following outcomes are unacceptable as the finished result:

- Randomly generated plain boxes representing the entire city
- Generic neon cyberpunk environments
- Uniform grids of illuminated windows
- Flat-looking fog
- Repetitive architecture every few seconds
- Empty scenes without intentional composition
- Excessive glowing effects
- Cartoon-like futuristic buildings
- Bright arcade colour schemes
- Obvious procedural generation seams
- Static wallpaper backgrounds pretending to be 3D environments
- Constant camera zooms
- Floating objects without believable structural support
- Abrupt environment transitions
- Excessive visual clutter
- Unnecessary interface elements

A simple blockout may be used during development, but continue
refining it into a detailed environment.

Use the supplied reference images as visual benchmarks throughout
development.

When exact visual fidelity is impractical in a real-time browser
environment, prioritise the qualities that have the greatest impact
on the experience:

1. Atmospheric depth and fog
2. Architectural silhouettes
3. Lighting and colour composition
4. Sense of scale
5. Smooth movement
6. Environmental variation
7. Surface detail and smaller decorative assets

The objective is to capture the emotional and visual atmosphere
within a practical real-time implementation.

---

# 16. FINAL ACCEPTANCE CRITERIA

The implementation should satisfy the following:

- Type2Fly opens with an elegant experience selection screen.
- The original aviation experience remains accessible and functional.
- The futuristic experience loads independently.
- The existing ATC interface is absent from the futuristic world.
- No player vehicle has been implemented in the futuristic mode.
- The camera travels continuously through a genuine 3D environment.
- The world can be traversed endlessly.
- Buildings demonstrate meaningful architectural variation.
- Advertisements are integrated into the world.
- The world feels technologically alive but almost completely
  deserted.
- Multiple visually distinct environments are present.
- Environment transitions happen gradually.
- Weather and lighting change dynamically.
- There are no obvious visible generation seams.
- Long-duration traversal does not cause unbounded resource growth.
- Actual in-application screenshots are captured for visual review
  where the development environment supports it.
- Existing functionality has been checked for regressions.
- Any incomplete features or technical limitations are documented
  honestly.

---

# FINAL CREATIVE INTENT

Imagine drifting through an impossibly large futuristic city at
three in the morning.

It is raining.

A distant advertisement changes colour, illuminating an entire
building through the fog.

You pass underneath an enormous concrete bridge. Somewhere below,
a few windows are still glowing.

An autonomous transport vehicle disappears into the darkness.

There are no crowds. No rush-hour traffic. No visible inhabitants.

The city continues operating as if millions of people were still
living there.

Eventually, the rain disappears. The architecture becomes sparse.
The atmosphere turns warmer. Dust begins drifting through the air.

A distant orange sun appears behind the silhouette of an enormous
abandoned structure.

You continue moving forward.

There is no obvious destination and no visible boundary.

The experience should make someone want to keep travelling simply
to discover what the world looks like a little further ahead.

That feeling is the highest creative priority of this development
phase.

Begin by inspecting the repository and reference folder, then
implement the world.