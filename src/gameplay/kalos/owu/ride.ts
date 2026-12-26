import type { Ride } from '../portside/ride';
import * as route from './route';
import { nearJunction } from './land';
import { district } from './district';
import { chart } from './chart';
export const owuRide: Ride = { ...route, district, chart, nearJunction, village: true };
