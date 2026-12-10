const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const cents = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const numeric = (value: number) => number.format(value);
export const rounded = (value: number) => whole.format(value);
export const oneDecimal = (value: number) => decimal.format(value);
export const inr = (value: number) => `₹${whole.format(value)}`;
export const lakhPrice = (value: number) =>
  value > 100 ? `₹${numeric(value / 100)} crore` : `₹${numeric(value)} lakh`;
export const perKm = (value: number) => `₹${cents.format(value)}/km`;
