import type { Ride } from '../portside/ride';
import * as route from './route';
import { shot } from './camera';
import { district } from './district';
import { chart } from './chart';
import { softwareRenderer } from '../estates/software';
export const expressRide: Ride = {
  ...route,
  express: true,
  district,
  chart,
  shot,
  softwareRenderer,
  village: false,
};
