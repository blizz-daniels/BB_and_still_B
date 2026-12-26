import * as T from 'three';
import { paveNetwork } from '../kerbs';
import data from './curbs.json';

export const junctions = data.zones as [number, number, number][];
export function nearJunction(x: number, z: number, extra = 0) {
  return junctions.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < (r + extra) ** 2);
}

export function pavePort(root: T.Group) {
  paveNetwork(root, data);
}
