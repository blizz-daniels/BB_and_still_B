# Performance budgets

## Kalagun · Chapter One

Low uses a 0.85 render scale, 50 m view distance, culled street groups, nearby residents and no shadow map. The Linux software-rendered route falls below the 30 FPS target. JavaScript heap and live geometry counts only cover part of memory. Measure process and GPU memory, p95 frames, crossing hitches and repeated visits on a physical 4 GB Windows host before certification.

[First-day field report and resume point](KALAGUN_DAY_ONE.md)

The provisional target is 4 GB total system RAM on 64-bit Windows with WebGL 2 graphics, roughly 720p and 30 FPS gameplay, and approximately 1–1.5 GB game-process memory. Validate on a representative lower-spec PC. [Master specification §§72–76](../MASTER_DEV_PROMPT.txt)

Phase 01 records the `bb:app-ready` browser performance entry from navigation start to the first committed menu effects.

Phase 02 measures the rolling mean and slowest interval over up to 120 rendered frames, effective framebuffer size, Three.js draw and resource counters, Rapier body counts, and JavaScript heap where the browser exposes it. JavaScript heap covers part of browser memory. Three.js geometry and texture counts are resource counts. Native process memory, GPU bytes, and long-running gameplay remain separate measurements.

| Preset | Scale | Height ceiling | Shadow map | Camera far plane | Decorative foliage |
| --- | --- | --- | --- | --- | --- |
| Potato | 65% | 540 px | Off | 35 m | Reduced |
| Low | 85% | 720 px | Off | 50 m | Full |
| Medium | 100% | 900 px | 512 px | 70 m | Full |
| High | 135% | 1080 px | 1024 px | 100 m | Full |

Scale uses the viewport's CSS dimensions. The framebuffer height ceiling can lower the effective scale. All presets share the same physics data. [Measured yard results](TESTING_REPORT.md#phase-02--core-rendering-and-physics)

