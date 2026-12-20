import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/figtree";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "./index.css";
import { App } from "./App.tsx";
import { initTheme } from "./store/theme.ts";
import { useGraphStore } from "./store/graph.ts";
import { RouterProvider } from "react-router";

initTheme();
void useGraphStore.getState().load();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={App} />
  </StrictMode>,
);
