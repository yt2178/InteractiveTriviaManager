import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function QuizPage() {
  const { logoutMutation } = useAuth();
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
          <h1 className="text-2xl font-bold">חידון טריוויה</h1>
          <Button variant="outline" onClick={() => logoutMutation.mutate()}>
            התנתק
          </Button>
        </div>
      </header>

      <main className="container py-8">
        {isLoading ? (
          <div>טוען שאלות...</div>
        ) : questions.length === 0 ? (
          <div className="text-center text-muted-foreground">
            <p>אין שאלות זמינות כרגע. אנא המתן שהמנהל יוסיף שאלות חדשות.</p>
          </div>
        ) : (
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
        )}
      </main>
    </div>
  );
}