"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, ViewTransition } from "react";
import { api, useApi, clearApiCache } from "@/lib/client";
import type { Session } from "@/lib/session";
import { Icon, type IconName } from "@/components/Icon";
import { Logo, Swirl } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Skeleton, ToastProvider } from "@/components/ui";
import { SessionCtx } from "./session";

const NAV: { href: string; label: string; icon: IconName; admin?: boolean }[] = [
  { href: "/app", label: "Panel", icon: "chart" },
  { href: "/app/pos", label: "Punto de venta", icon: "pos" },
  { href: "/app/cocina", label: "Cocina", icon: "chef" },
  { href: "/app/ventas", label: "Ventas", icon: "layers" },
  { href: "/app/facturas", label: "Facturas", icon: "receipt" },
  { href: "/app/catalogo", label: "Catálogo", icon: "icecream" },
  { href: "/app/inventario", label: "Inventario", icon: "box" },
  { href: "/app/clientes", label: "Clientes", icon: "users" },
  { href: "/app/promociones", label: "Promociones", icon: "tag", admin: true },
  { href: "/app/ajustes", label: "Ajustes", icon: "settings", admin: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data } = useApi<{ user: Session }>("/api/auth/me");
  const user = data?.user ?? null;
  const [open, setOpen] = useState(false); // menú móvil
  const [collapsed, setCollapsed] = useState(false); // escritorio

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => setCollapsed(localStorage.getItem("sidebar") === "min"), []);
  function toggleCollapse() {
    localStorage.setItem("sidebar", collapsed ? "full" : "min");
    setCollapsed(!collapsed);
  }

  async function logout() {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    clearApiCache();
    window.location.href = "/login";
  }

  const items = NAV.filter((n) => !n.admin || user?.role === "admin");
  const isActive = (href: string) => (href === "/app" ? pathname === "/app" : pathname.startsWith(href));
  const isPos = pathname.startsWith("/app/pos");
  const mini = collapsed || isPos; // en la caja se gana espacio para productos y pedido

  return (
    <SessionCtx.Provider value={user}>
      <ToastProvider>
        <div className="flex min-h-dvh">
          {/* Fondo del menú móvil */}
          <div
            onClick={() => setOpen(false)}
            className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />
          {/* Menú lateral animado */}
          <aside
            className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col border-r border-line bg-surface transition-[transform,width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]
              ${open ? "translate-x-0" : "-translate-x-full"} w-72 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${mini ? "lg:w-[76px]" : "lg:w-64"}`}
            aria-label="Menú principal"
          >
            <div className="flex h-16 items-center justify-between gap-2 px-4">
              <Link prefetch={false} href="/app" className="h-10 overflow-hidden" aria-label="Inicio">
                {mini ? <Swirl className="hidden h-10 lg:block" /> : null}
                <Logo className={`h-10 ${mini ? "lg:hidden" : ""}`} />
              </Link>
              <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-surface-2 lg:hidden" aria-label="Cerrar menú">
                <Icon name="x" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
              {items.map((n, i) => {
                const active = isActive(n.href);
                return (
                  <Link prefetch={false}
                    key={n.href}
                    href={n.href}
                    title={mini ? n.label : undefined}
                    style={{ animationDelay: `${i * 35}ms` }}
                    className={`group relative flex h-11 animate-rise items-center gap-3 rounded-xl px-3 font-brand text-[15px] transition
                      ${active ? "bg-accent/10 text-accent" : "text-muted hover:bg-surface-2 hover:text-ink"}`}
                  >
                    <span className={`absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent transition-all duration-300 ${active ? "opacity-100" : "scale-y-0 opacity-0"}`} />
                    <Icon name={n.icon} className="size-5 shrink-0 transition-transform group-hover:scale-110" />
                    <span className={`truncate transition-opacity ${mini ? "lg:pointer-events-none lg:opacity-0" : ""}`}>{n.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-line p-3">
              {user ? (
                <div className={`mb-2 flex items-center gap-3 rounded-xl px-2 py-2 ${mini ? "lg:justify-center" : ""}`}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-brand text-primary-ink">{user.name.charAt(0)}</span>
                  <span className={`min-w-0 ${mini ? "lg:hidden" : ""}`}>
                    <span className="block truncate text-sm font-semibold">{user.name}</span>
                    <span className="block text-xs capitalize text-muted">{user.role === "admin" ? "Administrador" : "Cajero"}</span>
                  </span>
                </div>
              ) : (
                <Skeleton className="mb-2 h-12" />
              )}
              <button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-muted hover:bg-danger/10 hover:text-danger">
                <Icon name="logout" />
                <span className={mini ? "lg:hidden" : ""}>Cerrar sesión</span>
              </button>
              <button onClick={toggleCollapse} className={`mt-1 h-10 w-full items-center gap-3 rounded-xl px-3 text-muted hover:bg-surface-2 ${isPos ? "hidden" : "hidden lg:flex"}`} aria-label="Contraer menú">
                <Icon name={collapsed ? "chevronRight" : "chevronLeft"} />
                <span className={mini ? "lg:hidden" : ""}>Contraer</span>
              </button>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="no-print glass-surface sticky top-0 z-30 flex h-16 items-center gap-3 !rounded-none !border-x-0 !border-t-0 px-4 md:px-6">
              <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full hover:bg-surface-2 lg:hidden" aria-label="Abrir menú">
                <Icon name="menu" />
              </button>
              <p className="truncate font-brand text-muted">
                {items.find((n) => isActive(n.href))?.label ?? "Rosinelda"}
              </p>
              <div className="ml-auto flex items-center gap-2">
                <Link prefetch={false} href="/" target="_blank" className="hidden h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm hover:bg-surface-2 sm:flex">
                  <Icon name="eye" className="size-4" /> Ver sitio público
                </Link>
                <ThemeToggle />
              </div>
            </header>
            <main className={`app-bg min-w-0 flex-1 ${isPos ? "p-0" : "p-4 md:p-8"}`}>
              {/* Cada pantalla entra deslizándose y la anterior se desvanece (View Transitions) */}
              <ViewTransition key={pathname} enter="page-in" exit="page-out" default="none">
                <div>{children}</div>
              </ViewTransition>
            </main>
          </div>
        </div>
      </ToastProvider>
    </SessionCtx.Provider>
  );
}
