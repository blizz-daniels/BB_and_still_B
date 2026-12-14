import { protagonistIds, protagonists } from "../gameplay/characters/protagonist-definitions";
import type { AssetEntry } from "../engine/assets/asset-definition";

export const protagonistAssets: AssetEntry[] = protagonistIds.map((id) => ({
  id: protagonists[id].assetId,
  revisions: [{
    number: 1,
    data: {
      name: protagonists[id].name,
      category: "Character",
      source: "BB and Still B character art · Hand bind measurements from Quaternius UAL1 Standard",
      license: "BB and Still B project use · Quaternius hand bind measurements CC0 1.0",
      content: { kind: "bundled-model", modelId: protagonists[id].assetId },
    },
  }],
}));
