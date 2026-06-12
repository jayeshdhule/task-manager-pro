import React from "react";

const items = [
  { id: "total", label: "Total", key: "total" },
  { id: "todo", label: "To do", key: "todo" },
  { id: "in_progress", label: "In progress", key: "in_progress" },
  { id: "done", label: "Done", key: "done" },
  { id: "overdue", label: "Overdue", key: "overdue", accent: true },
];

export default function StatsBar({ stats }) {
  return (
    <div
      data-testid="stats-bar"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-border border border-border rounded-md overflow-hidden"
    >
      {items.map((it) => {
        const value = stats?.[it.key] ?? 0;
        return (
          <div
            key={it.id}
            data-testid={`stat-${it.id}`}
            className="bg-white px-5 py-5"
          >
            <p className="tracking-label text-ink-muted">{it.label}</p>
            <p
              className={
                "mt-2 font-display font-black text-3xl " +
                (it.accent && value > 0 ? "text-rust" : "text-ink")
              }
            >
              {value}
            </p>
          </div>
        );
      })}
    </div>
  );
}
