import { useState, type ReactNode } from "react";
import { adminFetchJson } from "./apiClient";

interface AdminShellProps {
  title: string;
  email: string;
  csrfToken: string;
  currentPath: string;
  children: ReactNode;
}

const ADMIN_NAV = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/produits", label: "Produits" },
  { href: "/admin/categories", label: "Catégories" },
  { href: "/admin/pages", label: "Pages & Légal" },
  { href: "/admin/medias", label: "Médiathèque" },
  { href: "/admin/editeur", label: "Éditeur visuel" },
  { href: "/admin/parametres", label: "Paramètres & Sauvegardes" },
];

export function AdminShell({
  title,
  email,
  csrfToken,
  currentPath,
  children,
}: AdminShellProps) {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await adminFetchJson("/api/admin/logout", {
        method: "POST",
        csrfToken,
      });
    } finally {
      window.location.assign("/admin/login");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <a
              href="/admin"
              className="text-base font-bold text-slate-900 no-underline"
            >
              Administration Boutique
            </a>
            <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {email}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Voir le site public
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex min-h-[40px] items-center rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loggingOut ? "Déconnexion..." : "Déconnexion"}
            </button>
          </div>
        </div>

        <nav
          aria-label="Navigation administration"
          className="border-t border-slate-100 bg-slate-50/70"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap gap-1 px-4 py-2 sm:px-6">
            {ADMIN_NAV.map((item) => {
              const active =
                item.href === "/admin"
                  ? currentPath === "/admin" || currentPath === "/admin/"
                  : currentPath.startsWith(item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[38px] items-center rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-700 hover:bg-slate-200/70"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">{title}</h1>
        {children}
      </main>
    </div>
  );
}
