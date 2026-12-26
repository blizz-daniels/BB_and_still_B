import * as route from './route';
import { nearJunction } from './junctions';
import { width } from './land';
import { district } from './district';
import { chart } from './chart';

export type Ride = Pick<
  typeof route,
  'drive' | 'pose' | 'offset' | 'total' | 'hold' | 'stops' | 'stopFor' | 'duration' | 'pauseAt'
> & {
  district: (
    scene: Parameters<typeof district>[0],
    compact?: boolean,
    software?: boolean,
  ) => ReturnType<typeof district>;
  softwareRenderer?: typeof import('../estates/software').softwareRenderer;
  chart: (canvas: HTMLCanvasElement, s: number, view: 'mini' | 'map' | 'route') => void;
  width: (s: number) => number;
  nearJunction: typeof nearJunction;
  civic?: boolean;
  finance?: boolean;
  estates?: boolean;
  express?: boolean;
  entry?: number;
  town?: number;
  shot?: typeof import('../estates/camera').estateShot;
  onCircle?: (s: number) => boolean;
  height?: (s: number) => number;
  offsetHeight?: (s: number) => number;
  trafficLane?: (s: number, i: number, reverse: boolean) => number;
  village: boolean;
  destination: string;
  districtName: (s: number) => string;
  label: (s: number) => string;
  pauseName: string;
};
export const portRide: Ride = {
  ...route,
  nearJunction,
  width,
  district,
  chart,
  village: false,
  destination: 'Harbour Lookout',
  districtName: (s) => (s < route.marks[1]! ? 'Old Town' : 'Portside'),
  label: () => 'Kalos Capital',
  pauseName: 'Customs check',
};
