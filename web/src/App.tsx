import { createHashRouter, Navigate } from "react-router";
import AppShell from "./components/AppShell";
import RouteError from "./components/RouteError";
import InsightsLayout from "./components/InsightsLayout";
import OverviewPane from "./components/OverviewPane";
import FootprintPane from "./components/FootprintPane";
import HubsPane from "./components/HubsPane";
import TreePane from "./components/TreePane";
import CommandsPage from "./pages/Commands";
import CleanupPage from "./pages/Cleanup";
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
          { path: "cleanup/*", element: <CleanupPage /> },
          {
            path: "insights",
            element: <InsightsLayout />,
            children: [
              { index: true, element: <Navigate to="overview" replace /> },
              { path: "overview", element: <OverviewPane /> },
              { path: "footprints", element: <FootprintPane /> },
              { path: "hubs", element: <HubsPane /> },
              { path: "tree", element: <TreePane /> },
            ],
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
