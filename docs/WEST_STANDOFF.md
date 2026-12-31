# West Island | Mixamo standoff

The local district build has the fitted motions installed. The changes are confined to the ambient encounter actors and their sight checks. Use a separate test save and open `/?population=district&inspect=1#play` in development. Dispatch remains rare. Near a live encounter the canvas dataset.localResponse field reports the animation source.

## Applying the update elsewhere

Choose one patch on a clean checkout. Run `git apply --check PATCH` and then `git apply PATCH` using the chosen filename.

- From-Response.patch updates the West Island Response checkpoint fa771f6.
- West-Island-Standoff.patch includes the earlier population work against source snapshot 65091db6654384448f8a3b92ea31739d3e364aa3 (local baseline 4422c74).

The original motion files and fitted data stay private. Use the existing game dependencies and original KOK base motion setup. The optional motion source is the KoK-Character-Creator repository on assets/kala-motion-phase8, revision 3935abfdb8d42852aef2e02d33817e066d52a421. From the game root, supply the private phase8 directory to the installer. The example assumes a sibling checkout named creator.

```sh
node scripts/install-standoff.mjs ../creator/private-assets/animations/phase8
npm run dev
```

Restart Vite or rebuild after installation. The installer verifies the Rifle 8-Way archive and base Mixamo table, uses the existing 22-joint fitter and writes one ignored .kala-cache/standoff.local.bin. It does not change shared character assignments or require runtime downloads. A checkout without this private file keeps the procedural poses. The standard player launch and live deployment remain unchanged.

## Motion sources and playback

| Action | Private Mixamo source |
|---|---|
| Low hold | Rifle 8-Way, Idle Crouching (K167) |
| Crouched aim | Rifle 8-Way, Idle Crouching Aiming (K206) |
| Side movement | Rifle 8-Way, Walk Crouching Left and Right (385 and 386) |
| Raised aim | Rifle 8-Way, Idle Aiming (387) |
| Recoil | Basic Shooter, Firing Rifle (388) |
| Approach | Rifle 8-Way, Walk Forward and Run Forward (344 and 345) |

The rise is a blend between recorded poses. There was no single matching peek-and-fire take in the archive. Each actor has independent movement, aim and recoil clocks. The simulation controls displacement and shot timing. Changing target requires a fresh aim interval before shooting. A simplified car silhouette allows raised shots over the bonnet while blocking lower shots and shots through the cabin. Gunfire retains the existing visual and pressure effects.

The preview is a staged animation review on a simplified street. It includes a closer angle and slower playback for inspecting posture. Physical Android testing and a full-district recording are outside this review.
