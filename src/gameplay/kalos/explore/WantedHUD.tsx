import { offences, type Bulletin } from "./wanted";

export function WantedHUD({
  law,
  field,
  yieldNear,
  onYield,
}: {
  law: Bulletin;
  field?: string;
  yieldNear?: boolean;
  onYield: () => void;
}) {
  const { level, phase, hold, seconds, custody } = law;
  if (!level) return null;
  const sub =
    phase === "Stopping"
      ? "Stop for " + Math.ceil(4 - hold) + "s"
      : phase === "Questioning"
        ? "Release in " + Math.ceil(custody) + "s"
        : phase === "Searching"
          ? "Level drops in " + seconds + "s"
          : phase === "Reported"
            ? offences[law.files[0]!.offence][0]
            : phase === "Pursuit"
              ? "Pull over and stop"
              : "Patrol dispatched";
  return (
    <div className="westWanted" data-phase={phase}>
      <div
        className="westBadges"
        aria-label={"Wanted level " + level + " of 5"}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <svg
            viewBox="0 0 24 24"
            key={i}
            width="21"
            height="21"
            aria-hidden="true"
            opacity={level >= i ? 1 : 0.26}
          >
            <path fill="currentColor" d="M2 5 12 1l10 4-2 11-8 7-8-7Z" />
            <path
              fill="#102329"
              d="m6 8 6-3 6 3-2 2-4-2-4 2Zm1 4 5-2 5 2-5 7Z"
            />
          </svg>
        ))}
        <b>{level}/5</b>
      </div>
      <div role="status">{field ?? phase}</div>
      {yieldNear ? (
        <button onClick={onYield}>Surrender · Y</button>
      ) : field ? (
        <span>
          {field === "Foot pursuit" ? "Police on foot" : "Marine Police"}
        </span>
      ) : phase === "Stopping" ? (
        <button onClick={onYield}>Yield · Y　{Math.ceil(4 - hold)}s</button>
      ) : (
        <span>{sub}</span>
      )}
    </div>
  );
}
export function CaseLog({ law }: { law: Bulletin }) {
  return (
    <details className="westCases">
      <summary>
        Police reports · {law.files.length}　{law.phase}
      </summary>
      <p>
        One to five shields show the response. Blue cars mark patrols. The amber
        circle marks the last sighting. Pull over near a patrol for four seconds
        or choose Yield while stopped. Losing sight lowers the response over
        time.
      </p>
      <small>
        {law.stored ? "LOCAL RECORD · LAST 24" : "SESSION RECORD · LAST 24"}
      </small>
      {law.files.length === 0 && <p>No reports on file.</p>}
      {law.files.map((r) => (
        <div key={r.id}>
          <strong>
            #{r.id}　{offences[r.offence][0]}
          </strong>{" "}
          · {r.status}
          <br />
          {String(Math.floor(r.minute / 60)).padStart(2, "0")}∶
          {String(Math.floor(r.minute % 60)).padStart(2, "0")}　
          {r.vehicle || "On foot"} · {Math.round(100 * r.confidence)}%
          identification confidence
          <br />
          {r.evidence.map((w) => w.name).join(" · ")}
        </div>
      ))}
    </details>
  );
}
