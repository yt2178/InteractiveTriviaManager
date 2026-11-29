import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Loader } from "lucide-react";

interface SharedQuiz {
  id: number;
  code: string;
  adminId: number;
  title: string;
  description?: string;
  createdAt: string;
}

export default function SharedQuizPage() {
  const { code } = useParams<{ code: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const { data: quiz, isLoading, error } = useQuery<SharedQuiz>({
    queryKey: [`/api/shared-quiz/${code}`],
  });

  const handleStartQuiz = () => {
    if (user) {
      setLocation("/");
    } else {
      setLocation("/auth");
    }
  };

  if (isLoading) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center bg-background">
        <h1 className="sr-only">חידון משותף</h1>
        <div className="text-center space-y-4" role="status" aria-live="polite">
          <Loader className="h-12 w-12 animate-spin mx-auto text-primary" aria-hidden="true" />
          <p className="text-muted-foreground">טוען...</p>
        </div>
      </main>
    );
  }

  if (error || !quiz) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-screen flex items-center justify-center bg-background">
        <Card className="max-w-md" role="alert">
          <CardHeader>
            <h1 className="text-2xl font-semibold leading-none tracking-tight text-red-600">קוד QR לא תקין</h1>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground">
              לא ניתן למצוא את החידון. ייתכן שהקוד פג או לא נכון.
            </p>
            <Button onClick={() => setLocation("/")} className="w-full">
              חזור לעמוד הבית
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 p-4 flex items-center justify-center">
      <Card className="max-w-md w-full">
        <CardHeader>
          <h1 className="text-center text-2xl font-semibold leading-none tracking-tight">חידון משותף</h1>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold">{quiz.title || "חידון"}</h2>
            {quiz.description && (
              <p className="text-muted-foreground">{quiz.description}</p>
            )}
          </div>

          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg text-center">
            <p className="text-sm text-muted-foreground">קוד QR: {quiz.code}</p>
          </div>

          <div className="space-y-3">
            {user ? (
              <>
                <p className="text-center text-sm">
                  ברוכים הבאים, <strong>{user.username}</strong>! 👋
                </p>
                <Button onClick={handleStartQuiz} size="lg" className="w-full">
                  התחל את החידון
                </Button>
              </>
            ) : (
              <>
                <p className="text-center text-sm text-muted-foreground">
                  עליך להיות מחובר כדי לענות על השאלות
                </p>
                <Button onClick={() => setLocation("/auth")} size="lg" className="w-full">
                  התחברות
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setLocation("/auth")}
                  size="lg"
                  className="w-full"
                >
                  הרשמה
                </Button>
              </>
            )}
          </div>

          <p className="text-xs text-muted-foreground text-center">
            הקישור הזה משותף ופתוח לכולם
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
