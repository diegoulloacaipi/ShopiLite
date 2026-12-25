import type { Order, OrderItem } from "@prisma/client";
export type PaymentOrder = Order & { items: OrderItem[] };
export type PaymentStart = { url: string; token?: string; reference: string };
export type PaymentConfirmation = {
  orderId: string;
  transactionId: string;
  amount: number;
};
export interface PaymentProvider<P = string> {
  createTransaction(order: PaymentOrder): Promise<PaymentStart>;
  confirmTransaction(payload: P): Promise<PaymentConfirmation | null>;
}
