"use client";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

const emptySubscribe = () => () => undefined;

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // false on the server / first client render, true afterwards — avoids
  // hydration mismatch without an effect-driven state update.
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  if (!mounted) return <button className="icon-button" aria-label="Toggle theme" type="button"><Moon size={18} /></button>;
  return <button className="icon-button" aria-label="Toggle theme" type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>{resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>;
}
