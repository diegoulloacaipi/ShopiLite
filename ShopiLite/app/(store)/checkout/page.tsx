import { availablePayments } from "@/lib/payments/config";
import Checkout from "@/components/checkout";
export default async function Page() {
  return <Checkout methods={await availablePayments()} />;
}
