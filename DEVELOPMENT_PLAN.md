# Living Lake | 3D development roadmap

**Current milestone** · M1, Timber Cove  
**Status** · Planning complete. Implementation has yet to begin.  
**Starting point** · [Classic build af6cac2](https://github.com/jkh2/ga-lake/tree/af6cac21bdf447a9d58d836671a1a741356a412d) · [Run instructions](README.md#run)

[Join the project](CONTRIBUTING.md) · [Agent onboarding and handoffs](AGENTS.md) · [M1 work queue](#m1-work-queue)

**Opening handoff · December 12, 2026.** James asked ChatGPT to coordinate the initial planning. Anyone can take the lead on the next piece. Check current issues and pull requests for work in progress. The first implementation task is M1.01, protecting Classic saves.

## The first experience we want to earn

Take control of a largemouth bass. Swim along a fallen oak, look under its branches, then switch to first person without losing sight of a bluegill. It slips through a gap. Your bass has to turn, take a longer route or give up. Follow the bluegill and see what it remembered. On another encounter, the bass might catch it.

This is the first end-to-end test of the lake. The terrain, the animals’ bodies and their decisions determine the outcome. Keep this scene as a repeatable test as the world grows.

## What carries forward

- Keep Classic playable with its 22 groups, plankton lens, field guide, food history and browser save. Build the 3D experience alongside it under an experimental entry point, initially on a feature branch. Leave the live default alone during development.
- Keep the clock. One active hour at 1× advances one 30-day month. Pause and hidden tabs stop time. Separate visible swimming and strike timing from aging and seasonal change. At high speed report any approximations in encounter modeling.
- Keep the identity of each animal across camera changes, distance, saving and reloading. Keep the option to observe, take control, surrender control and follow the predator after death.
- Preserve the first build’s natural colors and field marks. Use the existing illustrations in the guide and as references for new models. Prioritize a convincing side view, then check the head, belly, back and turning profile.

| Largemouth bass | Bluegill | Threadfin shad |
|---|---|---|
| ![Original largemouth bass](art/0.webp) | ![Original bluegill](art/1.webp) | ![Original threadfin shad](art/6.webp) |
| Broken dark stripe, heavy lower jaw | Deep body, blue cheek, ear spot | Silver flank, shoulder spot, forked tail |

## Delivery sequence

The dimensions, control bindings, species order and performance budgets below are initial design choices. Record changes here as playtests reveal what works. Finish each milestone with a playable build, a short observation and the results of its tests.

| Milestone | What the player can do | Evidence needed to advance |
|---|---|---|
| **M1 · Timber Cove** | Explore a continuous 100 × 100 m cove from the surface to a proposed 12 m channel. Travel around a log, over a shelf and under a root arch. | Complete the six-direction route below. Test bodies cannot pass through solid scenery. Classic still loads its original save. |
| **M2 · One living bass** | Swim as a fully modeled largemouth bass, toggle first and third person, or watch it move independently. | Match the reference from the side. Show a full turn, steady hovering, a burst, braking and recovery. Switching views preserves the same position, heading, energy and target. |
| **M3 · The first hunt** | Play either bass or bluegill. Hide, pursue, lose sight of prey, break off or strike. | Demonstrate a clean escape and a successful capture under different starting conditions. Prevent bites through wood. A capture produces exactly one death, one meal and a traceable record. |
| **M4 · A working food web** | Follow a school of threadfin shad, inspect a feeding patch and watch young fish grow into new diets. | Show that a depleted patch affects nearby feeding and can recover. Compare two matched runs with different food availability. Trace a meal from a resource patch through prey to bass. |
| **M5 · Bottom and shoreline** | Walk a crayfish over stones, follow a bullfrog through metamorphosis and take a slider from deep water onto a basking log. | Each species passes its own movement and survival tests below. Its body meets the substrate or the waterline at the point of contact. |
| **M6 · A persistent lake** | Travel from Lily Shallows through Timber Cove to River Channel without a scene reset. Leave a tagged fish, return later and inspect its history. | Cross habitat boundaries and reload without duplicate animals or lost events. Run a model year across several seeds and publish the counts and failure cases. |
| **M7 · First optional species pack** | Preview and add one new ecological relationship to a copy of an existing world. | The core lake runs independently. Install, reload, upgrade, restore and missing-pack tests pass. No duplicate introductions or silent deletions. |

### M1 work queue

Start with the following tasks in order. Keep the first change small enough to review independently.

- [ ] **01 · Protect Classic.** Run `node test.mjs`. Add a Classic save fixture and a separate `v2/` entry point. Verify that opening or resetting 3D never writes to `oconee-lake-v1`. Add a seed and a separate versioned world ID for 3D.
- [ ] **02 · Give the world physical dimensions.** Use meters, horizontal X/Z, positive Y upward, water surface at Y = 0. Give bodies position, velocity, orientation and collision dimensions. Test motion along each axis at two frame rates.
- [ ] **03 · Construct the cove.** Build a sloped bed, shoreline, weed bed, rock shelf, root arch and submerged oak. Place recognizable landmarks. Use the same geometry for swimming limits, cover and visibility queries. Provide an open passage and a narrow refuge.
- [ ] **04 · Put the player in the water.** Add the free camera, pointer release, heading, depth and an optional minimap. Add a simple bass-sized test body with collision and a following camera. Fit the camera to tight spaces without letting it see through rocks.
- [ ] **05 · Run the route.** From the shallows descend under the arch, back out, strafe both ways around the oak, rise above the shelf and return to the same landmark. Repeat looking down from above. Check the surface, bottom, narrow gap, boundaries and camera near walls. Save a short recording and a frame-time report.

**M1 exit:** the cove is interesting to navigate before adding a school of fish. If the route feels flat or the camera clips, fix those issues before detailing the bass.

## Movement and appearance

| Input | Proposed 3D mapping |
|---|---|
| Mouse | Look and steer. Ease the animal toward the intended heading at its own turn rate |
| W / S | Move forward or brake. Reverse freely in observer mode. Use species-appropriate movement in animal mode |
| A / D | Move sideways in observer mode. Turn or maneuver as an animal |
| Space / Ctrl | Rise or descend within the animal’s abilities |
| V / Alt | Toggle first and third person / hold to look around without steering |
| Shift / E | Burst / perform a species action such as feeding |
| Q / F1 | Toggle autonomy / enter or leave free observation |
| I / F / G | Inspect an individual / open the food web / open the field guide |
| P / Esc | Pause / release the pointer or close a panel |

Classic keeps its controls. Show the active layout on screen and allow remapping. In first person, position the camera near the eyes and stabilize the horizon. Describe this as a playable viewpoint until a species’ visual system is separately modeled. In third person, allow an orbit and adjustable follow distance. Neither view changes the animal’s senses or reach.

**Proposed M2 workflow.** Sculpt, texture and rig the first bass in Blender. Share the editable source, texture credits, scale and export settings so another artist can reproduce the model. Export a [glTF binary (.glb)](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html) and load it with the [Three.js GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) matching the renderer version. Verify length in meters, bone motion and fin transparency in the browser. Keep hunger, perception and movement rules independent of the renderer.

**Engine decision after M2.** Record a 60-second pass beside the submerged oak, including a tight turn, a burst, recovery and a switch between first and third person. Compare the in-browser fish with a Blender reference under similar lighting. Log the device, resolution, backend and frame times. If the result misses the visual or performance targets, isolate the cause first. If a rendering limit persists, try that same shot in Unreal Engine before considering a port. Compare access for players and contributors alongside image quality and speed.

**Bass art review.** Build a rigged body with articulated spine, jaw, gill covers and separate fins. Use a GLB model with color, normal and roughness textures, translucent fin membranes and an eye that catches the scene light. Start with the original markings. Check the silhouette beside the Classic fish at the same length. Rotate it under moving light and inspect it against dark and bright water. Reject rectangular edges, mirrored markings that pop when turning, sliding fins and light that stays painted onto the body. Record source, rights and attribution for every new asset.

**Movement review.** Drive body bends from acceleration and turning, fin adjustments from station holding, and gill motion from respiratory demand. Let the bass coast between tail beats. Tie a burst to energy use, oxygen demand and a visible recovery. Watch one minute without the controls or labels. A viewer should be able to tell when a fish is resting, tracking prey or recovering.

## Build the food web from the bass outward

Choose each addition by the ecological question it answers. The first six 3D animals already have Classic counterparts. Their first 3D release is part of the proposed core roster.

| Addition | What changes in the lake | Test to keep |
|---|---|---|
| Largemouth bass | Match prey choice to life stage, hunger, mouth opening, distance and pursuit cost | Fry feed on small resources. Larger bass can pursue appropriate fish. Reject prey too deep-bodied to swallow |
| Bluegill | Cover becomes useful. Individuals forage near plants and evade larger fish | A small body clears a gap that blocks a bass. A fleeing fish remembers the dangerous spot for a limited time |
| Threadfin shad | Plankton patches attract schools and schools attract predators | A threat splits a school. Survivors can regroup and deplete a local patch |
| Red swamp crayfish | Bottom debris and rock shelters become resources | Place feet against terrain, probe with antennae, shelter during a molt and tail-flip away from danger |
| American bullfrog | Shallow margins connect grazing tadpoles to adult ambush predators | Diet, propulsion and breathing change at metamorphosis. Adults can take suitable small prey and be taken by sufficiently large bass |
| Yellow-bellied slider | The waterline connects air, heat, food and shelter | Surface for air, paddle, climb a reachable log, bask based on temperature, then dive and resume foraging |

**Below individual scale.** Track phytoplankton, zooplankton, insect larvae, plant food, detritus, nutrients and dissolved oxygen in local water or bed patches. Begin with a small grid and measure cost before increasing resolution. Light and nutrients support growth. Grazing removes food and waste returns material to the lake. Keep resource balances nonnegative. A magnified sample can illustrate the patch. Label it as a sample and never invent a permanent individual ID for a quantity of food.

**One set of rules for players and autonomous animals.** Evaluate perception, reachable space, ability to swallow, strike distance and energy cost in shared simulation code. Use local visibility, cover and recent experience. Give each major animal a persistent ID, age, parents when known, length, condition, physiological reserves, injuries and time-stamped observations. Model life stage, current activity and physiological condition separately. Make each meaningful state affect survival, movement or reproduction. The inspector should explain a decision in plain language, such as “Lost sight of the bluegill behind the root.”

**Life-cycle test for M4–M6.** Start with a tagged nest. Let temperature, season, shelter and parent condition affect spawning and egg survival. Track yolk reserves, first feeding, juvenile diet changes, maturity, reproduction and death. Run the same seed with and without accessible nursery cover. Record survival and cause of death rather than forcing either result. In a separate controlled run with adequate food, verify a complete generation, trace parent and offspring IDs after reload and follow the fate of a carcass into the detritus pool. Keep internal physiology inspectable and distinguish simulated organ functions from anatomical illustrations.

**Research policy.** For each species, record the geographic evidence, diet by size, habitat, seasonal behavior, reproduction, uncertainty and source links. Distinguish Lake Oconee observations from regional analogues and tuning choices. The [Georgia DNR forecast](https://storymaps.arcgis.com/stories/e7d44ce4bc054728b6ab131b2b8d98e9) and [Georgia Power survey](https://www.georgiapower.com/content/dam/georgia-power/pdfs/company-pdfs/wallace-dam/Fish-and-Aquatic.pdf) anchor local context. Use the [NC State pond guide](https://content.ces.ncsu.edu/pond-management-guide) for the broad bass diet shift and [Hambright’s prey selection study](https://academic.oup.com/tafs/article-abstract/120/4/500/7891678) for the role of mouth width and prey body depth. Check local applicability before assigning a threshold.

## Engineering decisions

| Current constraint | Planned change |
|---|---|
| [lake.js](lake.js) calculates position along a strip. The third coordinate contributes to distance but has no travel velocity | Separate world state, 3D movement, habitat queries and ecology. Spatially index nearby bodies. Use a fixed simulation step and interpolate poses for rendering |
| [render.js](render.js) projects cutouts into a side view | Keep Three.js. Build depth-tested terrain and rigged close-up animals. Use simpler models farther away. Target WebGPU and WebGL 2, with a clear route back to Classic on unsupported devices |
| [species.js](species.js) uses array indices for identity | Start M1 with stable namespaced keys such as `core:largemouth_bass`. Keep animal IDs separate from species keys. Resolve keys for diets, artwork, saves and event logs |
| [app.js](app.js) stores one Classic world per browser origin | For 3D use versioned snapshots in IndexedDB with export, import and rollback. Store world seed, random generator state, time, pack versions, entities, patches, memories and event history. Test restoring into a fresh browser profile |
| [test.mjs](test.mjs) expects exactly 22 Classic groups | Retain this regression check. Add a separate 3D suite that checks unique keys, valid references, legal movement, resources, save round trips and pack combinations |

**Scale after measurement.** Keep critical interactions at full resolution. Reduce update frequency for distant individuals while retaining their identity. Reconcile elapsed time, deaths and births exactly once when they return. Start performance testing with one bass, 24 bluegill and 100 shad. Record hardware, resolution and backend for a repeatable 60-second route. Initial desktop target at 1080p is 60 fps with 95% of frames under 33 ms. Treat this as a proposed budget. Investigate WebAssembly or GPU computation only when measurements identify a specific bottleneck.

**Ecology checks.** Use five fixed seeds for the annual test. Record counts by species and age, starvation, predation, breeding, arrivals and departures. Verify that starting population plus births and arrivals minus deaths and departures equals the final count. Compare a closed cove with an open one. Log immigration explicitly so replacement animals cannot hide a failing food web. Compare accelerated runs with a normal-speed sample. Investigate unexplained differences.

## Optional species packs

Design the loading rules early. Build a pack manager after the base ecosystem works. The core food web must complete its life cycles with no extra downloads.

**Pilot idea — After Dark.** Introduce the channel catfish to 3D with a low-light foraging scenario, barbel-driven food search, bottom movement, a field guide entry and an experiment comparing nighttime activity with daytime activity. It remains available in Classic. Offer this pilot free with the open-source project. Document the terms for every included asset so others can reuse the pack.

1. A pack declares a permanent ID, version, compatible simulation versions, required habitats, dependencies, species keys, food relationships, asset licenses, source notes, population limits and tests. Use data and vetted built-in behaviors.
2. The player sees what the addition eats, what may eat it and how it may affect existing populations. Show unavailable habitats and conflicts before changing the lake.
3. Validate dependencies and create a rollback snapshot. Start a new lake or introduce a bounded population into a copy of an existing one. Record the date, location and founder IDs. Reopening never releases founders a second time.
4. Preserve existing saves when a pack is missing. Offer restoration of the matching version or the pre-install snapshot. Never silently remove living animals or rewrite their histories.
5. Compare base-only and expanded worlds using the same starting conditions. Reject broken diets, missing assets, duplicate IDs and unintended dependence on other packs. Explain significant population changes in the release notes.

## How we follow this plan

Use the first unchecked M1 task as the next work item. After each playable milestone, record the commit, test results, what felt convincing, what broke immersion and the next change. Keep Classic available until the 3D build passes the hunt, persistence and performance checks. Review the transition together before changing the default experience.

Defer multiplayer, a complete reservoir map and individually simulated microscopic populations until the core experience warrants them.
