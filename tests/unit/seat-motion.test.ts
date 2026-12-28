import { expect, it } from "vitest";
import { seatDefines } from "../../scripts/seat-motion";
import { kalosRig } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { hasCabinTakes, travelSeconds } from "../../src/gameplay/kalos/explore/carTake";

it("keeps the default build available and rejects a damaged supplement", () => {
  expect(seatDefines().__KALOS_SEATS__).toBe('""');
  expect(() => seatDefines("broken")).toThrow();
});

it("activates both directions of travel when the build supplies seat motion", () => {
  expect(!!kalosRig.cabin).toBe(process.env.KALOS_SEATS_V1 !== undefined);
  if (kalosRig.cabin) {
    expect(hasCabinTakes).toBe(true);
    expect(travelSeconds).toBe(4.95);
    expect(kalosRig.cabin.clips.Enter!.frames).toBe(164);
    expect(kalosRig.cabin.clips.Exit!.frames).toBe(174);
    expect(kalosRig.layers!.clips.Rider!.frames).toBeGreaterThan(0);
  }
});
