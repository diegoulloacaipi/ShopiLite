import nodemailer from "nodemailer";
import type { Order, OrderItem } from "@prisma/client";
import { clp, gatewayLabels } from "@/lib/format";
type FullOrder = Order & { items: OrderItem[] };
const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export async function orderAlert(order: FullOrder) {
  const rows = order.items
    .map(
      (i) =>
        `<tr><td>${esc(i.titleSnapshot)}</td><td>${i.quantity}</td><td>${clp(i.priceSnapshot * i.quantity)}</td></tr>`,
    )
    .join("");
  const summary = `Nueva orden ${order.orderNumber}\n${gatewayLabels[order.paymentGateway]} · ${clp(order.totalAmount)}\n${order.items.map((i) => i.quantity + " × " + i.titleSnapshot).join("\n")}\n${order.customerName} · ${order.customerEmail} · ${order.customerPhone}\n${order.shippingAddress}, ${order.shippingCity}\nDespacho: ${clp(order.shippingFee)}\nNotas: ${order.shippingNotes || "Sin notas"}${order.inventoryIssue ? "\nATENCIÓN: stock insuficiente, gestionar manualmente." : ""}`;
  const html = `<h1>Orden pagada ${esc(order.orderNumber)}</h1><p>${esc(gatewayLabels[order.paymentGateway])} · <b>${clp(order.totalAmount)}</b></p><table cellpadding="8"><thead><tr><th>Producto</th><th>Cantidad</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table><h2>Despacho · ${clp(order.shippingFee)}</h2><p>${esc(order.customerName)}<br>${esc(order.customerEmail)}<br>${esc(order.customerPhone)}<br>${esc(order.shippingAddress)}, ${esc(order.shippingCity)}<br>${esc(order.shippingNotes || "Sin notas")}</p>${order.inventoryIssue ? "<p><b>Atención: stock insuficiente, gestionar manualmente.</b></p>" : ""}`;
  const jobs: Promise<unknown>[] = [];
  if (process.env.SMTP_HOST && process.env.ADMIN_EMAIL) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
      connectionTimeout: 10000,
      socketTimeout: 15000,
    });
    jobs.push(
      transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: process.env.ADMIN_EMAIL,
        subject: `ShopiLite · ${order.orderNumber} pagada`,
        text: summary,
        html,
      }),
    );
  } else console.info("[ShopiLite recibo local]\n" + summary);
  if (process.env.ADMIN_WEBHOOK_URL) {
    const url = new URL(process.env.ADMIN_WEBHOOK_URL);
    const payload = url.hostname.includes("discord")
      ? { content: summary.slice(0, 2000) }
      : url.hostname === "hooks.slack.com"
        ? { text: summary }
        : url.hostname === "api.telegram.org"
          ? { chat_id: process.env.ADMIN_TELEGRAM_CHAT_ID, text: summary }
          : {
              event: "order.paid",
              orderNumber: order.orderNumber,
              paymentGateway: order.paymentGateway,
              totalAmount: order.totalAmount,
              items: order.items,
              shipping: {
                name: order.customerName,
                email: order.customerEmail,
                phone: order.customerPhone,
                fee: order.shippingFee,
                zone: order.shippingZone,
                address: order.shippingAddress,
                city: order.shippingCity,
                notes: order.shippingNotes,
              },
              inventoryIssue: order.inventoryIssue,
            };
    jobs.push(
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      }).then((r) => {
        if (!r.ok) throw new Error("Webhook HTTP " + r.status);
      }),
    );
  }
  const results = await Promise.allSettled(jobs);
  for (const r of results)
    if (r.status === "rejected")
      console.error(
        "Alerta de orden no entregada:",
        r.reason instanceof Error ? r.reason.message : "error",
      );
}
