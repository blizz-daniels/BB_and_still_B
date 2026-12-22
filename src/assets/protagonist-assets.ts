import { protagonistIds, protagonists } from "../gameplay/characters/protagonist-definitions";
import type { AssetEntry } from "../engine/assets/asset-definition";

export const protagonistAssets: AssetEntry[] = protagonistIds.map((id) => ({
  id: protagonists[id].assetId,
  revisions: [{
    number: 1,
    data: {
      name: protagonists[id].name,
      category: "Character",
      source: "KoK Character Creator · Retargeted Quaternius UAL 1 & 2 Standard",
      license: "Project use · Quaternius motion and hand measurements CC0 1.0",
      content: { kind: "bundled-model", modelId: protagonists[id].assetId },
    },
  }],
}));
