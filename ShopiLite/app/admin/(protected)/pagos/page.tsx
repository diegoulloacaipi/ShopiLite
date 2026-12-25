import { getConfig, manualAllowed } from "@/lib/payments/config";
import PaymentSettings from "@/components/payment-settings";
export default async function Page() {
  const [w, m] = await Promise.all([
    getConfig("WEBPAY"),
    getConfig("MERCADOPAGO"),
  ]);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Métodos de pago</h1>
        <p className="muted mt-1">
          Configura las pasarelas que estarán disponibles en el checkout.
        </p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <PaymentSettings
          gateway="WEBPAY"
          enabled={w.enabled}
          environment={w.environment}
          configured={!!(w.credentials.commerceCode && w.credentials.apiKey)}
        />
        <PaymentSettings
          gateway="MERCADOPAGO"
          enabled={m.enabled}
          environment={m.environment}
          configured={!!m.credentials.accessToken}
        />
      </div>
      <div className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Pago simulado</h2>
          <span
            className={
              manualAllowed()
                ? "badge bg-mint text-pine"
                : "badge bg-slate-100 text-slate-600"
            }
          >
            {manualAllowed() ? "Disponible" : "Deshabilitado"}
          </span>
        </div>
        <p className="muted mt-2">
          Solo en desarrollo con ALLOW_MANUAL_TEST=true. No procesa dinero real.
        </p>
      </div>
    </div>
  );
}
