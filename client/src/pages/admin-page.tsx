import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuizForm from "@/components/quiz-form";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { useLocation } from "wouter";
import { Users, Settings, ArrowLeft, PieChart } from "lucide-react";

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
    <div className="min-h-screen bg-background bg-[url('/public/background.jpg')] bg-cover bg-center">
      <header className="border-b p-4 bg-background/80 backdrop-blur-sm">
        <div className="container">
          <h1 className="text-2xl font-bold text-center mb-4">ניהול חידון טריוויה</h1>
          <div className="flex flex-wrap justify-center gap-2 text-sm">
            {user.isSuperAdmin && (
              <Button variant="outline" onClick={() => setLocation("/users")} className="tooltip" data-tooltip="ניהול משתמשים ומנהלים במערכת">
                <Users className="h-4 w-4 ml-2" />
                ניהול משתמשים
              </Button>
            )}
            <Button variant="outline" onClick={() => setLocation("/stats")} className="tooltip" data-tooltip="צפייה בסטטיסטיקות המשחק">
              <PieChart className="h-4 w-4 ml-2" />
              סטטיסטיקות
            </Button>
            <Button variant="outline" onClick={() => setLocation("/settings")} className="tooltip" data-tooltip="שינוי הגדרות החשבון שלך">
              <Settings className="h-4 w-4 ml-2" />
              הגדרות
            </Button>
            <Button variant="outline" onClick={() => setLocation("/")} className="tooltip" data-tooltip="חזרה למסך המשחק">
              <ArrowLeft className="h-4 w-4 ml-2" />
              חזור
            </Button>
          </div>
          <Button variant="outline" onClick={() => logoutMutation.mutate()}>
            התנתק
          </Button>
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
          <Button onClick={() => setShowForm(!showForm)}>
            {showForm ? "ביטול" : "הוסף שאלה"}
          </Button>
        </div>

        {showForm && (
          <div className="mb-8">
            <QuizForm onSuccess={() => setShowForm(false)} />
          </div>
        )}

        {isLoading ? (
          <div>טוען שאלות...</div>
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