# Kings of Kala development instructions

- Start every development session by reading [MASTER_DEV_PROMPT.txt](MASTER_DEV_PROMPT.txt) in UTF-8 and consulting the sections that govern the task. Recheck it when making creative, technical, or phase-scope decisions. The project owner is the Creative Director and the master specification records the approved design.
- Read [the progress tracker](docs/PROGRESS_TRACKER.md), [the decision log](docs/DECISION_LOG.md), [known issues](docs/KNOWN_ISSUES.md), and the relevant domain documents before editing.
- Follow the sequence in the [roadmap](docs/DEVELOPMENT_ROADMAP.md). Inspect existing work, define acceptance criteria, implement through normal entry points, run relevant checks, inspect rendered work, and record the observed results.
- Keep the engine, life simulation, and game-specific content modular. Preserve compatible saves and permanent asset identifiers. Use versioned formats and deterministic fixtures where applicable.
- Target offline single-player on Windows with a 4 GB system RAM floor to validate. Keep development tools out of the player menu and load future editor modules on demand.
- Keep unimplemented destinations hidden or clearly unavailable. Record blockers and test coverage honestly.
- Update the permanent documentation and record a Git checkpoint for each completed phase. Run `npm run check` and `npm run test:e2e` for changes to the application foundation.

- For district work, start with the [West Island transformation formula](docs/district-development/WEST_ISLAND_TRANSFORMATION_FORMULA.md). Use its local identity, journey and handoff checks alongside [the district development standard](docs/district-development/DISTRICT_DEVELOPMENT_STANDARD.md). Check the actual local address inventory and carry the district-specific acceptance results into the handoff.
