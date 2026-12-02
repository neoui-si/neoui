"use client";

import { KanbanProjectBoard, type KanbanProjectColumn, type KanbanProjectTask } from "@/components/neo/kanban-project-board";

// Harbour Lane Studio's spring programme. People and tasks are made up.
const columns: KanbanProjectColumn[] = [
  { id: "todo", title: "To do", tint: "#e3ecfd", ink: "#1e40af" },
  { id: "doing", title: "In progress", tint: "#fbeccb", ink: "#7a4300" },
  { id: "review", title: "In review", tint: "#d9f2e5", ink: "#13603c" },
];

const tasks: KanbanProjectTask[] = [
  {
    id: "t1",
    column: "todo",
    title: "Tenant handover checklist",
    description: "Draft one page covering keys, meter readings and the first-week walkthrough for new tenants.",
    people: [{ name: "Marit Olsen", tint: "#cfe3fb" }, { name: "Jonas Eze", tint: "#fbdcc4" }],
    comments: 3,
    files: 1,
  },
  {
    id: "t2",
    column: "todo",
    title: "Courtyard lighting quote",
    description: "Collect three quotes and compare running costs before the budget meeting.",
    people: [{ name: "Priya Nair", tint: "#e4d5f5" }],
    comments: 1,
    files: 2,
  },
  {
    id: "t3",
    column: "doing",
    title: "Rent schedule for block C",
    description: "Reconcile the new bands with the lease dates and flag any units that fall between two.",
    people: [{ name: "Jonas Eze", tint: "#fbdcc4" }, { name: "Lena Brandt", tint: "#cdeee0" }, { name: "Marit Olsen", tint: "#cfe3fb" }],
    comments: 6,
    files: 2,
  },
  {
    id: "t4",
    column: "review",
    title: "Lift maintenance contract",
    description: "Final wording on response times is ready for sign-off by the property manager.",
    people: [{ name: "Lena Brandt", tint: "#cdeee0" }, { name: "Priya Nair", tint: "#e4d5f5" }],
    comments: 4,
    files: 3,
  },
];

export default function KanbanProjectBoardDemo() {
  return <KanbanProjectBoard title="Spring programme" columns={columns} tasks={tasks} />;
}
