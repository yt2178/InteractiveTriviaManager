import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { seedDemoData } from "./lib/localStorage";

// Seed demo data for static deployment
seedDemoData();

createRoot(document.getElementById("root")!).render(<App />);
