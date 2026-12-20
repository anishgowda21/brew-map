import { NavLink, Outlet } from "react-router";

const ITEMS = [
  { to: "overview", label: "Overview" },
  { to: "footprints", label: "Biggest footprints" },
  { to: "hubs", label: "Most depended on" },
  { to: "tree", label: "Dependency tree" },
];

export default function InsightsLayout() {
  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <nav aria-label="Insights" className="flex shrink-0 gap-1 overflow-x-auto border-b border-line bg-surface p-2 lg:w-56 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
        {ITEMS.map((i) => (
          <NavLink key={i.to} to={i.to} className={({ isActive }) =>
            `whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${isActive ? "bg-soft text-ink" : "text-muted hover:bg-soft hover:text-ink"}`}>
            {i.label}
          </NavLink>
        ))}
      </nav>
      <div className="min-h-0 min-w-0 flex-1"><Outlet /></div>
    </div>
  );
}
