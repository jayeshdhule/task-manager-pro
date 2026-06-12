import React from "react";
import { Trash2, Pencil, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format, isPast, parseISO } from "date-fns";

const priorityStyles = {
  low: "border-neutral-300 text-neutral-600 bg-neutral-50",
  medium: "border-amber-300 text-amber-700 bg-amber-50",
  high: "border-red-300 text-red-700 bg-red-50",
};

const statusLabels = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
};

const statusStyles = {
  todo: "bg-neutral-100 text-ink-soft",
  in_progress: "bg-rust-50 text-rust border border-rust/20",
  done: "bg-emerald-50 text-emerald-700 border border-emerald-200",
};

function formatDue(d) {
  if (!d) return null;
  try {
    const dt = typeof d === "string" ? parseISO(d) : new Date(d);
    return { dt, label: format(dt, "MMM d") };
  } catch {
    return null;
  }
}

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const due = formatDue(task.due_date);
  const overdue = due && task.status !== "done" && isPast(due.dt);

  const nextStatus =
    task.status === "todo" ? "in_progress" :
    task.status === "in_progress" ? "done" :
    "todo";

  return (
    <div
      data-testid={`task-card-${task.id}`}
      className="group bg-white border border-border rounded-md p-5 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 animate-fade-in"
    >
      <div className="flex items-start justify-between gap-3">
        <button
          onClick={() => onStatusChange(task, nextStatus)}
          data-testid={`task-toggle-status-${task.id}`}
          className="mt-1 h-4 w-4 shrink-0 rounded-sm border-2 border-ink-soft hover:bg-neutral-100 transition-colors"
          aria-label="Toggle status"
        >
          {task.status === "done" ? (
            <span className="block h-full w-full bg-ink rounded-[1px]" />
          ) : task.status === "in_progress" ? (
            <span className="block h-full w-full bg-rust rounded-[1px]" />
          ) : null}
        </button>

        <div className="flex-1 min-w-0">
          <h3
            className={
              "font-display font-bold text-lg leading-tight tracking-tight " +
              (task.status === "done" ? "line-through text-ink-muted" : "text-ink")
            }
            data-testid={`task-title-${task.id}`}
          >
            {task.title}
          </h3>
          {task.description ? (
            <p className="mt-1 text-sm text-ink-muted line-clamp-2">{task.description}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={`text-[10px] tracking-label py-0.5 ${priorityStyles[task.priority]}`}
              data-testid={`task-priority-${task.id}`}
            >
              {task.priority}
            </Badge>
            <span
              className={`inline-flex items-center text-[10px] tracking-label px-2 py-0.5 rounded ${statusStyles[task.status]}`}
              data-testid={`task-status-${task.id}`}
            >
              {statusLabels[task.status]}
            </span>
            {due ? (
              <span
                data-testid={`task-due-${task.id}`}
                className={
                  "inline-flex items-center gap-1 text-xs " +
                  (overdue ? "text-red-600 font-medium" : "text-ink-muted")
                }
              >
                {overdue ? <AlertTriangle className="h-3 w-3" /> : null}
                Due {due.label}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(task)}
            data-testid={`task-edit-btn-${task.id}`}
            className="h-8 w-8 grid place-items-center rounded hover:bg-neutral-100 text-ink-muted hover:text-ink"
            aria-label="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(task)}
            data-testid={`task-delete-btn-${task.id}`}
            className="h-8 w-8 grid place-items-center rounded hover:bg-red-50 text-ink-muted hover:text-red-600"
            aria-label="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
