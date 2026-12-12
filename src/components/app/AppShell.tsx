"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, ViewTransition } from "react";
import { api, useApi, clearApiCache } from "@/lib/client";
import type { Session } from "@/lib/session";
import { Icon } from "@/components/Icon";
import { Logo, Swirl } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Skeleton, ToastProvider } from "@/components/ui";
import { SessionCtx } from "./session";
import { SECTIONS, sectionFor } from "./sections";

const NAV = SECTIONS;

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
  const sec = sectionFor(pathname);
  const mini = collapsed || isPos; // en la caja se gana espacio para productos y pedido

  return (
    <SessionCtx.Provider value={user}>
      <ToastProvider>
        <div className="flex min-h-dvh" style={{ "--sec": sec.color } as React.CSSProperties}>
          {/* Fondo del menú móvil */}
          <div
            onClick={() => setOpen(false)}
            className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />
          {/* Menú lateral animado */}
          <aside
            className={`side-choco no-print fixed inset-y-0 left-0 z-50 flex flex-col text-crema transition-[transform,width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)]
              ${open ? "translate-x-0" : "-translate-x-full"} w-72 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${mini ? "lg:w-[76px]" : "lg:w-64"}`}
            aria-label="Menú principal"
          >
            <div className="flex h-16 items-center justify-between gap-2 px-4">
              <Link prefetch={false} href="/app" className="h-10 overflow-hidden" aria-label="Inicio">
                {mini ? <Swirl className="hidden h-10 lg:block" /> : null}
                <Logo light className={`h-10 ${mini ? "lg:hidden" : ""}`} />
              </Link>
              <button onClick={() => setOpen(false)} className="grid size-9 place-items-center rounded-full hover:bg-white/10 lg:hidden" aria-label="Cerrar menú">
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
                    style={{ animationDelay: `${i * 35}ms`, "--c": n.color } as React.CSSProperties}
                    className={`group relative flex h-11 animate-rise items-center gap-3 rounded-2xl px-2 font-brand text-[15px] transition duration-200
                      ${active ? "bg-crema text-cafe shadow-[0_6px_16px_-8px_rgb(0_0_0/.5)]" : "text-crema/75 hover:translate-x-0.5 hover:bg-white/10 hover:text-crema"}`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-xl transition duration-300 group-hover:rotate-[-8deg] group-hover:scale-110 ${active ? "text-white" : ""}`}
                      style={{ background: active ? "var(--c)" : "color-mix(in oklab, var(--c) 30%, transparent)" }}
                    >
                      <Icon name={n.icon} className="size-[18px]" />
                    </span>
                    <span className={`truncate transition-opacity ${mini ? "lg:pointer-events-none lg:opacity-0" : ""}`}>{n.label}</span>
                    {active && <span className={`ml-auto size-2 rounded-full ${mini ? "lg:hidden" : ""}`} style={{ background: "var(--c)" }} />}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-3">
              {user ? (
                <div className={`mb-2 flex items-center gap-3 rounded-xl px-2 py-2 ${mini ? "lg:justify-center" : ""}`}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-rosa font-brand text-white ring-2 ring-crema/30">{user.name.charAt(0)}</span>
                  <span className={`min-w-0 ${mini ? "lg:hidden" : ""}`}>
                    <span className="block truncate text-sm font-semibold">{user.name}</span>
                    <span className="block text-xs capitalize text-crema/60">{user.role === "admin" ? "Administrador" : "Cajero"}</span>
                  </span>
                </div>
              ) : (
                <Skeleton className="mb-2 h-12 opacity-30" />
              )}
              <button onClick={logout} className="flex h-10 w-full items-center gap-3 rounded-xl px-3 text-crema/70 hover:bg-white/10 hover:text-white">
                <Icon name="logout" />
                <span className={mini ? "lg:hidden" : ""}>Cerrar sesión</span>
              </button>
              <button onClick={toggleCollapse} className={`mt-1 h-10 w-full items-center gap-3 rounded-xl px-3 text-crema/70 hover:bg-white/10 ${isPos ? "hidden" : "hidden lg:flex"}`} aria-label="Contraer menú">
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
              <span key={sec.href} className="grid size-9 shrink-0 animate-pop place-items-center rounded-xl text-white shadow-sm" style={{ background: sec.color }}>
                <Icon name={sec.icon} className="size-[18px]" />
              </span>
              <p className="min-w-0 truncate font-brand">
                {sec.label}
                <span className="ml-2 hidden text-xs font-normal text-muted sm:inline">sabor {sec.flavor.toLowerCase()}</span>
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
