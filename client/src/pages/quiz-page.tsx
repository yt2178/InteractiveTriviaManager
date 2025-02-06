import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Settings } from "lucide-react";
import { useLocation } from "wouter";

export default function QuizPage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});

  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  const handleAnswer = (questionId: number, answerIndex: number) => {
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">חידון טריוויה</h1>
            {user?.isAdmin && (
              <Button variant="outline" onClick={() => setLocation("/admin")}>
                עבור לממשק ניהול
              </Button>
            )}
            <Button variant="outline" onClick={() => setLocation("/settings")}>
              <Settings className="h-4 w-4 ml-2" />
              הגדרות חשבון
            </Button>
          </div>
          <Button variant="outline" onClick={() => logoutMutation.mutate()}>
            התנתק
          </Button>
        </div>
      </header>

      <main className="container py-8">
        {isLoading ? (
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-4">טוען שאלות...</p>
          </div>
        ) : questions.length === 0 ? (
          <div className="text-center text-muted-foreground max-w-md mx-auto">
            <h2 className="text-xl font-semibold mb-2">אין שאלות זמינות</h2>
            <p>אנא המתן שהמנהל יוסיף שאלות חדשות לחידון.</p>
          </div>
        ) : (
          <>
            <div className="mb-8">
              <h2 className="text-xl font-semibold">שאלות החידון</h2>
              <p className="text-sm text-muted-foreground mt-1">
                ענה על השאלות הבאות. תוכל לראות את התשובות הנכונות לאחר שתענה.
              </p>
            </div>
            <div className="space-y-8">
              {questions.map((question) => (
                <QuestionCard
                  key={question.id}
                  question={question}
                  selectedAnswer={userAnswers[question.id]}
                  onSelectAnswer={(answer) => handleAnswer(question.id, answer)}
                />
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}