import { useEffect, useState } from "react";

export type ThemeChoice = "dark" | "light" | "system";

/** Les mêmes clés et noms de thèmes sont lus par public/theme-init.js avant l'affichage. */
const THEME_KEY = "todo-priority-app:theme";
const SOUND_KEY = "todo-priority-app:sound";
const THEMES = { dark: "night", light: "winter" } as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Préférence non essentielle : elle reste valable jusqu'à la fermeture.
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeChoice>(() => {
    const stored = read(THEME_KEY);
    return stored === "light" || stored === "system" ? stored : "dark";
  });

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: light)");
    const apply = () => {
      const resolved = theme === "system" ? (media?.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = THEMES[resolved];
    };
    apply();
    save(THEME_KEY, theme);
    media?.addEventListener("change", apply);
    return () => media?.removeEventListener("change", apply);
  }, [theme]);

  return [theme, setTheme] as const;
}

export function useSound() {
  const [sound, setSound] = useState(() => read(SOUND_KEY) !== "off");
  useEffect(() => save(SOUND_KEY, sound ? "on" : "off"), [sound]);
  return [sound, setSound] as const;
}
