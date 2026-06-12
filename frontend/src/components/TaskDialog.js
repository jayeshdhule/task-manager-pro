import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { CalendarIcon, X } from "lucide-react";
import { format } from "date-fns";

const empty = {
  title: "",
  description: "",
  priority: "medium",
  status: "todo",
  due_date: null,
};

export default function TaskDialog({ open, onOpenChange, initial, onSubmit, saving }) {
  const [form, setForm] = useState(empty);

  useEffect(() => {
    if (open) {
      setForm(initial ? {
        title: initial.title || "",
        description: initial.description || "",
        priority: initial.priority || "medium",
        status: initial.status || "todo",
        due_date: initial.due_date ? new Date(initial.due_date) : null,
      } : empty);
    }
  }, [open, initial]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    await onSubmit({
      title: form.title.trim(),
      description: form.description,
      priority: form.priority,
      status: form.status,
      due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] bg-white border-border" data-testid="task-dialog">
        <DialogHeader>
          <DialogTitle className="font-display font-black text-2xl tracking-tight">
            {initial ? "Edit task" : "New task"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <Label htmlFor="title" className="tracking-label text-ink-muted">Title</Label>
            <Input
              id="title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="What needs to be done?"
              className="mt-2 h-11 bg-white"
              data-testid="task-title-input"
              autoFocus
            />
          </div>

          <div>
            <Label htmlFor="description" className="tracking-label text-ink-muted">Description</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Optional notes, links, context..."
              className="mt-2 min-h-[88px] bg-white resize-none"
              data-testid="task-description-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="tracking-label text-ink-muted">Priority</Label>
              <Select
                value={form.priority}
                onValueChange={(v) => setForm({ ...form, priority: v })}
              >
                <SelectTrigger className="mt-2 h-11 bg-white" data-testid="task-priority-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low" data-testid="priority-low">Low</SelectItem>
                  <SelectItem value="medium" data-testid="priority-medium">Medium</SelectItem>
                  <SelectItem value="high" data-testid="priority-high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="tracking-label text-ink-muted">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger className="mt-2 h-11 bg-white" data-testid="task-status-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo" data-testid="status-todo">To do</SelectItem>
                  <SelectItem value="in_progress" data-testid="status-in-progress">In progress</SelectItem>
                  <SelectItem value="done" data-testid="status-done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="tracking-label text-ink-muted">Due date</Label>
            <div className="mt-2 flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full justify-start text-left font-normal bg-white border-border"
                    data-testid="task-due-date-btn"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4 text-ink-muted" />
                    {form.due_date ? format(form.due_date, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-white" align="start">
                  <Calendar
                    mode="single"
                    selected={form.due_date || undefined}
                    onSelect={(d) => setForm({ ...form, due_date: d || null })}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {form.due_date ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setForm({ ...form, due_date: null })}
                  data-testid="task-due-date-clear"
                  className="h-11 w-11"
                >
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-border"
              data-testid="task-dialog-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-ink hover:bg-ink-soft text-paper"
              data-testid="task-dialog-submit"
            >
              {saving ? "Saving..." : initial ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
