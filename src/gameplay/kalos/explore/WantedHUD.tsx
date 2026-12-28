import { maxResponse, offences, type Bulletin } from "./wanted";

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
  const medical = law.onScene ? "Ambulance on scene" : "Ambulance dispatched";
  if (!level)
    return law.medical ? <div className="westWanted">{medical}</div> : null;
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
              ? law.tactic === "Contact"
                ? "Ramming attempt"
                : law.tactic === "Contain"
                  ? "Boxing in"
                  : law.tactic === "Intercept"
                    ? "Intercept ahead"
                    : "Pull over and stop"
              : "Patrol dispatched";
  return (
    <div className="westWanted" data-phase={phase}>
      <div
        className="westBadges"
        aria-label={"Wanted level " + level + " of " + maxResponse}
      >
        {Array.from({ length: maxResponse }, (_, i) => i + 1).map((i) => (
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
        <b>
          {level}/{maxResponse}
        </b>
      </div>
      {law.progress > 0 && (
        <div
          style={{
            height: 3,
            background: "#ffffff30",
            overflow: "hidden",
            borderRadius: 4,
          }}
          aria-label="Pursuit escalation"
          role="progressbar"
          aria-valuenow={Math.round(law.progress * 100)}
        >
          <div
            style={{
              height: "100%",
              width: law.progress * 100 + "%",
              background: law.progress > 0.8 ? "#ff815c" : "#ffd078",
              transition: "width .18s linear",
            }}
          />
        </div>
      )}
      <div role="status">{field ?? phase}</div>
      {law.units.length > 0 &&
        !custody &&
        (!field || field === "Foot pursuit") && (
          <span className="responseCount">
            {law.units.length} {law.units.length === 1 ? "car" : "cars"} ·{" "}
            {law.units.length * 2} officers
          </span>
        )}
      {law.emp ? (
        <strong role="alert" style={{ color: "#96f4ff" }}>
          {law.emp}
        </strong>
      ) : (
        law.roadblock && <span className="responseCount">Roadblock ahead</span>
      )}
      {law.medical && <span className="responseCount">{medical}</span>}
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
        Six shields grade the response. Blue marks nearby patrols and red marks
        pursuing crews. A green cross marks an ambulance. The amber circle marks
        the last sighting. Pull over near a patrol for four seconds or choose
        Yield while stopped. Losing sight lowers the response over time.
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
