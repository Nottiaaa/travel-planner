import { Moon, Sun } from "lucide-react";
import { cx } from "../lib/cx";
import { useTheme } from "../lib/store";

interface ThemeToggleProps {
  label?: boolean;
  className?: string;
}

export function ThemeToggle({ label = false, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === "light" ? "切换到深色模式" : "切换到浅色模式";
  return (
    <button
      type="button"
      className={cx("theme-toggle", label && "theme-toggle--labelled", className)}
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {theme === "light" ? <Moon size={17} strokeWidth={1.7} aria-hidden /> : <Sun size={17} strokeWidth={1.7} aria-hidden />}
      {label && <span>{theme === "light" ? "夜间模式" : "日间模式"}</span>}
    </button>
  );
}
