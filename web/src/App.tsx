import { createHashRouter, Navigate } from "react-router";
import AppShell from "./components/AppShell";
import RouteError from "./components/RouteError";
import { NotFound, Placeholder } from "./pages/Placeholder";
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
          {
            path: "commands",
            element: <Placeholder title="Commands" step={6} />,
          },
          {
            path: "cleanup",
            element: <Placeholder title="Cleanup" step={7} />,
          },
          {
            path: "insights",
            element: <Placeholder title="Insights" step={8} />,
          },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
