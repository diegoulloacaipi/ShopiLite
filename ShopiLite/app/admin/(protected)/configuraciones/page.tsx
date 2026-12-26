import Configuration from "@/components/configuration";
import { canIndex, siteOrigin, getSettings } from "@/lib/seo";
import { readDelivery } from "@/lib/delivery";
export default async function Page() {
  const s = await getSettings();
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="page-title">Configuraciones</h1>
      <Configuration
        delivery={readDelivery(s?.delivery)}
        site={siteOrigin()}
        indexable={canIndex()}
        initial={{
          seoCity: s?.seoCity || "Puerto Montt",
          seoTitle: s?.seoTitle || "",
          seoDescription: s?.seoDescription || "",
          googleVerification: s?.googleVerification || "",
        }}
      />
    </div>
  );
}
