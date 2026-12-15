import { useLayoutEffect } from "react";
import "./tokens.css";
import "./panel.css";

// Marks <html> as the lb-world while the home page, /admin or /login is mounted.
export default function useLbWorld() {
  useLayoutEffect(() => {
    const el = document.documentElement;
    el.classList.add("lb-world");
    return () => el.classList.remove("lb-world");
  }, []);
}
