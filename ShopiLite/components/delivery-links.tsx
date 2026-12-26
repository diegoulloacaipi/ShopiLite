import { Navigation, Phone, MessageCircle } from "lucide-react";
import type { Order } from "@prisma/client";

export default function DeliveryLinks({
  order: o,
}: {
  order: Pick<
    Order,
    | "shippingAddress"
    | "shippingCity"
    | "customerPhone"
    | "shippingLat"
    | "shippingLng"
  >;
}) {
  const address =
    o.shippingLat != null && o.shippingLng != null
      ? [o.shippingLat, o.shippingLng].join(",")
      : [o.shippingAddress, o.shippingCity, "Chile"].join(", ");
  const digits = o.customerPhone.replace(/\D/g, "");
  const phone = digits.length === 9 ? "56" + digits : digits;
  return (
    <div className="no-print flex flex-wrap gap-2">
      <a
        href={
          "https://www.google.com/maps/dir/?api=1&destination=" +
          encodeURIComponent(address)
        }
        target="_blank"
        rel="noreferrer"
        className="btn-primary min-h-12 grow !px-2"
      >
        <Navigation size={17} />
        Ruta
      </a>
      {phone.length >= 8 && (
        <>
          <a
            href={
              "tel:" +
              (digits.length === 9 ||
              digits.startsWith("56") ||
              o.customerPhone.trim().startsWith("+")
                ? "+"
                : "") +
              phone
            }
            className="btn-secondary min-h-12 grow !px-2"
          >
            <Phone size={17} />
            Llamar
          </a>
          <a
            href={"https://wa.me/" + phone}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary min-h-12 grow !px-2"
          >
            <MessageCircle size={17} />
            WhatsApp
          </a>
        </>
      )}
    </div>
  );
}
