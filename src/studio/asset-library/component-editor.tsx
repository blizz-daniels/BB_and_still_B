import { useState } from "react";
import { maxComponents, newComponent, patterns, shapes } from "../../engine/assets/asset-definition";
import type { Blueprint, Component, Shape, Vector } from "../../engine/assets/asset-definition";

function NumericField({ label, value, onChange, step = 0.05 }: {
  label: string; value: number; onChange: (value: number) => void; step?: number;
}) {
  return <label className="asset-number">{label}<input type="number" step={step}
    value={Number.isFinite(value) ? value : ""}
    onChange={(event) => onChange(event.target.valueAsNumber)} /></label>;
}

function Axes({ title, value, change, step }: { title: string; value: Vector; change: (value: Vector) => void; step?: number }) {
  return <fieldset className="asset-axes"><legend>{title}</legend>
    {(["X", "Y", "Z"] as const).map((axis, index) => (
      <NumericField key={axis} label={axis} value={value[index]!} step={step} onChange={(next) => {
        const vector: [number, number, number] = [...value];
        vector[index] = next;
        change(vector);
      }} />
    ))}
  </fieldset>;
}

export function ComponentEditor({ blueprint, change, disabled }: {
  blueprint: Blueprint; change: (blueprint: Blueprint) => void; disabled: boolean;
}) {
  const [selection, setSelection] = useState("");
  const component = blueprint.components.find((part) => part.id === selection) ?? blueprint.components[0];

  function update(next: Component) {
    change({ ...blueprint, components: blueprint.components.map((part) => part.id === next.id ? next : part) });
  }

  function add() {
    const part = newComponent(crypto.randomUUID());
    setSelection(part.id);
    change({ ...blueprint, components: [...blueprint.components, part] });
  }

  return (
    <fieldset className="asset-component-fields" disabled={disabled}>
      <legend>Components <span>{blueprint.components.length}</span></legend>
      <div className="asset-component-choice">
        <label className="sr-only" htmlFor="asset-component">Selected component</label>
        <select id="asset-component" value={component?.id ?? ""} onChange={(event) => setSelection(event.target.value)}>
          {blueprint.components.map((part, index) => <option key={part.id} value={part.id}>
            {part.name || `Component ${index + 1}`}
          </option>)}
        </select>
        <button className="secondary" type="button" disabled={blueprint.components.length >= maxComponents} onClick={add}>
          Add box
        </button>
      </div>
      {component && <>
        <label className="asset-field">Component name
          <input maxLength={60} value={component.name} onChange={(event) => update({ ...component, name: event.target.value })} />
        </label>
        <label className="asset-field">Shape
          <select value={component.shape} onChange={(event) => update({ ...component, shape: event.target.value as Shape })}>
            {shapes.map((shape) => <option key={shape}>{shape}</option>)}
          </select>
        </label>
        <Axes title="Dimensions (m)" value={component.size} change={(size) => update({ ...component, size })} />
        <details className="asset-inline-detail">
          <summary>Transform</summary>
          <Axes title="Position (m)" value={component.position} change={(position) => update({ ...component, position })} />
          <Axes title="Rotation (°)" step={1} value={component.rotation} change={(rotation) => update({ ...component, rotation })} />
        </details>
        <details className="asset-inline-detail">
          <summary>Material</summary>
          <label className="asset-field">Base color
            <input type="color" value={component.material.color} onChange={(event) => update({
              ...component, material: { ...component.material, color: event.target.value },
            })} />
          </label>
          <label className="asset-field">Texture pattern
            <select value={component.material.pattern} onChange={(event) => update({
              ...component, material: { ...component.material, pattern: event.target.value as Component["material"]["pattern"] },
            })}>{patterns.map((pattern) => <option key={pattern}>{pattern}</option>)}</select>
          </label>
          <div className="asset-field-pair">
            <NumericField label="Roughness" value={component.material.roughness}
              onChange={(roughness) => update({ ...component, material: { ...component.material, roughness } })} />
            <NumericField label="Metalness" value={component.material.metalness}
              onChange={(metalness) => update({ ...component, material: { ...component.material, metalness } })} />
          </div>
        </details>
        <details className="asset-inline-detail">
          <summary>Collision, LOD and motion</summary>
          <label className="asset-toggle"><input type="checkbox" checked={component.collider}
            onChange={(event) => update({ ...component, collider: event.target.checked })} />Box collider</label>
          <label className="asset-toggle"><input type="checkbox" checked={component.detail}
            onChange={(event) => update({ ...component, detail: event.target.checked })} />Omit at reduced LOD</label>
          <label className="asset-field">Swing axis
            <select value={component.motion?.axis ?? ""} onChange={(event) => {
              const axis = event.target.value as "" | "X" | "Y" | "Z";
              update({ ...component, motion: axis ? { ...component.motion, axis, degrees: component.motion?.degrees ?? 45 } : undefined });
            }}><option value="">None</option><option>X</option><option>Y</option><option>Z</option></select>
          </label>
          {component.motion && <>
            <NumericField label="Swing angle (°)" value={component.motion.degrees} step={1} onChange={(degrees) => {
              if (component.motion) update({ ...component, motion: { ...component.motion, degrees } });
            }} />
            <Axes title="Pivot offset (m)" value={component.motion.pivot ?? [0, 0, 0]} change={(pivot) => {
              if (component.motion) update({ ...component, motion: { ...component.motion, pivot } });
            }} />
          </>}
          <button type="button" className="secondary" disabled={blueprint.components.length < 2} onClick={() => {
            change({ ...blueprint, components: blueprint.components.filter((part) => part.id !== component.id) });
          }}>Remove component</button>
        </details>
      </>}
    </fieldset>
  );
}
