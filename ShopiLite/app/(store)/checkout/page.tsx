import { availablePayments } from "@/lib/payments/config";
import { readDelivery } from "@/lib/delivery";
import { getSettings } from "@/lib/seo";
import Checkout from "@/components/checkout";
export default async function Page() {
  const [settings, methods] = await Promise.all([
    getSettings(),
    availablePayments(),
  ]);
  const { enabled, lat, lng, freeKm, nearKm, nearFee, farFee, sectors, maxKm } =
    readDelivery(settings?.delivery);
  return (
    <Checkout
      methods={methods}
      delivery={
        enabled && lat !== null && lng !== null
          ? { lat, lng, freeKm, nearKm, nearFee, farFee, sectors, maxKm }
          : null
      }
    />
  );
}
