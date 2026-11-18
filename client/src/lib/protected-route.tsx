import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import type { ComponentType } from "react";
import { Redirect, Route } from "wouter";

export function ProtectedRoute({
  path,
  component: Component,
}: {
  path: string;
  component: ComponentType;
}) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Route path={path}>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex items-center justify-center min-h-screen"
        >
          <div role="status" aria-live="polite" className="flex items-center">
            <Loader2 className="h-8 w-8 animate-spin text-border" aria-hidden="true" />
            <span className="sr-only">טוען את פרטי המשתמש...</span>
          </div>
        </main>
      </Route>
    );
  }

  if (!user) {
    return (
      <Route path={path}>
        <Redirect to="/auth" />
      </Route>
    );
  }

  return (
    <Route path={path}>
      <Component />
    </Route>
  );
}
