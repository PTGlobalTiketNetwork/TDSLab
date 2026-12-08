
  import { lazy, Suspense } from "react";
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";

  // Dev-only visual feedback toolbar (https://github.com/benjitaylor/agentation).
  // import.meta.env.DEV is false in production builds, so this is tree-shaken out.
  const Agentation = import.meta.env.DEV
    ? lazy(() => import("agentation").then((m) => ({ default: m.Agentation })))
    : null;

  createRoot(document.getElementById("root")!).render(
    <>
      <App />
      {Agentation && (
        <Suspense fallback={null}>
          <Agentation />
        </Suspense>
      )}
    </>,
  );
