"use client";
import { Brand } from "@/components/brand";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ChartColumn,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Truck,
  CreditCard,
  Store,
  Settings,
  ExternalLink,
  LogOut,
  Bell,
  Menu,
  X,
  Volume2,
  VolumeX,
  ChevronDown,
} from "lucide-react";
import { api, errorText } from "./common";
import { clp } from "@/lib/format";
type Alert = {
  id: string;
  orderNumber: string;
  totalAmount: number;
  inventoryIssue: boolean;
};
const nav = [
  { href: "/admin", name: "Resumen", icon: LayoutDashboard },
  { href: "/admin/analitica", name: "Analítica", icon: ChartColumn },
  { href: "/admin/productos", name: "Productos", icon: Package },
  { href: "/admin/ordenes", name: "Órdenes", icon: ShoppingBag },
  { href: "/admin/reparto", name: "Reparto", icon: Truck },
  { href: "/admin/pagos", name: "Pagos", icon: CreditCard },
  { href: "/admin/tienda", name: "Tienda", icon: Store },
  { href: "/admin/configuraciones", name: "Configuraciones", icon: Settings },
];
function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]),
    [open, setOpen] = useState(false),
    [sound, setSound] = useState(false),
    [problem, setProblem] = useState("");
  const known = useRef(new Set<string>()),
    initialized = useRef(false),
    context = useRef<AudioContext | null>(null),
    soundRef = useRef(false);
  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const data = await api<{ alerts: Alert[] }>("/api/admin/alerts");
        if (!active) return;
        const fresh = data.alerts.some((a) => !known.current.has(a.id));
        if (
          initialized.current &&
          fresh &&
          soundRef.current &&
          context.current?.state === "running"
        ) {
          const ctx = context.current,
            osc = ctx.createOscillator(),
            gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 740;
          gain.gain.setValueAtTime(0.12, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
          osc.connect(gain).connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.25);
        }
        known.current = new Set(data.alerts.map((a) => a.id));
        initialized.current = true;
        setAlerts(data.alerts);
        setProblem("");
      } catch {
        if (active) setProblem("No se pudieron actualizar las alertas.");
      }
    }
    void poll();
    const id = setInterval(poll, 10000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);
  async function toggle() {
    if (!sound) {
      try {
        if (!context.current) context.current = new AudioContext();
        await context.current.resume();
        soundRef.current = true;
        setSound(true);
      } catch {
        setProblem("El navegador bloqueó el sonido.");
      }
    } else {
      soundRef.current = false;
      setSound(false);
    }
  }
  async function acknowledge() {
    try {
      await api("/api/admin/alerts", "POST", { ids: alerts.map((a) => a.id) });
      setAlerts([]);
    } catch (e) {
      setProblem(errorText(e));
    }
  }
  return (
    <div className="relative">
      <button
        aria-label="Alertas"
        onClick={() => setOpen(!open)}
        className="relative rounded-xl border bg-white p-2.5 hover:bg-slate-50"
      >
        <Bell size={21} />
        {alerts.length > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {alerts.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute -right-12 sm:right-0 z-50 mt-3 max-h-[calc(100dvh-5rem)] overflow-auto w-[min(340px,90vw)] rounded-2xl border bg-white p-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Alertas de pedidos</h3>
            <button
              aria-label={sound ? "Desactivar sonido" : "Activar sonido"}
              className="btn-secondary p-2"
              onClick={toggle}
            >
              {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          </div>
          {problem && <p className="error mt-2">{problem}</p>}
          <div className="my-3 max-h-80 space-y-2 overflow-auto">
            {alerts.length === 0 ? (
              <p className="muted py-4 text-center">No hay alertas nuevas.</p>
            ) : (
              alerts.map((a) => (
                <Link
                  onClick={() => setOpen(false)}
                  className="block rounded-xl bg-emerald-50 p-3 text-sm"
                  key={a.id}
                  href={"/admin/ordenes/" + a.id}
                >
                  <b>
                    {a.orderNumber} · {clp(a.totalAmount)}
                  </b>
                  <p>
                    {a.inventoryIssue ? "Revisar stock" : "Pago confirmado"}
                  </p>
                </Link>
              ))
            )}
          </div>
          <button
            disabled={!alerts.length}
            onClick={acknowledge}
            className="btn-primary w-full"
          >
            Marcar como leídas
          </button>
        </div>
      )}
    </div>
  );
}
export default function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname(),
    router = useRouter();
  const [expanded, setExpanded] = useState(false),
    [err, setErr] = useState("");
  const active = nav.find((n) =>
    n.href === "/admin" ? pathname === n.href : pathname.startsWith(n.href),
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col overflow-y-auto  transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${expanded ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-6 py-7">
          <Link
            href="/admin"
            className="flex min-w-0 items-center gap-2 text-xl font-bold tracking-tight"
          >
            <Brand />
          </Link>
          <button
            className="grid size-11 place-items-center lg:hidden"
            onClick={() => setExpanded(false)}
            aria-label="Cerrar menú"
          >
            <X />
          </button>
        </div>
        <div className="px-4 pt-3">
          <div className="mb-5 flex items-center justify-between rounded-xl bg-white/10 p-3">
            <div>
              <p className="text-sm font-semibold">Mi tienda</p>
              <p className="text-xs ">Administración</p>
            </div>
            <ChevronDown size={16} />
          </div>
          <nav className="space-y-1">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                onClick={() => setExpanded(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium ${active?.href === n.href ? "active-nav" : " hover:bg-white/10"}`}
              >
                <n.icon size={19} />
                {n.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="mt-auto space-y-2 p-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm  hover:bg-white/10"
          >
            <ExternalLink size={18} /> Ver tienda
          </Link>
          <button
            onClick={async () => {
              try {
                await api("/api/admin/logout", "POST");
                router.replace("/admin/login");
                router.refresh();
              } catch (e) {
                setErr(errorText(e));
              }
            }}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm  hover:bg-white/10"
          >
            <LogOut size={18} /> Cerrar sesión
          </button>
          {err && <p className="text-xs text-red-200">{err}</p>}
        </div>
      </aside>
      {expanded && (
        <button
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setExpanded(false)}
        />
      )}
      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setExpanded(true)}
              className="grid size-11 place-items-center lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu />
            </button>
            <span className="text-sm font-semibold">
              {active?.name || "Administración"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Alerts />
            <span
              className="grid h-9 w-9 place-items-center rounded-full bg-mint text-sm font-bold text-pine"
              aria-label="Administrador"
            >
              A
            </span>
          </div>
        </header>
        <main className="print-content mx-auto max-w-[1450px] p-3 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
