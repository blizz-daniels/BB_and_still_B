import entries from './emergency-sites.json' with { type: 'json' };

export const districts = [
  'West Island',
  'Old Town',
  'University Hill',
  'Portside',
  'Owunara',
  'Civic Heights',
  'Financial District',
  'The Estates',
  'Kalagun',
];
export const stations = entries;
export type Station = (typeof entries)[number];
const key = (x: number, z: number) => Math.round(x * 10) + ',' + Math.round(z * 10);
const indexed = new Map(stations.map((site) => [key(site.x, site.z), site]));
export const stationAt = (x: number, z: number) => indexed.get(key(x, z));
export const havenSites = new Map(stations.filter((p) => p.property).map((p) => [p.property, p]));
// Preserve the full forecourt between each facade and the kerb.
export function inApron(x: number, z: number, pad = 0) {
  return stations.some((p) => {
    const dx = x - p.x,
      dz = z - p.z;
    if (Math.abs(dx) > 52 || Math.abs(dz) > 52) return false;
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      f = dx * s + dz * c;
    return (
      f >= p.d * 0.5 - 1 - pad && f <= p.d * 0.5 + p.gap + pad && Math.abs(dx * c - dz * s) < p.w * 0.5 + pad
    );
  });
}
