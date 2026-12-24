# Type2Fly — Integrated Visual Rendering Upgrade

Before proceeding, read `futuristic world version.md`, `WORLD_PROGRESS.md`, `AGENTS.md`, and inspect the current implementation.

This is an extension to the integrated playable-version plan, not a new sequence of environment-only development phases.

The objective is to substantially improve the visual quality of the futuristic mode while simultaneously completing its playable flying vehicle, movement systems, typing-based controls and endless gameplay loop.

## Art direction

Create an original, cinematic, atmospheric science-fiction world inspired by the visual language of dystopian futuristic cinema.

The world should communicate immense architectural scale, isolation, technological advancement, environmental decay and an almost dreamlike atmosphere.

Avoid environments that resemble generic low-poly cities, wireframe simulations, randomly placed rectangular buildings or excessively saturated neon party environments.

Use the existing reference folder as the primary visual direction.

## Rendering and environmental techniques

Evaluate the existing rendering pipeline and introduce the following techniques where appropriate:

1. Procedural textures for concrete, metal, glass, dirt, rust, moss and architectural surfaces.
2. Physically based materials with appropriate roughness, metallic, normal and emissive properties.
3. Ambient occlusion to establish believable contact shadows and structural depth.
4. Soft shadows, using PCSS or a performant approximation where appropriate.
5. Volumetric lighting or efficient volumetric-style approximations for illuminated atmospheric haze.
6. Bloom for emissive advertisements, vehicle lights, windows and neon infrastructure.
7. Particle systems for rain, snow, dust, mist, industrial steam and water spray.
8. Atmospheric perspective that progressively reduces contrast and visibility across distance.
9. Procedural architectural detailing, including structural panels, machinery, vents, antennas, recessed windows, service platforms and pipes.
10. Displacement, normal or bump mapping for weathered terrain and architectural surfaces.
11. Planar or environment-based reflections for appropriate wet surfaces and bodies of water.
12. Flow maps for animated water currents, ripples and foam.
13. Fractal vegetation and alpha-masked foliage for districts where natural reclamation is appropriate.
14. Cinematic tone mapping, carefully restrained film grain and district-specific color grading.

Do not implement an effect merely to satisfy this checklist. Every effect must contribute meaningfully to the visual target.

## Architecture and scale

Improve the procedural building-generation system so the city contains visually recognizable architectural compositions rather than repetitive boxes.

Introduce a combination of:

- Massive megastructures
- Layered building silhouettes
- Large industrial facades
- Elevated infrastructure
- Bridges between structures
- Mechanical rooftop details
- Recessed architectural sections
- Original animated advertising panels
- Distant skyline silhouettes

Use varying levels of geometry detail depending on distance from the player.

## Flight experience

When integrating the flying vehicle, ensure the environment is designed around the experience of moving through it.

Use motion parallax, smooth chase-camera inertia, speed-dependent field of view and subtle atmospheric feedback to communicate speed, scale and altitude.

The final visual assessment must be performed from the actual gameplay camera, with the flying vehicle present and moving through the world, rather than solely through static environmental previews.

## Performance requirements

The world must remain endless and suitable for real-time gameplay.

Use instancing, object pooling, level-of-detail systems, chunk streaming, frustum culling and efficient shader/material reuse wherever applicable.

Introduce configurable rendering quality settings.

Avoid unnecessarily expensive global effects or rendering approaches that scale poorly as the world expands.

Measure actual performance instead of assuming the implementation is optimized.

## Execution strategy

Prioritize a complete playable experience and a strong visual identity over individually completing every environmental technique.

Implement the most impactful improvements first:

- Vehicle and core gameplay integration
- Architectural depth and detailing
- Atmospheric perspective
- Materials and lighting
- Cinematic color grading
- Bloom and environmental weather

Defer specialized terrain, vegetation, water and reflection systems until they are relevant to the corresponding district.

Do not rebuild working systems unnecessarily. Preserve the existing aviation mode and functional typing mechanics.

Do not request approval for every individual rendering technique. Work toward a coherent, integrated playable milestone, documenting major changes and unresolved issues in `WORLD_PROGRESS.md`.

Validate the final implementation using actual gameplay, representative screenshots and performance testing.

The goal is not another technically complete but visually underwhelming environmental draft.

The goal is a visually compelling, playable futuristic Type2Fly experience.