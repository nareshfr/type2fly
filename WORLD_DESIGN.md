# Afterlight environmental design

The full brief is in [futuristic world version.md](futuristic%20world%20version.md). AFTERLIGHT is a configurable working title. The journey should make the viewer curious about the next bend. Its emotional rhythm comes from moving between enclosure and exposure. An empty service deck with one operating lamp can establish both the size of a tower and the absence of its inhabitants.

## Reading the references

Paths below are relative to `visuals ref/`. Numeric IDs are the final digits of `blade-runner-2049-2017-326-*.jpg`. All twelve top-level images and all five mock references were inspected.

| Images | Observed composition | Direction for original work |
| --- | --- | --- |
| Art Dept 13, 29328 | A solitary moving-scale silhouette hangs above dark, broken lowlands. Water cuts through the ground. The horizon is almost erased in 29328. | Give industrial outskirts room to breathe. Let a single moving light establish distance. |
| Art Dept 14 | The underside of a long viaduct fills the upper frame. Successive piers lose contrast in grey air. | Build spans with depth, joints and supports. Use the approach to a pier to reveal the next vista. |
| Art Dept 4 | Statues, a low pyramid and distant verticals emerge at different depths in gold dust. A small foreground figure provides scale. | Amber Expanse needs isolated, original monumental silhouettes and large gaps. |
| 28952, 28962 | Concentric field arrays fade into mist around thin masts. In the second image, a bare branching form recedes behind a sharp dark foreground silhouette. | Outer Fields can use landscape-scale repetition. Vary overlap and visibility with distance. |
| 29032, 29033, screenshot PNG | Broad dark masses carry just a few bright projections. A projecting tower cap reads clearly in silhouette. The upward view puts cyan and pink planes on opposite sides of a dark opening. | Place displays on selected architectural faces. Spill their colour into nearby mist and wet edges. |
| 29081, 29135, 29136 | A pair of green-white vertical lights frames a nearly black recess. An aerial city view layers uneven rooflines and tiny points of light. A vast curved illuminated ceiling casts broad shafts into an empty hall. | Alternate intimate recesses, skyline reveals and covered transit spaces. Keep the travel camera level through these compositions. |
| mock/ Midnight pair | The neo-city view has a projecting amber-lit service deck, close dark walls and a distant bridge above a deep void. The holographic view has stacked spans and immense translucent colour fields. | Midnight District uses warm lights to trace usable ledges. In Holographic District the display itself becomes a major source of light. |
| mock/ Amber Ruins, Whiteout, Flood Barrier | Amber roads converge between battered sloping pylons under a weak sun. White terraces have legible snowy lips against a near-white horizon. Oblique seawall buttresses lead past breakers toward one warm opening. | Change structure, materials and sightlines in each region. Keep the lower-middle route clear. The depicted craft is a scale reference. |

Industrial Wasteland has no dedicated named mock. Use the lowland panoramas for spacing and the specification for cranes, spoil heaps, machinery and grey-green steam. In every region use original architecture and advertisements. The reference files are review material.

## Traversal and rendering decisions proposed for review

Use the existing WebGL 2 / Three.js stack with an independent scene owner, camera, resource cache and clock. Keep logical travel distance and integer section IDs outside the renderer. Generate each section from a journey seed and its index. Shared spline knots and tangents determine both neighbouring boundaries. Reserve a swept clearance envelope around the path before placing structures. Arrange foreground services, mid-distance spans and skyline silhouettes around authored turns, constrictions and reveals.

Keep a bounded window of sections. Build the next section incrementally beyond the visible horizon, recycle trailing instance buffers, release section-owned resources and periodically shift the render origin. Choose a distant landmark across several sections so local variation still feels geographically connected. Blend regional weather, exposure, wetness and light over distance. Introduce the next region's building families spatially. Start with the brief's configurable 2–4 minute regions and 20–45 second transitions.

Instance modular bays, piers and service details by section and material. Use coarse distant silhouettes, shared material atlases, directional and height-dependent fog, sparse emissive masks and baked contact shading. Add local mist cones and a low-resolution selective bloom pass only after silhouettes read in motion. For wet surfaces start with roughness variation and approximate environment reflections. Bound weather particles around the camera in world space. Keep distant lights inexpensive and reserve shadow casting for prominent nearby geometry.

Phase 2 validation should cross several origin shifts on a fixed seed. Log live sections, renderer geometries/textures, draw calls and frame-time percentiles after warm-up, then revisit the same route for clearance and seams. Shader compilation, transparency overdraw, shadow maps and render-target resolution can all produce stalls. Set quality tiers using measurements on named hardware. Keep silhouette, distance layering and palette legible at every tier.
