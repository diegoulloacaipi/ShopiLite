import { distanceBetween, type Point } from "./delivery";
export function nearestFirst<T extends { point: Point | null }>(
  rows: T[],
  origin: Point | null,
) {
  const remaining = rows.slice(),
    result: T[] = [];
  let current = origin;
  while (remaining.length) {
    let best = -1,
      min = Infinity;
    for (const [i, row] of remaining.entries()) {
      if (!row.point) continue;
      const distance = current ? distanceBetween(current, row.point) : 0;
      if (distance < min) {
        min = distance;
        best = i;
      }
    }
    if (best < 0) break;
    const [next] = remaining.splice(best, 1);
    result.push(next);
    current = next.point;
  }
  return result.concat(remaining);
}

export function addressSector(names: string[], address: string, city: string) {
  const words = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  if (words(city) !== "puerto montt") return null;
  const line = " " + words(address) + " ";
  const found = names.filter((n) => line.includes(" " + words(n) + " "));
  return found.length === 1 ? found[0] : null;
}
