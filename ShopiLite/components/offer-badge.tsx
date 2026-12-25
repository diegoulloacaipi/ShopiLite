import { displayDay, type Offer } from "@/lib/pricing";
export default function OfferBadge({ offer }: { offer?: Offer | null }) {
  if (!offer) return null;
  return (
    <span className="my-2 inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-rose-50 px-2 py-1.5 text-xs font-semibold text-rose-900 ring-1 ring-inset ring-rose-200">
      <b className="rounded-md bg-rose-700 px-2 py-1 text-sm text-white">
        −{offer.percent}%
      </b>
      <span>Hasta el {displayDay(offer.end)}</span>
    </span>
  );
}
