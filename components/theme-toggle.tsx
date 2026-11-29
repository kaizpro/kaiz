"use client";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return <Button aria-label="Toggle color theme" variant="ghost" size="sm" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className="w-8 px-0"><Sun className="atlas-theme-sun size-4" aria-hidden="true"/><Moon className="atlas-theme-moon size-4" aria-hidden="true"/></Button>;
}
