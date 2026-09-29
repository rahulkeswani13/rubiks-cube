import { lazy, Suspense } from "react";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { useRoute } from "./router";
import { useTheme } from "./theme";
import { SiteFooter } from "../ui/SiteFooter";

const Welcome = lazy(() => import("../pages/Welcome").then((module) => ({ default: module.Welcome })));
const LearnPage = lazy(() =>
  import("../pages/LearnPage").then((module) => ({ default: module.LearnPage })),
);
const SolvePage = lazy(() =>
  import("../pages/SolvePage").then((module) => ({ default: module.SolvePage })),
);

export function App() {
  const route = useRoute();
  useTheme();

  return (
    <>
      <p id="live-region" className="sr-only" aria-live="polite" />
      <Suspense fallback={<div className="page route-fallback" />}>
        {route.name === "welcome" ? <Welcome /> : null}
        {route.name === "learn" ? <LearnPage size={route.size} lessonId={route.lessonId} /> : null}
        {route.name === "solve" ? <SolvePage size={route.size} /> : null}
      </Suspense>
      <ShortcutsDialog />
      <SiteFooter />
    </>
  );
}
