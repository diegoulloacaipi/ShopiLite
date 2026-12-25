export const clp = (value: number) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
export function imageUrls(value: string): string[] {
  try {
    const data: unknown = JSON.parse(value);
    return Array.isArray(data)
      ? data.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}
export const statusLabels = {
  PENDING: "Verificando pago",
  DELIVERED: "Entregado",
  PAID: "Pagado",
  PREPARING: "Preparando",
  SHIPPED: "Enviado",
  CANCELLED: "Cancelado",
};
export const gatewayLabels = {
  WEBPAY: "Webpay Plus",
  MERCADOPAGO: "Mercado Pago",
  MANUAL_TEST: "Pago simulado",
};
export const dateCL = (date: Date | string) =>
  new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Santiago",
  }).format(new Date(date));
