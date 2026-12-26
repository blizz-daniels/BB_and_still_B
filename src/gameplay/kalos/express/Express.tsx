import { DriveFrame } from '../portside/Portside';
import { expressRide } from './ride';
export default function Express({ back }: { back: () => void }) {
  return <DriveFrame ride={expressRide} back={back} />;
}
