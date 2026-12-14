import type { AssetEntry } from "../engine/assets/asset-definition";
import { vehicleModels } from "../gameplay/kalagos/vehicle-definitions";

export const vehicleAssets: AssetEntry[] = Object.values(vehicleModels).map(({ assetId, name }) => ({
  id: assetId,
  revisions: [{
    number: 1,
    data: {
      name,
      category: "Vehicle",
      source: "Original BB and Still B vehicle kit",
      license: "BB and Still B project use",
      content: { kind: "bundled-model", modelId: assetId },
    },
  }],
}));
