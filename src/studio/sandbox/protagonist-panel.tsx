import { outfitChoices, protagonistIds, protagonists } from "../../gameplay/characters/protagonist-definitions";
import type { Appearance, ProtagonistId, Wardrobe } from "../../gameplay/characters/protagonist-definitions";

export function ProtagonistPanel({ active, wardrobe, ready, saving, message, select, frame, dress }: {
  active: ProtagonistId;
  wardrobe: Wardrobe;
  ready: boolean;
  saving: boolean;
  message?: string;
  select: (id: ProtagonistId) => void;
  frame: (front: boolean) => void;
  dress: (id: ProtagonistId, appearance: Appearance) => void;
}) {
  const definition = protagonists[active];
  const appearance = wardrobe[active];
  return (
    <section className="yard-panel cast-panel" aria-labelledby="cast-title">
      <div className="cast-heading"><h2 id="cast-title">Protagonists</h2><kbd aria-label="Switch with Q">Q</kbd></div>
      <div className="cast-choices" aria-label="Select protagonist">
        {protagonistIds.map((id) => (
          <button type="button" key={id} className="secondary" aria-pressed={active === id} disabled={!ready}
            onClick={() => select(id)}>{protagonists[id].name}</button>
        ))}
      </div>
      <p className="cast-background">{definition.background}</p>
      <label className="yard-setting">Outfit
        <select value={appearance.outfit} disabled={!ready || saving} onChange={(event) => {
          const outfit = outfitChoices.find((choice) => choice === event.target.value);
          if (outfit) dress(active, { ...appearance, outfit });
        }}>
          {outfitChoices.map((outfit) => <option key={outfit} value={outfit}>{definition.outfits[outfit].name}</option>)}
        </select>
      </label>
      <label className="cast-accessory">
        <input type="checkbox" checked={appearance.accessory} disabled={!ready || saving} onChange={(event) => {
          dress(active, { ...appearance, accessory: event.target.checked });
        }} />
        {definition.accessory}
      </label>
      {message && <p role="status">{message}</p>}
      <div className="yard-actions">
        <button type="button" className="primary" disabled={!ready} onClick={() => frame(true)}>Frame face</button>
        <button type="button" className="secondary" disabled={!ready} onClick={() => frame(false)}>Follow view</button>
      </div>
    </section>
  );
}
