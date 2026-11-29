import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { LogOut, Menu, X, Home, Settings, Users, BarChart3, Info, Shield } from "lucide-react";
import ThemeToggle from "@/components/theme-toggle";
import { useState } from "react";

export default function Header() {
  const { user, logoutMutation } = useAuth();
  const [location, setLocation] = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => setLocation("/auth"),
    });
  };

  const isAdmin = user?.isAdmin || user?.isSuperAdmin;
  const isSuperAdmin = user?.isSuperAdmin;

  const navItems = user ? [
    { label: "בית", icon: Home, href: "/", show: true },
    { label: "ניהול", icon: Shield, href: "/admin", show: isAdmin },
    { label: "בקשות חוזרות", icon: Shield, href: "/retry-requests", show: isAdmin },
    { label: "סטטיסטיקות", icon: BarChart3, href: "/stats", show: isAdmin },
    { label: "משתמשים", icon: Users, href: "/users", show: isSuperAdmin },
    { label: "הגדרות", icon: Settings, href: "/settings", show: true },
    { label: "אודות", icon: Info, href: "/about", show: true },
  ] : [
    { label: "אודות", icon: Info, href: "/about", show: true },
  ];

  const visibleNavItems = navItems.filter(item => item.show);

  return (
    <header className="border-b border-border bg-background sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-4">
          {/* Logo/Title */}
          <button
            type="button"
            onClick={() => setLocation("/")}
            className="flex flex-shrink-0 items-center gap-2 bg-transparent p-0 hover:bg-transparent"
            aria-label="חזרה לדף הבית"
          >
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
              ש
            </div>
            <span className="text-xl font-bold hidden sm:block">חידון טריוויה</span>
          </button>

          {/* Desktop Navigation */}
          <nav aria-label="ניווט ראשי" className="hidden md:flex items-center gap-1">
            {visibleNavItems.map((item) => (
              <Button
                key={item.href}
                variant="ghost"
                size="sm"
                onClick={() => setLocation(item.href)}
                className="gap-1"
                aria-current={location === item.href ? "page" : undefined}
                data-testid={`nav-${item.label}`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Button>
            ))}
          </nav>

          {/* User Info & Controls */}
          <div className="flex items-center gap-2">
            {user && (
              <div className="hidden sm:flex items-center gap-3 text-sm">
                <div className="text-right">
                  <p className="font-semibold">{user.username}</p>
                  <p className="text-xs text-muted-foreground">
                    {isSuperAdmin ? "מנהל ראשי" : isAdmin ? "מנהל" : "משתמש"}
                  </p>
                </div>
              </div>
            )}

            <ThemeToggle />

            {user && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                disabled={logoutMutation.isPending}
                data-testid="button-logout"
                title="התנתקות"
                aria-label="התנתקות"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            )}

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden"
              aria-label={isMenuOpen ? "סגירת תפריט ניווט" : "פתיחת תפריט ניווט"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
              data-testid="button-menu"
            >
              {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav
          id="mobile-navigation"
          aria-label="ניווט לנייד"
          hidden={!isMenuOpen}
          className="md:hidden mt-4 pb-4 border-t border-border pt-4 space-y-2"
        >
            {visibleNavItems.map((item) => (
              <Button
                key={item.href}
                variant="ghost"
                size="sm"
                onClick={() => {
                  setLocation(item.href);
                  setIsMenuOpen(false);
                }}
                className="w-full justify-start gap-2"
                aria-current={location === item.href ? "page" : undefined}
                data-testid={`mobile-nav-${item.label}`}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Button>
            ))}
        </nav>
      </div>
    </header>
  );
}
