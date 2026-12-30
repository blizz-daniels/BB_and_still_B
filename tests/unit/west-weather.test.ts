import { test, expect } from "vitest";
import {
  advanceWeather,
  climate,
  validWeather,
  type Forecast,
} from "../../src/gameplay/kalos/explore/climate";

test("dynamic showers accumulate water, leave damp roads and then dry", () => {
  const s = climate();
  function run(n: number, m: Forecast = "auto") {
    for (let i = 0; i < n * 30; i++) advanceWeather(s, 1 / 30, m);
  }
  run(80);
  expect(s.water).toBe(0);
  run(100);
  expect(s.rain).toBeGreaterThan(0.72);
  expect(s.water).toBe(1);
  run(105);
  expect(s.rain).toBeLessThan(0.1);
  expect(s.water).toBeGreaterThan(0.65);
  run(70);
  expect(s.water).toBe(0);
  run(10, "storm");
  expect(s.water).toBe(1);
  expect(validWeather(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(validWeather({ ...s, water: 2 })).toBe(false);
  run(6, "day");
  expect(s.water).toBe(0);
  run(15, "rain");
  expect(s.rain).toBeCloseTo(0.68);
});
