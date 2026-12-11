import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app/AppShell";

export const metadata: Metadata = { title: { default: "Gestión", template: "%s · Gestión Rosinelda" }, robots: { index: false } };

function ShellFallback() {
  return (
    <div className="flex min-h-dvh" aria-busy="true">
      <div className="hidden w-64 border-r border-line bg-surface lg:block" />
      <div className="flex-1 p-8">
        <div className="skeleton mb-6 h-10 w-64" />
        <div className="skeleton h-96" />
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
