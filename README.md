# Lake Oconee · Living Lake

Living Lake is a free, open-source simulation of a Georgia freshwater ecosystem. Follow a bluegill through the weeds, take control of a bass, or trace a meal back to plankton.

**[Play Living Lake](https://jameskeithharwood.com/ga-lake/)** · [Run locally](#run) · [3D roadmap](DEVELOPMENT_PLAN.md) · [Contribute](CONTRIBUTING.md) · [Agent onboarding](AGENTS.md) · [MIT license](LICENSE)

James Keith Harwood II and ChatGPT started Living Lake as a gift to everyone. Humans and AI agents are welcome to explore, teach, build and lead work together. The playable side-view edition is **Classic**. Our next milestone is a freely explorable 3D Timber Cove.

The original build draws inspiration from [Primordial-Sim](https://github.com/jkh2/Primordial-Sim) and [Peter Vidani’s ocean simulation](https://x.com/pter/status/2131511624758669562). It uses its own simulation rules, interface and art.

![Sunlight under the surface in Timber Cove](art/cove.webp)

## First dive

[Open the lake](https://jameskeithharwood.com/ga-lake/) in your browser. No account or installation is required. Your lake saves in this browser on this site. A save from another site stays there.

The camera opens on a largemouth bass. Give it a moment to act independently, then try these observations.

1. Press **F** and select an animal under **Live pursuits**. Watch its target. Does it catch up, lose the prey in cover, or switch targets?
2. Press **M** to follow a water flea. Press **I** to see its age, energy, body functions and individual history. **M** returns you to your previous animal when it is still alive.
3. Press **G**, choose a threadfin shad, and select a living individual. Find a school. If your animal is eaten, choose **Follow predator** to continue tracing its path.
4. Open **Food web** again. Compare the illustrated example to the longest recorded chain. The latter comes from actual meals in this run. Each consumer carries its prey’s most recent recorded chain. It is a partial history, not a complete accounting of energy.
5. Use **60×** to watch a month pass in a minute. At **1×**, one active hour advances one 30-day month. Time stops while the tab is hidden. The inspector stays live, while the field guide, food web and settings pause the lake.

## Run

No build or package installation is needed. Serve the folder containing index.html over HTTP. For example, on Windows with Python installed, run the following from the repository root.

```powershell
py -m http.server 8080
```

Open [localhost on port 8080](http://localhost:8080/). On macOS or Linux use `python3 -m http.server 8080`. The repository root can also be served as a static GitHub Pages site. Use HTTPS or localhost for WebGPU. Three.js selects an available GPU backend, with a Canvas fallback when the browser lacks GPU acceleration. Artwork, type and dependencies are bundled locally.

The simulation autosaves on this browser and origin. Changing devices or moving between localhost and a hosted URL opens a different world. **Settings → Start a new lake** replaces the current save after confirmation. One tab at a time is recommended.

## Controls

| Input | Action |
|---|---|
| W A S D or arrows | Take control and steer. Up swims toward the surface |
| Shift while moving | Burst at a higher metabolic cost |
| E | Feed if suitable prey or forage is within reach |
| Q | Switch between direct control and observation |
| Tab or Shift + Tab | Cycle through resident groups |
| G | Search the field guide and select a specific individual |
| I | Inspect anatomy, life cycle and memory |
| F | Open live pursuits, recent meals and population counts |
| M | Switch between the lake and the magnified plankton sample |
| L | Toggle identification labels |
| H | Hide or restore the interface |
| Space / Escape | Pause or resume / close a panel |
| Pointer or touch | Select an organism, drag in water to steer, double-click empty water to feed |

## Community and model

- **Fish** include largemouth bass, bluegill, channel catfish, black crappie, longnose gar, redear sunfish, threadfin shad, common carp, white bass, yellow perch, blue catfish and green sunfish.
- **Other animals** include yellow-bellied sliders, American bullfrogs, red swamp crayfish and two-ridge ramshorns.
- **Zooplankton** include water fleas, cyclopoid copepods and rotifers.
- **Primary producers** include green flagellates, pennate diatoms and spiny colonial green algae.

Each individual has an ID, age, body size, energy, oxygen supply, reserves, waste load, tissue condition, reproductive state and event history. Food and danger locations influence animal movements. Cellular history represents prior states. It makes no claim about cognition.

The model combines six to eight developmental stages per group with changing physiological and behavioral states. Examples include nest guarding, feeding, molting, surfacing, escape and low oxygen. Fish fry have a different diet from many adults. Bullfrogs change diet and breathing mode at metamorphosis. Eggs are observable until hatching. Movable organisms can be steered, including plankton whose motion would largely be passive in nature.

### Evidence and limits

The 120 m side-view transect, habitat names, bathymetry, visibility and three illustrated underwater environments are fictional. The local fish community and pumped-storage currents informed the scenario. Plankton are representative groups modeled at genus level. Inclusion of a regional species does not establish a verified occurrence in this cove.

This is a teaching prototype. Circulation, digestion, gas exchange, waste clearance, reserves and photosynthesis use linked relative indices. There are no complete organ reconstructions or calibrated hydrodynamics. Seasonal temperatures, oxygen, encounters, growth, recruitment and survival are scenario assumptions. Sizes and motion are adjusted for visibility. Eggs and tadpoles have separate representations. Some early stages share adult artwork. Three.js uses textured relief meshes with a moving midline for fish. The camera remains side-on.

The cove exchanges organisms with open water when local numbers fall. Food pools stand in for insect larvae, biofilm, debris and nutrients. Small groups of offspring stand in for larger clutches. Population counts are simulated individuals rather than field density estimates. Fast-forward coarsens movement and encounters, so different speeds can change outcomes. The calendar uses twelve 30-day months.

### Research starting points

- [Georgia DNR fishing forecast](https://storymaps.arcgis.com/stories/e7d44ce4bc054728b6ab131b2b8d98e9) covers Oconee current reversals, reservoir context and prominent fish.
- [Georgia Power fish and aquatic resources study](https://www.georgiapower.com/content/dam/georgia-power/pdfs/company-pdfs/wallace-dam/Fish-and-Aquatic.pdf) covers fish sampling and life-history information in Tables 7 and 10.
- [Georgia DNR freshwater identification](https://georgiawildlife.com/fishing/identification) supplies field marks, regional names, ranges and feeding habits.
- [Early Oconee zooplankton survey](https://www.researchgate.net/publication/229628653_ZOOPLANKTON_COMMUNITIES_OF_A_NEW_PUMPED_STORAGE_RESERVOIR), [Georgia College watershed study](https://kb.gcsu.edu/fac-staff/310/) and [EPA phytoplankton overview](https://www.epa.gov/national-aquatic-resource-surveys/indicators-phytoplankton) inform the microscopic community.
- The in-app research panel links additional species accounts from Animal Diversity Web, USGS and Freshwater Gastropods of North America.

## Development

- `lake.js` implements the clock, environmental conditions, individual physiology, spatial searches, movement, encounters, reproduction, immigration and mortality.
- `species.js` holds the roster, scenario parameters, notes and references.
- `render.js` implements camera tracking, rendering, hit detection, water effects and the schematic locator.
- `app.js` manages input, field guide, observation tools, sound and local persistence.
- `art/` contains original AI-generated illustrations prepared for this project. `vendor/` includes Three.js, Manrope, Source Serif 4 and license notices. Icons use Lucide.
- Run `node test.mjs` with a recent Node.js release. Tests check movement, air replenishment, frog development, a controlled four-link feeding chain, serialization, identity, accounting, bounded physiological values and an accelerated year.

Promising next research work includes checking rates against seasonal reservoir samples, separating settlement and dispersal by species, modeling oxygen and turbidity feedback from algal growth, and replacing shared juvenile artwork with stage-specific anatomy.

## License and credits

We offer the original project code, documentation and illustrations in `art/` under the [MIT License](LICENSE) to the extent we hold rights in them. You can study, modify, share and sell copies, including as part of another project. Include the copyright and permission notices with copies or substantial portions. We'd love to see what you build. Sharing changes back is optional.

Bundled third-party works retain their own terms. Keep the corresponding notices when redistributing them.

| Bundled work | Files | License and credits |
|---|---|---|
| Three.js | `vendor/three.core.min.js`, `vendor/three.webgpu.min.js` | [MIT](vendor/THREE-LICENSE.txt) |
| Lucide icons, including Feather designs | SVG shapes in [icons.js](icons.js) | [Lucide ISC and Feather MIT](vendor/lucide-license.txt) |
| Manrope | `vendor/manrope.woff2` | [SIL Open Font License 1.1](vendor/manrope-license.txt) |
| Source Serif 4 | `vendor/source-serif-4.woff2` | [SIL Open Font License 1.1](vendor/source-serif-4-license.txt) |

External research and inspiration links point to works under their respective terms.
