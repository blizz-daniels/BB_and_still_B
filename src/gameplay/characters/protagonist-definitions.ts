export const protagonistIds = ["charles", "reggie"] as const;
export type ProtagonistId = typeof protagonistIds[number];
export const outfitChoices = ["signature", "alternate"] as const;
export type OutfitChoice = typeof outfitChoices[number];

export interface Appearance {
  outfit: OutfitChoice;
  accessory: boolean;
}

export const protagonists = {
  charles: {
    assetId: "CHR-CHARLES-001", name: "Charles", background: "Business Administration",
    skin: 0x77492f, shadowSkin: 0x533321, cheek: 0x925640, lip: 0x5d3327, hair: 0x201915,
    shoulderWidth: 1.05, headWidth: 0.151, height: 1.035,
    accessory: "Watch",
    outfits: {
      signature: { name: "Coral Print", shirt: "#c6543d", trim: "#f3d59d", pants: 0x5c4337, shoes: 0xf2dfb2 },
      alternate: { name: "Palm Print", shirt: "#396352", trim: "#e2c884", pants: 0x4a5550, shoes: 0xe8d4aa },
    },
  },
  reggie: {
    assetId: "CHR-REGGIE-001", name: "Reggie", background: "Computer Science",
    skin: 0x603924, shadowSkin: 0x43281c, cheek: 0x7a4430, lip: 0x56301e, hair: 0x171616,
    shoulderWidth: 0.95, headWidth: 0.145, height: 1,
    accessory: "Glasses",
    outfits: {
      signature: { name: "Khaki Layers", shirt: "#bd9864", trim: "#234d40", pants: 0x353c39, shoes: 0xa2ae88 },
      alternate: { name: "Slate Layers", shirt: "#667986", trim: "#252f40", pants: 0x414247, shoes: 0xd2b383 },
    },
  },
} as const;

export type Wardrobe = Record<ProtagonistId, Appearance>;
export const defaultWardrobe: Wardrobe = {
  charles: { outfit: "signature", accessory: true },
  reggie: { outfit: "signature", accessory: true },
};
