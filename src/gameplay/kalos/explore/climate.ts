export type Forecast = "auto" | "day" | "rain" | "storm";
export type WeatherState = {
  mode: Forecast;
  clock: number;
  rain: number;
  water: number;
};
export function climate(): WeatherState {
  return { mode: "auto", clock: 0, rain: 0, water: 0 };
}
export function validWeather(s: WeatherState) {
  return (
    ["auto", "day", "rain", "storm"].includes(s.mode) &&
    Number.isFinite(s.clock) &&
    s.clock >= 0 &&
    [s.rain, s.water].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  );
}
// One shower per cycle, with varying wind, cloud build-up and shower intensity.
export function advanceWeather(s: WeatherState, dt: number, mode: Forecast) {
  s.mode = mode;
  s.clock += dt;
  const t = s.clock % 360;
  const target =
    mode === "day"
      ? 0
      : mode === "rain"
        ? 0.68
        : mode === "storm"
          ? 1
          : t < 85 || t > 271
            ? 0
            : t < 150
              ? 0.48
              : t < 212
                ? 0.88 + 0.12 * Math.sin(s.clock * 0.14)
                : 0.34;
  s.rain +=
    (target - s.rain) * (1 - Math.exp(-dt * (mode === "auto" ? 0.12 : 1.8)));
  if (s.rain < 0.001 && target === 0) s.rain = 0;
  s.water = Math.max(
    0,
    Math.min(1, s.water + dt * (s.rain * 0.15 - (1 - s.rain) * 0.022)),
  );
  if (mode === "day" && s.rain < 0.01) s.water = 0;
}
