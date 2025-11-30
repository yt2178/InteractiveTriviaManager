import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuizForm from "@/components/quiz-form";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { useLocation } from "wouter";
import { Users, Settings, ArrowLeft, PieChart } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import ThemeToggle from "@/components/theme-toggle";

export default function AdminPage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [showForm, setShowForm] = useState(false);

  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  if (!user?.isAdmin) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background bg-[url('/background.jpg')] bg-cover bg-center">
      <header className="border-b p-4 bg-background/80 backdrop-blur-sm">
        <div className="container">
          <h1 className="text-2xl font-bold text-center mb-4">ניהול חידון טריוויה</h1>
          <div className="flex flex-wrap justify-center gap-2 text-sm mb-4">
            <ThemeToggle />
            {user.isSuperAdmin && (
              <Button variant="outline" onClick={() => setLocation("/users")} data-testid="button-manage-users">
                <Users className="h-4 w-4 ml-2" />
                ניהול משתמשים
              </Button>
            )}
            <Button variant="outline" onClick={() => setLocation("/stats")} data-testid="button-stats">
              <PieChart className="h-4 w-4 ml-2" />
              סטטיסטיקות
            </Button>
            <Button variant="outline" onClick={() => setLocation("/settings")} data-testid="button-settings">
              <Settings className="h-4 w-4 ml-2" />
              הגדרות
            </Button>
            <Button variant="outline" onClick={() => setLocation("/")} data-testid="button-back">
              <ArrowLeft className="h-4 w-4 ml-2" />
              חזור
            </Button>
            <Button variant="outline" onClick={() => logoutMutation.mutate()} data-testid="button-logout">
              התנתק
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">השאלות שלך</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {user.isSuperAdmin ? "אתה מנהל ראשי. יש לך גישה לכל השאלות והמשתמשים." : "אתה מנהל רגיל. יש לך גישה רק לשאלות שיצרת."}
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} data-testid="button-add-question">
            {showForm ? "ביטול" : "הוסף שאלה"}
          </Button>
        </div>

        {showForm && (
          <div className="mb-8">
            <QuizForm onSuccess={() => setShowForm(false)} />
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="h-64">
                <CardHeader>
                  <Skeleton className="h-6 w-3/4" />
                </CardHeader>
                <CardContent className="space-y-3">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : questions.length === 0 ? (
          <div className="text-center text-muted-foreground">
            <p>עדיין אין שאלות. התחל להוסיף שאלות באמצעות הכפתור למעלה.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {questions.map((question) => (
              <QuestionCard key={question.id} question={question} isAdmin />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}