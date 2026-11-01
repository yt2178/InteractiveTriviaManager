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
import { AuthProvider } from "./hooks/use-auth";
import { ProtectedRoute } from "./lib/protected-route";
import { ThemeProvider } from "./hooks/use-theme";

function Router() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center" role="status">טוען...</div>}>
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
            <Router />
            <Toaster />
          </AuthProvider>
        </WouterRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;