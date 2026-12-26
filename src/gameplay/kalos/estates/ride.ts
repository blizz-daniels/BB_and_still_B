import type { Ride } from '../portside/ride';
import * as route from './route';
import { nearJunction } from './land';
import { district } from './district';
import { chart } from './chart';
export const estatesRide: Ride = { ...route, district, nearJunction, chart, estates: true, village: false };
