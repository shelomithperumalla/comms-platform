import { useEffect, useState } from "react";
import { api } from "../api/client";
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

const ROLE_LABELS: Record<string, string> = {
  administrator: "Administrator",
  campaign_manager: "Campaign Manager",
  communication_team: "Communication Team",
};

export default function AppShell({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<User>({ name: "...", role: "" });

  useEffect(() => {
    api
      .get("/auth/me/")
      .then((res) => {
        const me = res.data;
        const fullName = `${me.first_name} ${me.last_name}`.trim();
        setUser({
          name: fullName || me.email.split("@")[0],
          role: ROLE_LABELS[me.role] ?? me.role,
        });
      })
      .catch(() => setUser({ name: "Team member", role: "" }));
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-white lg:block">
        <SidebarContent
          user={user}
          onLogout={onLogout}
        />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink/30"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-white">
            <button
              type="button"
              aria-label="Close menu"
              className="absolute right-4 top-5 z-10 text-muted hover:text-clay"
              onClick={() => setOpen(false)}
            >
              <X size={20} />
            </button>
            <SidebarContent
              user={user}
              onNavigate={() => setOpen(false)}
              onLogout={onLogout}
            />
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            aria-label="Open menu"
            className="text-muted hover:text-clay"
            onClick={() => setOpen(true)}
          >
            <Menu size={24} />
          </button>
          <span className="ml-3 font-serif text-lg">Comms</span>
        </header>

        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}