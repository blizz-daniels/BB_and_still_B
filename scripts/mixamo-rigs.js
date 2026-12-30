import {createLead,createSkin,neighbourRecipe,boneNames} from "../src/gameplay/kalagun/cast/model";
import {neighbours} from "../src/gameplay/kalagun/neighbours";
import {defaultWardrobe} from "../src/gameplay/characters/wardrobe-schema";
export const names=boneNames;
export const models={
  Charles:createLead("charles",defaultWardrobe.charles).root,
  Reggie:createLead("reggie",defaultWardrobe.reggie).root,
  Resident:createSkin(neighbourRecipe(neighbours[0]),"Resident").root,
};
