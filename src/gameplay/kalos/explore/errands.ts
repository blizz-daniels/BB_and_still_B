import type { Venue } from "./places";
import type { trading } from "./economy";

// A saved ticket identifies two permanent addresses. Rebuild the route from
// the current street graph after loading, never store a mesh or screen index.
export type Ticket = { from: string; to: string; pay: number };
export function validTicket(t: Ticket) {
  return (
    !!t &&
    typeof t.from === "string" &&
    typeof t.to === "string" &&
    t.from !== t.to &&
    t.from.length > 0 &&
    t.to.length > 0 &&
    Number.isSafeInteger(t.pay) &&
    t.pay >= 1 &&
    t.pay <= 160
  );
}
export function deliveryDesk(
  places: Venue[],
  wallet: ReturnType<typeof trading>,
) {
  const targets = places.filter(
    (p) =>
      p.kind === "Clinic" ||
      p.kind === "Pharmacy" ||
      p.kind === "Medical centre",
  );
  const hubs = new Map<string, Venue>();
  for (const p of places) {
    if (
      !["Post office", "Print works", "Co-working hub", "Accountants"].includes(
        p.kind,
      )
    )
      continue;
    let best = Infinity;
    for (const target of targets) {
      const d = Math.hypot(target.x - p.x, target.z - p.z);
      if (d > 85 && d < best) {
        best = d;
        hubs.set(p.code, target);
      }
    }
  }
  let ticket: Ticket | undefined;
  function offer(p: Venue) {
    if (ticket?.to === p.code) return "Deliver envelope · +₦" + ticket.pay;
    if (!hubs.has(p.code)) return;
    if (ticket) return "Show delivery route";
    const pay = Math.min(160, 1000 - wallet.balance - wallet.bond);
    return pay > 0 ? "Take delivery · +₦" + pay : "Delivery desk";
  }
  return {
    offer,
    save: () => ticket && { ...ticket },
    accepts(t?: Ticket) {
      return !t || (validTicket(t) && hubs.get(t.from)?.code === t.to);
    },
    restore(t?: Ticket) {
      ticket = t && { ...t };
    },
    use(p: Venue, pin?: (v: Venue) => void) {
      if (!offer(p)) return;
      if (ticket?.to === p.code) {
        const pay = ticket.pay;
        if (!wallet.earn(pay))
          return "Make space in your wallet before handing this over";
        ticket = undefined;
        return "Envelope delivered · +₦" + pay;
      }
      const target = hubs.get(ticket?.from ?? p.code)!;
      const pay = Math.min(160, 1000 - wallet.balance - wallet.bond);
      if (!ticket && pay < 1)
        return "Wallet full · Return after spending some cash";
      ticket ??= { from: p.code, to: target.code, pay };
      pin?.(target);
      return "Take this envelope to " + target.name + " · ₦" + ticket.pay;
    },
  };
}
