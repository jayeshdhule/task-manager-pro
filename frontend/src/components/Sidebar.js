import React from "react";
import { useAuth } from "@/context/AuthContext";
import { LayoutGrid, Inbox, Clock, CheckCircle2, AlertTriangle, LogOut, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";

const filters = [
  { id: "all", label: "All tasks", icon: LayoutGrid },
  { id: "todo", label: "To do", icon: Inbox },
  { id: "in_progress", label: "In progress", icon: Clock },
  { id: "done", label: "Done", icon: CheckCircle2 },
  { id: "overdue", label: "Overdue", icon: AlertTriangle },
];

export default function Sidebar({ active, onChange, stats }) {
  const { user, logout } = useAuth();

  const countFor = (id) => {
    if (!stats) return null;
    if (id === "all") return stats.total;
    return stats[id] ?? 0;
  };

  return (
    <aside className="w-64 shrink-0 border-r border-border bg-white h-screen sticky top-0 flex flex-col">
      <div className="px-6 py-6 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 grid place-items-center bg-ink text-paper rounded-sm">
            <CheckSquare className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="font-display font-black text-base tracking-tight">Task Manager Pro</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-6">
        <p className="px-3 tracking-label text-ink-muted mb-3">Views</p>
        <ul className="space-y-0.5">
          {filters.map((f) => {
            const Icon = f.icon;
            const isActive = active === f.id;
            const count = countFor(f.id);
            return (
              <li key={f.id}>
                <button
                  data-testid={`filter-${f.id}-btn`}
                  onClick={() => onChange(f.id)}
                  className={
                    "w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm transition-colors " +
                    (isActive
                      ? "bg-ink text-paper"
                      : "text-ink-soft hover:bg-neutral-100")
                  }
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                    {f.label}
                  </span>
                  {count !== null ? (
                    <span
                      className={
                        "text-xs font-mono " +
                        (isActive ? "text-paper/70" : "text-ink-muted")
                      }
                    >
                      {count}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-neutral-100 grid place-items-center text-sm font-medium text-ink">
            {(user?.name || user?.email || "U").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" data-testid="user-name">{user?.name}</p>
            <p className="text-xs text-ink-muted truncate" data-testid="user-email">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={logout}
          data-testid="logout-btn"
          className="w-full h-9 border-border text-ink-soft hover:bg-neutral-50 justify-start gap-2"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </aside>
  );
}
