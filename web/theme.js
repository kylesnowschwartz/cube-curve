// Light or dark mode. The page follows the system setting until the reader
// presses the sun and moon button; the browser then remembers that choice.
// This file loads in the head, so the mode is set before the page is drawn.
(() => {
  const KEY = "cube-curve-theme";
  const system = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => {
    try {
      const mode = localStorage.getItem(KEY);
      return mode === "light" || mode === "dark" ? mode : null;
    } catch {
      return null;
    }
  };
  const show = () => {
    const mode = saved() ?? (system.matches ? "dark" : "light");
    document.documentElement.dataset.theme = mode;
    const button = document.getElementById("theme");
    if (button) button.setAttribute("aria-label", mode === "dark" ? "Change to light mode" : "Change to dark mode");
  };
  show();
  system.addEventListener("change", show);
  document.addEventListener("DOMContentLoaded", () => {
    show();
    document.getElementById("theme")?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(KEY, next);
      } catch {
        // The choice then lasts until the page is closed.
      }
      document.documentElement.dataset.theme = next;
      show();
    });
  });
})();
