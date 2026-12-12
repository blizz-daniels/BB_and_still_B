# Performance budgets

The provisional target is 4 GB total system RAM on 64-bit Windows with WebGL 2 graphics, roughly 720p and 30 FPS gameplay, and approximately 1–1.5 GB game-process memory. Validate on a representative lower-spec PC. [Master specification §§72–76](../MASTER_DEV_PROMPT.txt)

Phase 01 records the `bb:app-ready` browser performance entry from navigation start to the first committed menu effects. It is a shell startup measurement. The 3D phases will measure frame timing, CPU and memory where available, scene and physics counts, loading, and long-session growth. See the [testing report](TESTING_REPORT.md) for measured results.

