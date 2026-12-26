import { DriveFrame } from '../portside/Portside';
import { civicRide } from './ride';
export default function Civic({ back }: { back: () => void }) {
  return <DriveFrame ride={civicRide} back={back} />;
}
