import type { Place } from "./flow";

export type Tier = "ambient" | "citizen" | "significant";
export type Stimulus = Place & {
  kind: string;
  strength: number;
  heard: boolean;
};
export type Action =
  | "routine"
  | "watch"
  | "warn"
  | "escape"
  | "yield"
  | "evacuate"
  | "recover"
  | "call";
export function mind(id: number, tier: Tier, driving = false) {
  // Stable across density changes, independent of iteration order.
  const trait = (salt: number) => {
    const n = Math.sin((id + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return n - Math.floor(n);
  };
  return {
    tier,
    driving,
    courage: trait(1),
    patience: trait(2),
    empathy: trait(3),
    alertness: trait(4),
    action: "routine" as Action,
    memories: [] as Stimulus[],
    fear: 0,
    delay: 0,
    remaining: 0,
    goal: 0,
    visits: 0,
    warned: false,
  };
}
export type Mind = ReturnType<typeof mind>;

export function perceive(
  m: Mind,
  event: Stimulus,
  distance: number,
  facing: number,
  visible: () => boolean,
) {
  const loud = distance < (event.kind === "warn" ? 8 : 13) * event.strength;
  if (
    !loud &&
    (distance > 18 + 12 * m.alertness || facing < -0.12 || !visible())
  )
    return;
  const fear = Math.max(
    0.08,
    event.strength * (1 - distance / 38) * (1.14 - 0.53 * m.courage),
  );
  if (m.remaining > 0 && fear < m.fear) return;
  const fresh = m.remaining <= 0;
  m.memories.unshift({ ...event, heard: loud });
  m.memories.length = Math.min(
    m.memories.length,
    m.tier === "ambient" ? 1 : m.tier === "citizen" ? 3 : 6,
  );
  m.fear = fear;
  if (fresh) {
    m.delay = 0.12 + 0.55 * (1 - m.alertness);
    m.warned = false;
  }
  m.remaining = 2.3 + fear * 6;
}

export function think(m: Mind, dt: number, blocked = false) {
  if (m.remaining <= 0 && m.action === "routine") return;
  m.remaining = Math.max(0, m.remaining - dt);
  m.delay = Math.max(0, m.delay - dt);
  if (!m.remaining) {
    m.action = "routine";
    m.fear = 0;
    m.memories.length = 0;
  } else if (!m.delay) {
    if (m.remaining < 1.4) m.action = "recover";
    else if (m.driving) {
      // Do not accelerate through the impact site in response to crash noise.
      m.action =
        m.fear > 0.67 && blocked
          ? "evacuate"
          : m.memories[0]?.kind==="collision" ? "yield" : m.fear > 0.42
            ? "escape"
            : "yield";
    } else if (m.fear > 0.49) m.action = "escape";
    else if (m.empathy > 0.68 && m.memories[0]?.kind !== "warn")
      m.action = "call";
    else m.action = m.fear > 0.32 ? "warn" : "watch";
  }
}
