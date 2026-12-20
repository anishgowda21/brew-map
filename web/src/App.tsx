import { createHashRouter, Navigate } from "react-router";
import AppShell from "./components/AppShell";
import RouteError from "./components/RouteError";
import CommandsPage from "./pages/Commands";
import CleanupPage from "./pages/Cleanup";
import InsightsPage from "./pages/Insights";
import { NotFound } from "./pages/Placeholder";
import PackagesPage from "./pages/Packages";

export const App = createHashRouter([
  {
    path: "/",
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="/packages" replace /> },
          { path: "packages/*", element: <PackagesPage /> },
          { path: "commands", element: <CommandsPage /> },
          { path: "cleanup", element: <CleanupPage /> },
          { path: "insights", element: <InsightsPage /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
