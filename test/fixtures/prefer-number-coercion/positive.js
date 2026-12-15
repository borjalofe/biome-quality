// Case 1: a decimal radix is written out, and the parse still stops early.
export function quantityOf(field) {
  const quantity = parseInt(field.value, 10);
  return quantity * 2;
}

// Case 2: the same call reached through the Number namespace.
export function portOf(settings) {
  return Number.parseInt(settings.port, 10);
}

// Case 3: a decimal parse that keeps whatever followed the number.
export function priceOf(raw) {
  const price = parseFloat(raw);
  return Math.round(price * 100);
}

// Case 4: the namespace form of the decimal parse.
export function ratioOf(entry) {
  return Number.parseFloat(entry.ratio);
}

// Case 5: the same shape inside a method body.
export class Cart {
  total(line) {
    const unit = Number.parseInt(line.units, 10);
    return unit * line.price;
  }
}
