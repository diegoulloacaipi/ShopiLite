"use client";
import { Brand } from "@/components/brand";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ArrowRight } from "lucide-react";
import Link from "next/link";
import { api, errorText } from "@/components/common";
export default function Login() {
  const [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <main className="grid min-h-screen place-items-center login p-5">
      <div className="card w-full max-w-md p-8 sm:p-10">
        <div className="mb-9 flex min-w-0 items-center gap-2 text-xl font-bold">
          <Brand />
        </div>
        <div className="mb-2 text-pine">
          <LockKeyhole size={24} />
        </div>
        <h1 className="page-title">Panel de administración</h1>
        <p className="muted mb-7 mt-2">Ingresa la contraseña de tu tienda.</p>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api("/api/admin/login", "POST", { password });
              router.replace("/admin");
              router.refresh();
            } catch (e) {
              setError(errorText(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block">
            <span className="label">Contraseña</span>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          </label>
          {error && <div className="error">{error}</div>}
          <button disabled={busy} className="btn-primary w-full">
            {busy ? "Ingresando…" : "Ingresar"}
            <ArrowRight size={17} />
          </button>
        </form>
        <Link href="/" className="mt-5 block text-sm text-pine">
          Volver a la tienda
        </Link>
      </div>
    </main>
  );
}
