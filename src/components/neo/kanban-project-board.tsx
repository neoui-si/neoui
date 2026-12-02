"use client";

import * as React from "react";
import {
  IconArrowRight as ArrowRight,
  IconMessage as Message,
  IconPaperclip as Paperclip,
  IconPlus as Plus,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";

/**
 * neo/ui: an airy Kanban board of status columns. Each column has a count and a run of roomy task
 * cards with a status tag, title, short description, assignees and comment and file counts. The arrow
 * on a card sends it to the next column. Columns stack on a phone. The board brings its own colours.
 */
export interface KanbanProjectColumn {
  id: string;
  title: string;
  /** Tag colours: a tint and the text on it. Keep text at 4.5:1 or more on the tint. */
  tint: string;
  ink: string;
}
export interface KanbanProjectPerson {
  name: string;
  /** Pale tint behind the initials. */
  tint: string;
}
export interface KanbanProjectTask {
  id: string;
  column: string;
  title: string;
  description: string;
  people?: KanbanProjectPerson[];
  comments?: number;
  files?: number;
}
export interface KanbanProjectBoardProps extends Omit<React.ComponentProps<"section">, "children" | "title"> {
  title: string;
  columns: KanbanProjectColumn[];
  tasks: KanbanProjectTask[];
  onTasksChange?: (tasks: KanbanProjectTask[]) => void;
  addLabel?: string;
  /** Accessible name of the button that sends a card on. */
  moveLabel?: (task: string, next: string) => string;
}

const RING = "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-[#0f766e]";
const initials = (name: string) => name.split(" ").map((part) => part[0]).join("").slice(0, 2);

function KanbanProjectBoard({
  title,
  columns,
  tasks: initial,
  onTasksChange,
  addLabel = "New task",
  moveLabel = (task, next) => `Move ${task} to ${next}`,
  className,
  ...props
}: KanbanProjectBoardProps) {
  const [tasks, setTasks] = React.useState(initial);
  const move = (id: string, to: string) => {
    const next = tasks.map((task) => (task.id === id ? { ...task, column: to } : task));
    setTasks(next);
    onTasksChange?.(next);
  };

  return (
    <section {...props} data-slot="kanban-project-board" className={cn("@container w-full min-w-0 rounded-3xl bg-white p-5 text-[#14213d] sm:p-8", className)}>
      <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      <div className="mt-6 grid gap-6 @3xl:grid-cols-3">
        {columns.map((column, ci) => {
          const items = tasks.filter((task) => task.column === column.id);
          const next = columns[ci + 1];
          return (
            <div key={column.id} role="group" aria-label={column.title} className="min-w-0">
              <div className="flex items-baseline gap-2 px-1">
                <h3 className="text-[17px] font-semibold">{column.title}</h3>
                <span className="text-[15px] text-[#5b6578] tabular-nums">{items.length}</span>
              </div>
              <ul className="mt-3 flex list-none flex-col gap-3 p-0">
                {items.map((task) => (
                  <li key={task.id} className="rounded-2xl border border-[#e3e7ee] bg-[#f8f9fb] p-4">
                    <span className="inline-flex rounded-(--radius-pill) px-2.5 py-0.5 text-[12.5px] font-medium" style={{ background: column.tint, color: column.ink }}>
                      {column.title}
                    </span>
                    <h4 className="mt-3 text-[16px] leading-snug font-semibold">{task.title}</h4>
                    <p className="mt-1.5 text-[14px] leading-[1.55] text-[#4b5568]">{task.description}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <div className="flex">
                        {(task.people ?? []).map((person) => (
                          <span
                            key={person.name}
                            title={person.name}
                            role="img"
                            aria-label={person.name}
                            className="-ml-1.5 grid size-7 place-items-center rounded-full border-2 border-[#f8f9fb] text-[11px] font-semibold text-[#14213d] first:ml-0"
                            style={{ background: person.tint }}
                          >
                            {initials(person.name)}
                          </span>
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[13px] text-[#4b5568]">
                        <Message size={15} aria-hidden="true" />
                        <span className="sr-only">Comments </span>
                        {task.comments ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[13px] text-[#4b5568]">
                        <Paperclip size={15} aria-hidden="true" />
                        <span className="sr-only">Files </span>
                        {task.files ?? 0}
                      </span>
                      {next ? (
                        <button
                          type="button"
                          aria-label={moveLabel(task.title, next.title)}
                          onClick={() => move(task.id, next.id)}
                          className={cn("ml-auto grid size-9 cursor-pointer place-items-center rounded-full border border-[#d5dae3] bg-white text-[#14213d] transition-colors hover:bg-[#eef1f6]", RING)}
                        >
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
                {ci === 0 ? (
                  <li>
                    <button
                      type="button"
                      className={cn("flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[#8a94a6] bg-white text-[14px] text-[#4b5568] transition-colors hover:bg-[#f3f5f8]", RING)}
                    >
                      <Plus size={16} aria-hidden="true" />
                      {addLabel}
                    </button>
                  </li>
                ) : null}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export { KanbanProjectBoard };
