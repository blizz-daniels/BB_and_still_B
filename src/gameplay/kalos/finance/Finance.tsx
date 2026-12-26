import { DriveFrame } from '../portside/Portside';
import { financeRide } from './ride';
export default function Finance({ back }: { back: () => void }) {
  return <DriveFrame ride={financeRide} back={back} />;
}
