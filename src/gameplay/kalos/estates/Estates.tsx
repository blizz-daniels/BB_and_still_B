import { DriveFrame } from '../portside/Portside';
import { estatesRide } from './ride';
export default function Estates({ back }: { back: () => void }) {
  return <DriveFrame ride={estatesRide} back={back} />;
}
