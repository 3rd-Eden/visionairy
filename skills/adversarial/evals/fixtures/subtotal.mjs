// Prices are integer cents. A quantity of zero is a valid line item.
export function subtotal(lines) {
  return lines.reduce((sum, { price, quantity }) => sum + price * (quantity || 1), 0);
}
