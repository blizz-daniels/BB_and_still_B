export const protagonistIds = ["charles", "reggie"] as const;
export type ProtagonistId = typeof protagonistIds[number];
export const outfitChoices = ["signature", "alternate"] as const;
export type OutfitChoice = typeof outfitChoices[number];

export interface Appearance {
  outfit: OutfitChoice;
  accessory: boolean;
}

export type Wardrobe = Record<ProtagonistId, Appearance>;
export const defaultWardrobe: Wardrobe = {
  charles: { outfit: "signature", accessory: true },
  reggie: { outfit: "signature", accessory: true },
};
