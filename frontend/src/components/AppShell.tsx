import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  LayoutDashboard, Megaphone, PenLine, Users, BarChart3,
  FileText, Settings, Menu, X, LogOut,
} from 'lucide-react'

const nav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/studio', label: 'Content Studio', icon: PenLine },
  { to: '/audiences', label: 'Audiences', icon: Users },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/templates', label: 'Templates', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function SidebarContent({
  onNavigate,
  onLogout,
}: {
  onNavigate?: () => void
  onLogout: () => void
}) {
  return (
    <div className="flex h-full flex-col p-4">
      <div className="px-2 py-3">
        <p className="font-serif text-2xl font-semibold text-brand">Sandesh</p>
        <p className="text-xs text-muted">Public awareness platform</p>
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-1">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium ${
                isActive
                  ? 'bg-brand-soft text-brand'
                  : 'text-muted hover:bg-line/50'
              }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={onLogout}
        className="flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium text-muted hover:bg-clay-soft hover:text-clay"
      >
        <LogOut size={18} />
        Log out
      </button>
    </div>
  )
}

export default function AppShell({ onLogout }: { onLogout: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen md:flex">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-card md:block">
        <SidebarContent onLogout={onLogout} />
      </aside>

      <div className="min-w-0 flex-1">
        {/* mobile top bar */}
        <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3 md:hidden">
          <p className="font-serif text-lg font-semibold text-brand">Sandesh</p>
          <button onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
        </header>

        <main className="mx-auto max-w-6xl p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      {/* mobile sheet */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-72 border-r border-line bg-card">
            <button
              className="absolute right-3 top-3"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} onLogout={onLogout} />
          </div>
        </div>
      )}
    </div>
  )
}