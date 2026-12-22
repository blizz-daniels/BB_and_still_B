import type { Appearance, ProtagonistId } from "./wardrobe-schema";
import { createLead } from "../kalagun/cast/model";

// The Asset Library adds 30 finger joints to the same body, appearance and wardrobe used in play.
export function createProtagonistModel(id: ProtagonistId, appearance: Appearance) {
  return createLead(id, appearance, true);
}
