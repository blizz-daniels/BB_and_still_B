import type { VehicleContext } from "./vehicle-runtime";

export function VehiclePanel({ vehicle, action }: {
  vehicle: VehicleContext;
  action: (service: boolean, pointer: boolean) => void;
}) {
  return (
    <section className="district-vehicle" aria-label="Vehicle" data-mode={vehicle.mode} data-speed={vehicle.speed}>
      <div className="district-vehicle-heading">
        <h2>{vehicle.title}</h2>
        {vehicle.speed !== undefined && <span className="district-speed"><strong>{vehicle.speed}</strong> km/h</span>}
      </div>
      <div className="district-vehicle-detail">
        <span>{vehicle.detail}</span>
        {vehicle.fuel !== undefined && <span aria-label="Fuel">Fuel {vehicle.fuel}%</span>}
        {vehicle.condition !== undefined && <span aria-label="Vehicle condition">Condition {vehicle.condition}%</span>}
      </div>
      {(vehicle.action || vehicle.service) && <div className="district-vehicle-buttons">
        {vehicle.action && <button type="button" disabled={vehicle.disabled} onClick={(event) => action(false, event.detail > 0)}>
          {vehicle.action} <kbd aria-hidden="true">F</kbd>
        </button>}
        {vehicle.service && <button type="button" onClick={(event) => action(true, event.detail > 0)}>
          {vehicle.service} <kbd aria-hidden="true">R</kbd>
        </button>}
      </div>}
      {vehicle.message && <span className="district-vehicle-notice" role="status">{vehicle.message}</span>}
    </section>
  );
}
