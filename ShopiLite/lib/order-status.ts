import type { OrderStatus } from "@prisma/client";

export const nextStatuses = [
  "PREPARING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;
export type NextStatus = (typeof nextStatuses)[number];

export function availableStatuses(
  status: OrderStatus,
  issue: boolean,
): NextStatus[] {
  if (status === "PAID")
    return issue ? ["CANCELLED"] : ["PREPARING", "SHIPPED", "CANCELLED"];
  if (status === "PREPARING")
    return issue ? ["CANCELLED"] : ["SHIPPED", "CANCELLED"];
  if (status === "SHIPPED") return ["DELIVERED", "CANCELLED"];
  return [];
}
