"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "./cart";
export default function ReceiptSync({
  id,
  paid,
  pending,
}: {
  id: string;
  paid: boolean;
  pending: boolean;
}) {
  const router = useRouter(),
    { ready, clear } = useCart(),
    done = useRef(false);
  useEffect(() => {
    if (ready && paid && !done.current) {
      done.current = true;
      try {
        if (localStorage.getItem("shopilite-last-order") === id) {
          localStorage.removeItem("shopilite-last-order");
          clear();
        }
      } catch {}
    }
  }, [id, paid, ready, clear]);
  useEffect(() => {
    if (!pending) return;
    const refresh = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(refresh);
  }, [pending, router]);
  return null;
}
