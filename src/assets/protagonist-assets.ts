import { protagonistIds, protagonists } from "../gameplay/characters/protagonist-definitions";
import type { AssetEntry } from "../engine/assets/asset-definition";

export const protagonistAssets: AssetEntry[] = protagonistIds.map((id) => ({
  id: protagonists[id].assetId,
  revisions: [{
    number: 1,
    data: {
      name: protagonists[id].name,
      category: "Character",
      source: "Kings of Kala character art · Tyron tailoring and retargeted Quaternius UAL 1 & 2 Standard",
      license: "Project use · Quaternius motion and hand measurements CC0 1.0",
      content: { kind: "bundled-model", modelId: protagonists[id].assetId },
    },
  }],
}));
