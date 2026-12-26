import { DriveFrame } from '../portside/Portside';
import { owuRide } from './ride';
export default function Owu({ back }: { back: () => void }) {
  return <DriveFrame ride={owuRide} back={back} />;
}
