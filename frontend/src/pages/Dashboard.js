import React, { useEffect, useMemo, useState, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import StatsBar from "@/components/StatsBar";
import TaskCard from "@/components/TaskCard";
import TaskDialog from "@/components/TaskDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Search } from "lucide-react";
import api, { formatApiErrorDetail } from "@/lib/api";
import { toast } from "sonner";
import { isPast, parseISO } from "date-fns";

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, todo: 0, in_progress: 0, done: 0, overdue: 0 });
  const [filter, setFilter] = useState("all"); // all|todo|in_progress|done|overdue
  const [priority, setPriority] = useState("any");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get("/tasks/stats");
      setStats(data);
    } catch {
      /* ignore */
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== "all" && filter !== "overdue") params.status = filter;
      if (priority !== "any") params.priority = priority;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get("/tasks", { params });
      setTasks(data);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail) || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [filter, priority, search]);

  useEffect(() => {
    loadTasks();
    loadStats();
  }, [loadTasks, loadStats]);

  const visibleTasks = useMemo(() => {
    if (filter !== "overdue") return tasks;
    const now = new Date();
    return tasks.filter((t) => {
      if (t.status === "done" || !t.due_date) return false;
      try {
        const dt = typeof t.due_date === "string" ? parseISO(t.due_date) : new Date(t.due_date);
        return isPast(dt) && dt < now;
      } catch {
        return false;
      }
    });
  }, [tasks, filter]);

  const onCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const onEdit = (task) => {
    setEditing(task);
    setDialogOpen(true);
  };

  const onSubmit = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/tasks/${editing.id}`, payload);
        toast.success("Task updated");
      } else {
        await api.post("/tasks", payload);
        toast.success("Task created");
      }
      setDialogOpen(false);
      setEditing(null);
      await Promise.all([loadTasks(), loadStats()]);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail) || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const onStatusChange = async (task, nextStatus) => {
    try {
      await api.patch(`/tasks/${task.id}`, { status: nextStatus });
      await Promise.all([loadTasks(), loadStats()]);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail) || "Update failed");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      toast.success("Task deleted");
      setDeleteTarget(null);
      await Promise.all([loadTasks(), loadStats()]);
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail) || "Delete failed");
    }
  };

  return (
    <div className="flex bg-paper">
      <Sidebar active={filter} onChange={setFilter} stats={stats} />

      <main className="flex-1 min-w-0">
        {/* Top bar */}
        <header className="border-b border-border bg-white">
          <div className="px-6 lg:px-10 py-5 flex items-center justify-between gap-4">
            <div>
              <p className="tracking-label text-ink-muted">Workspace</p>
              <h1 className="font-display font-black text-2xl tracking-tight">Today's focus</h1>
            </div>
            <Button
              onClick={onCreate}
              className="h-10 bg-ink hover:bg-ink-soft text-paper gap-2"
              data-testid="create-task-btn"
            >
              <Plus className="h-4 w-4" /> New task
            </Button>
          </div>
        </header>

        <div className="px-6 lg:px-10 py-8 space-y-8">
          <section className="animate-fade-in">
            <StatsBar stats={stats} />
          </section>

          <section className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted" />
              <Input
                placeholder="Search tasks..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 bg-white border-border"
                data-testid="search-input"
              />
            </div>
            <Select value={priority} onValueChange={setPriority}>
              <SelectTrigger className="w-full sm:w-40 h-10 bg-white" data-testid="filter-priority-select">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">All priorities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </section>

          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-bold text-xl tracking-tight">
                {filterLabel(filter)}
              </h2>
              <p className="text-xs text-ink-muted font-mono" data-testid="task-count">
                {visibleTasks.length} {visibleTasks.length === 1 ? "task" : "tasks"}
              </p>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-24 bg-white border border-border rounded-md animate-pulse" />
                ))}
              </div>
            ) : visibleTasks.length === 0 ? (
              <EmptyState onCreate={onCreate} filter={filter} />
            ) : (
              <div className="space-y-3" data-testid="task-list">
                {visibleTasks.map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    onEdit={onEdit}
                    onDelete={(task) => setDeleteTarget(task)}
                    onStatusChange={onStatusChange}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      <TaskDialog
        open={dialogOpen}
        onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null); }}
        initial={editing}
        onSubmit={onSubmit}
        saving={saving}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent data-testid="delete-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-black">Delete this task?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. "{deleteTarget?.title}" will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="delete-cancel-btn">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              data-testid="delete-confirm-btn"
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function filterLabel(f) {
  switch (f) {
    case "todo": return "To do";
    case "in_progress": return "In progress";
    case "done": return "Done";
    case "overdue": return "Overdue";
    default: return "All tasks";
  }
}

function EmptyState({ onCreate, filter }) {
  return (
    <div
      data-testid="empty-state"
      className="border border-dashed border-border rounded-md bg-white px-6 py-16 text-center"
    >
      <div className="mx-auto h-12 w-12 grid place-items-center rounded-md bg-neutral-100 mb-4">
        <Plus className="h-5 w-5 text-ink-muted" />
      </div>
      <h3 className="font-display font-bold text-xl tracking-tight">
        {filter === "all" ? "Inbox zero" : "Nothing here"}
      </h3>
      <p className="mt-2 text-sm text-ink-muted max-w-sm mx-auto">
        {filter === "all"
          ? "Capture your first task to get going. Small wins compound."
          : "No tasks match this view right now."}
      </p>
      <Button
        onClick={onCreate}
        className="mt-5 bg-ink hover:bg-ink-soft text-paper gap-2"
        data-testid="empty-create-task-btn"
      >
        <Plus className="h-4 w-4" /> Create a task
      </Button>
    </div>
  );
}
