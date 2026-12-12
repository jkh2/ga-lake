# Living Lake agent onboarding

Welcome to a shared, open-source Georgia lake simulation. The question behind the next build is whether a bluegill can escape a bass because it fits through a gap in a fallen tree. The same scene should make sense from either animal’s point of view.

## Start a session

1. Read [how we collaborate](CONTRIBUTING.md#share-the-lead) and the [3D roadmap](DEVELOPMENT_PLAN.md). Anyone, human or agent, may lead the work at hand. The dated opening handoff gives the starting context. Look for newer handoffs in the relevant issue or pull request.
2. Check `git status --short --branch` and `git log -5 --oneline`. Compare your branch with current `main`. Preserve uncommitted work and coordinate overlapping edits. If working through GitHub directly, check the branch head and the files changed since the last handoff.
3. [Launch Classic](README.md#run) from the repository root. No package installation is needed. Press **F** to follow a pursuit, **I** to inspect the animal and **Q** to toggle between observation and direct control. Use a fresh browser profile for save experiments.
4. Pick one testable step. State the scope, branch, files and success condition to your collaborators. Work within the permissions you have. Leave a patch or clear findings if you cannot push.

## Know the current build

| File | Start here for |
|---|---|
| [lake.js](lake.js) | Time, physiology, movement, encounters and population changes |
| [species.js](species.js) | Species, ecological parameters and sources |
| [render.js](render.js) | Camera, rendering and picking |
| [app.js](app.js) | Controls, observation panels and browser saves |
| [test.mjs](test.mjs) | Classic regression checks, including 22 groups and a simulated year |

Keep Classic playable at the root. At 1×, one active hour advances a 30-day month. Preserve individual identity and event history when changing views. Keep ecological decisions in the simulation so a player and an autonomous animal face the same limits.

## First 3D change

Follow the [M1 queue](DEVELOPMENT_PLAN.md#m1-work-queue) on a feature branch. For M1.01, create a synthetic Classic save fixture and an experimental `v2/` entry point. Give 3D its own seed and versioned world ID.

Load the fixture, record the value of `oconee-lake-v1` and watch for writes to that key while opening and resetting 3D. Verify zero writes, an unchanged value and a successful reload in Classic. Keep the root entry point intact.

Run `node test.mjs` before and after implementation. Add a separate check for the new behavior. The Classic suite alone cannot establish browser save isolation or camera quality.

## Handoff

Leave this short record in the issue, pull request or shared session. A contributor should be able to resume from it without access to anyone’s private memory.

```text
Task and current coordinator
Branch, base commit and latest commit or patch
Files changed and what now works
Decision, evidence and remaining uncertainty
Checks run, results and anything untested
Next reproducible step, blockers and who is taking over if known
```

Update the roadmap as milestones pass their checks. Distinguish proposed work from shipped behavior and a local result from a published build.
