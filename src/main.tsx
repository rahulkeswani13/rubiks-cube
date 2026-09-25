import { inject } from "@vercel/analytics";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-400-italic.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import { applyFaceColors } from "./cube/palette";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/layout.css";
import "./styles/components.css";

applyFaceColors();

const host = window.location.hostname;
if (import.meta.env.PROD && host !== "localhost" && host !== "127.0.0.1") {
  inject();
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("Missing #root");
}

createRoot(root).render(<App />);
