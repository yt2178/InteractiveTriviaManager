import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
const NotFound = lazy(() => import("@/pages/not-found"));
const AuthPage = lazy(() => import("@/pages/auth-page"));
const AdminPage = lazy(() => import("@/pages/admin-page"));
const QuizPage = lazy(() => import("@/pages/quiz-page"));
const UsersPage = lazy(() => import("@/pages/users-page"));
const SettingsPage = lazy(() => import("@/pages/settings-page"));
const StatsPage = lazy(() => import("@/pages/stats-page"));
const AppSettingsPage = lazy(() => import("@/pages/app-settings-page"));
const AboutPage = lazy(() => import("@/pages/about-page"));
const SharedQuizPage = lazy(() => import("@/pages/shared-quiz-page"));
const RetryRequestsPage = lazy(() => import("@/pages/retry-requests-page"));
import { AuthProvider } from "./hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import { ThemeProvider } from "./hooks/use-theme";

function Router() {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center">
          <p role="status" aria-live="polite">טוען...</p>
        </main>
      }
    >
      <Switch>
        <Route path="/setup" component={AuthPage} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/shared/:code" component={SharedQuizPage} />
        <ProtectedRoute path="/admin" component={AdminPage} />
        <ProtectedRoute path="/users" component={UsersPage} />
        <ProtectedRoute path="/settings" component={SettingsPage} />
        <ProtectedRoute path="/app-settings" component={AppSettingsPage} />
        <ProtectedRoute path="/stats" component={StatsPage} />
        <ProtectedRoute path="/retry-requests" component={RetryRequestsPage} />
        <ProtectedRoute path="/" component={QuizPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <WouterRouter hook={useHashLocation}>
          <AuthProvider>
            <a
              href="#main-content"
              onClick={(event) => {
                event.preventDefault();
                document.getElementById("main-content")?.focus();
              }}
              className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground focus:shadow-lg"
            >
              דלג לתוכן הראשי
            </a>
            <Router />
            <Toaster />
          </AuthProvider>
        </WouterRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;