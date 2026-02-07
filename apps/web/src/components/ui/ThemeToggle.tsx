import { Moon, Sun, Monitor } from "lucide-react";
import { useThemeStore } from "@/stores/themeStore";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { theme, setTheme } = useThemeStore();

  return (
    <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-md">
      <button
        className={cn(
          "p-1.5 rounded",
          theme === "light"
            ? "bg-white dark:bg-gray-700 shadow-sm"
            : "hover:bg-gray-200 dark:hover:bg-gray-700"
        )}
        onClick={() => setTheme("light")}
        title="Light mode"
      >
        <Sun className="h-4 w-4 text-gray-600 dark:text-gray-300" />
      </button>
      <button
        className={cn(
          "p-1.5 rounded",
          theme === "dark"
            ? "bg-white dark:bg-gray-700 shadow-sm"
            : "hover:bg-gray-200 dark:hover:bg-gray-700"
        )}
        onClick={() => setTheme("dark")}
        title="Dark mode"
      >
        <Moon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
      </button>
      <button
        className={cn(
          "p-1.5 rounded",
          theme === "system"
            ? "bg-white dark:bg-gray-700 shadow-sm"
            : "hover:bg-gray-200 dark:hover:bg-gray-700"
        )}
        onClick={() => setTheme("system")}
        title="System theme"
      >
        <Monitor className="h-4 w-4 text-gray-600 dark:text-gray-300" />
      </button>
    </div>
  );
}
