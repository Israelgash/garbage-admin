"use client";

import * as React from "react";
import { useEffect, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "cleancity-theme";

function getInitialTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const stored = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    return stored === "light" || stored === "dark"
      ? stored
      : prefersDark
        ? "dark"
        : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Defer theme sync to avoid cascading renders. The inline init script already
  // sets the <html> class before hydration, so there is no visual flash.
  useEffect(() => {
    const timer = setTimeout(() => {
      const initial = getInitialTheme();
      setTheme(initial);
      if (initial === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        localStorage.setItem(THEME_KEY, next);
        if (next === "dark") {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      } catch {}
      return next;
    });
  }

  return (
    <ThemeToggleContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeToggleContext.Provider>
  );
}

const ThemeToggleContext = React.createContext<{
  theme: "light" | "dark";
  toggleTheme: () => void;
} | null>(null);

export function useTheme() {
  const ctx = React.useContext(ThemeToggleContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export function ThemeToggle({ className }: { className?: string } = {}) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      className={`rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-foreground hover:bg-surface-muted transition-all ${className || ""}`}
    >
      {theme === "light" ? (
        <>
          <Moon className="mr-2 h-4 w-4" /> Dark mode
        </>
      ) : (
        <>
          <Sun className="mr-2 h-4 w-4" /> Light mode
        </>
      )}
    </button>
  );
}
