import type { Ride } from '../portside/ride';
import * as route from './route';
import { shot } from './camera';
import { district } from './district';
import { chart } from './chart';
import { softwareRenderer } from '../estates/software';
import { elevation } from '../../../world/kalagun';
function height(s: number) {
  if (s < route.town) return 0;
  const { x, z } = route.pose(s);
  return elevation(x - route.X, z - route.Z);
}
export const expressRide: Ride = {
  ...route,
  height,
  offsetHeight: (s) => Math.atan((height(s + 1.6) - height(s - 1.6)) / 3.2),
  express: true,
  district,
  chart,
  shot,
  softwareRenderer,
  village: false,
};
