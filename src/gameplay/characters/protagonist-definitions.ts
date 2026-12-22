export * from "./wardrobe-schema";

export const protagonists = {
  charles: {
    assetId: "CHR-CHARLES-001", name: "Charles", background: "Business Administration",
    skin: 0x77492f, shadowSkin: 0x533321, cheek: 0x925640, lip: 0x5d3327, hair: 0x201915,
    shoulderWidth: 1.05, headWidth: 0.151, height: 1.035,
    accessory: "Watch",
    outfits: {
      signature: { name: "Onyx & Bone", shirt: "#25262e", trim: "#17171c", pants: 0xeae2d0, shoes: 0x875438 },
      alternate: { name: "Palm Print", shirt: "#396352", trim: "#e2c884", pants: 0x4a5550, shoes: 0xe8d4aa },
    },
  },
  reggie: {
    assetId: "CHR-REGGIE-001", name: "Reggie", background: "Computer Science",
    skin: 0x603924, shadowSkin: 0x43281c, cheek: 0x7a4430, lip: 0x56301e, hair: 0x171616,
    shoulderWidth: 0.95, headWidth: 0.145, height: 1,
    accessory: "Headphones",
    outfits: {
      signature: { name: "Navy & Cargo", shirt: "#293953", trim: "#23304b", pants: 0x827559, shoes: 0xf5efe1 },
      alternate: { name: "Slate Layers", shirt: "#667986", trim: "#252f40", pants: 0x414247, shoes: 0xd2b383 },
    },
  },
} as const;
