import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={`החלף ל${theme === 'light' ? 'מצב אפל' : 'מצב בהיר'}`}
      data-testid="button-theme-toggle"
      title={`מצב נוכחי: ${theme === 'light' ? 'בהיר' : 'אפל'}`}
    >
      {theme === 'light' ? (
        <Moon className="h-5 w-5" />
      ) : (
        <Sun className="h-5 w-5" />
      )}
    </Button>
  );
}
