import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { Logo } from "@/components/Logo";
import { Photo } from "@/components/Photo";

export const metadata: Metadata = { title: "Iniciar sesión", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden lg:block">
        <Photo src="/media/fotos/copa-rosinelda.jpg" alt="Copa Rosinelda" fill priority sizes="50vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cafe/60 via-transparent to-transparent" />
        <div className="glass-cafe absolute inset-x-10 bottom-10 rounded-[2rem] p-8 text-crema">
          <p className="font-display text-5xl font-semibold leading-tight">El placer de saborear</p>
          <p className="mt-3 max-w-md text-lg opacity-90">Sistema de gestión de Rosinelda: ventas, facturación e inventario en un solo lugar.</p>
        </div>
      </section>
      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm animate-rise">
          <Link href="/" className="mb-10 inline-block h-16" aria-label="Volver al sitio">
            <Logo className="h-16" />
          </Link>
          <h1 className="font-display text-3xl font-semibold text-primary">Bienvenida, bienvenido</h1>
          <p className="mb-8 mt-1 text-muted">Ingresa con tu usuario de caja o de administración.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
