const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Santiago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const chileDay = (date = new Date()) => formatter.format(date);
export function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export const displayDay = (date: string) => date.split("-").reverse().join("/");
export type Schedule = {
  discountPercent: number | null;
  discountStart: string | null;
  discountEnd: string | null;
};
export type Offer = { percent: number; end: string };
export function discountedPrice(price: number, percent: number) {
  return Math.max(1, Math.round((price * (100 - percent)) / 100));
}
export function pricing(
  product: Schedule & { price: number; compareAtPrice: number | null },
  day = chileDay(),
) {
  const {
    price,
    compareAtPrice,
    discountPercent: percent,
    discountStart: start,
    discountEnd: end,
  } = product;
  if (percent && start && end && start <= day && day <= end) {
    const reduced = discountedPrice(price, percent);
    if (reduced < price)
      return { price: reduced, compareAtPrice: price, offer: { percent, end } };
  }
  return { price, compareAtPrice, offer: null };
}
