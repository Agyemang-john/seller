// How the customer pays for this store's items, from `store_payment` (backend
// order/balance.py store_summary): paid online, and cash still to collect.

const PAY_AT_DOOR = ['cash_on_delivery', 'part_payment'];
const money = (v) => `GHS ${Number(v || 0).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function storePayment(order) {
  const sp = order?.store_payment;
  const atDoor = PAY_AT_DOOR.includes(order?.payment_method);
  const paidOnline = Number(sp?.paid_online || 0);
  const toCollect = Number(sp?.to_collect || 0);
  const paidInFull = !atDoor || !!sp?.paid_in_full;
  return { atDoor, paidOnline, toCollect, paidInFull, money };
}

/** One short line for lists: "Paid online", "Part paid · collect GHS 20.00", "Pay on delivery · collect …". */
export function paymentLabel(order) {
  if (!order?.payment_method) return '—';
  const { atDoor, toCollect, paidInFull } = storePayment(order);
  if (!atDoor || paidInFull) return 'Paid online';
  const kind = order.payment_method === 'part_payment' ? 'Part paid' : 'Pay on delivery';
  return order.store_payment ? `${kind} · collect ${money(toCollect)}` : kind;
}
