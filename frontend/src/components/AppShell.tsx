import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard, Megaphone, PlusCircle, Users, PenLine, BarChart3,
  FileText, Settings, Menu, X, LogOut, RadioTower,
} from "lucide-react";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/campaigns", label: "Campaigns", icon: Megaphone, end: true },
  { to: "/campaigns/new", label: "Create campaign", icon: PlusCircle },
  { to: "/audiences", label: "Audiences", icon: Users },
  { to: "/studio", label: "Content studio", icon: PenLine },
  { to: "/analytics", label: "Delivery & analytics", icon: BarChart3 },
  { to: "/templates", label: "Templates", icon: FileText },
  { to: "/settings", label: "Settings", icon: Settings },
];

type User = { name: string; role: string };

function SidebarContent({
  user,
  onNavigate,
  onLogout,
}: {
  user: User;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 p-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
          <RadioTower size={22} />
        </div>
        <div>
          <p className="font-serif text-xl leading-none">Comms</p>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.2em] text-muted">Platform</p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium ${
                isActive ? "bg-brand-soft text-brand" : "text-muted hover:bg-paper"
              }`
            }
          >
            <Icon size={20} strokeWidth={1.6} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-line p-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-paper font-medium">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted">{user.role}</p>
        </div>
        <button onClick={onLogout} aria-label="Log out" className="text-muted hover:text-clay">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  );
}

export default function AppShell({
  onLogout,
  user = { name: "Team member", role: "Admin" },
}: {
  onLogout: () => void;
  user?: User;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 border-r border-line bg-card md:block">
        <SidebarContent user={user} onLogout={onLogout} />
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 md:hidden">
          <p className="font-serif text-lg">Comms</p>
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
        </header>

        <main className="mx-auto max-w-6xl p-5 md:p-10">
          <Outlet />
        </main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 bg-card">
            <button className="absolute right-3 top-3" onClick={() => setOpen(false)} aria-label="Close menu">
              <X size={20} />
            </button>
            <SidebarContent user={user} onNavigate={() => setOpen(false)} onLogout={onLogout} />
          </div>
        </div>
      )}
    </div>
  );
}