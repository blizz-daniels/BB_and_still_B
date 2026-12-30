import { expect,it } from "vitest";
import { islandKey, readIsland, writeIsland, type IslandSave } from "../../src/gameplay/kalos/explore/checkpoint";
import { markets, trading } from "../../src/gameplay/kalos/explore/economy";

it("keeps a valid island generation on invalid, interrupted and corrupt writes", () => {
  const rows = new Map([["kala.west.cases.v1", "untouched"]]);
  const store = { getItem: (key:string) => rows.get(key) ?? null,
    setItem: (key:string, value:string) => { rows.set(key, value); } };
  const wallet = trading();
  wallet.buy(markets[1]!);
  const save: IslandSave = {version:1,actor:"charles",x:928,y:1,z:4120,yaw:0,minute:900,rain:true,
    seen:[],pin:"",wallet:wallet.snapshot()};
  writeIsland(store, save);
  writeIsland(store,{...save,actor:"reggie",minute:720});
  expect(readIsland(store,"reggie").data.minute).toBe(720);
  expect(readIsland(store).data).toEqual(save);
  expect(() => writeIsland(store, {...save,x:NaN})).toThrow();
  expect(() => writeIsland(undefined,save)).toThrow();
  expect(() => writeIsland({...store,setItem(){throw Error("quota")}},save)).toThrow("quota");
  expect(readIsland(store).data).toEqual(save);
  writeIsland(store,{...save,minute:980});
  const raw = JSON.parse(rows.get(islandKey)!);
  raw.current.wallet.balance = -20;
  rows.set(islandKey, JSON.stringify(raw));
  expect(readIsland(store)).toEqual({data:save,recovered:true});
  const restored = trading();
  restored.restore(readIsland(store).data.wallet);
  expect(restored.balance).toBe(940);
  expect(restored.buy(markets[1]!)).toContain("Good to see you again");
  expect(rows.get("kala.west.cases.v1")).toBe("untouched");
});
