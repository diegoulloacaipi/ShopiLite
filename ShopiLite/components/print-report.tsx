"use client";
import { Printer } from "lucide-react";
export default function PrintReport() {
  return (
    <button className="btn-secondary no-print" onClick={() => window.print()}>
      <Printer size={17} />
      Imprimir / PDF
    </button>
  );
}
