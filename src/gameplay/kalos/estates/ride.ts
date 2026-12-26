import type { Ride } from '../portside/ride';
import * as route from './route';
import { nearJunction } from './land';
import { district } from './district';
import { softwareRenderer } from './software';
import { chart } from './chart';
export const estatesRide: Ride = {
  ...route,
  district,
  softwareRenderer,
  nearJunction,
  chart,
  estates: true,
  village: false,
};
