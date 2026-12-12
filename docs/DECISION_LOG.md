# Decision log

## Phase 01

- Start with the browser host and the approved TypeScript, Vite, React, Zustand, Vitest, and Playwright stack. Introduce later dependencies when their systems can run and be tested.
- Make the first persistent document the menu preferences. IndexedDB writes commit before the preferences are applied. The shared save repository interface establishes the future host boundary.
- Ship development and player previews from one application entry point, using Vite modes. Studio menu entries appear only in the development edition. Modal menu settings and credits are the first interactive destinations.
- Keep key art in `src/assets/` for local bundling and register its provenance separately. Use the original lion emblem as an independent reusable vector.

