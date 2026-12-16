import { carrier } from './carrier.mjs';

function warehouseLabel(sku) {
  return sku.toUpperCase();
}

const decode = text => JSON.parse(text);

async function hold(stock, sku) {
  return stock.reserve(sku);
}

function send(reservation) {
  return carrier.ship(reservation);
}

// Public policy. Orders with a pending review or without payment cannot ship.
export function eligible(order) {
  return order.paid === true && order.review === 'clear';
}

// The host supplies its configured inventory service for each request.
export async function fulfill(host, text) {
  const order = decode(text);
  if (!eligible(order)) return null;
  const reservation = await hold(host.stock, order.sku);
  return send(reservation);
}
