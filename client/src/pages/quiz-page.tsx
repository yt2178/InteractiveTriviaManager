import { useQuery, useMutation } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Settings } from "lucide-react";
import { useLocation } from "wouter";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";


export default function QuizPage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  const requestRetryMutation = useMutation({
    mutationFn: (questionId: number) =>
      apiRequest("POST", "/api/retry-requests", { questionId }),
    onSuccess: () => {
      toast({ title: "הבקשה נשלחה למנהל" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה בשליחת הבקשה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const { data: answeredQuestions = [] } = useQuery<number[]>({
    queryKey: ["/api/user/answered-questions"],
  });

  const handleAnswer = (questionId: number, answerIndex: number) => {
    if (answeredQuestions.includes(questionId)) {
      toast({
        title: "כבר ענית על שאלה זו",
        description: "האם תרצה לבקש אישור לענות שוב?",
      });
      requestRetryMutation.mutate(questionId);
      return;
    }
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));

    if (currentQuestionIndex < questions.length - 1) {
      setTimeout(() => setCurrentQuestionIndex(prev => prev + 1), 500);
    } else {
      setTimeout(() => setShowResults(true), 500);
    }
  };

  const calculateScore = () => {
    const correctAnswers = questions.filter(q =>
      userAnswers[q.id] === q.correctAnswer - 1
    ).length;
    return Math.round((correctAnswers / questions.length) * 100);
  };

  if (showResults) {
    const score = calculateScore();
    return (
      <div className="min-h-screen bg-background p-4">
        <Card className="max-w-lg mx-auto">
          <CardHeader>
            <CardTitle>תוצאות החידון</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-4xl font-bold text-center">{score}%</div>
            <p className="text-center">
              ענית נכון על {questions.filter(q => userAnswers[q.id] === q.correctAnswer - 1).length} מתוך {questions.length} שאלות
            </p>
            <Button
              className="w-full"
              onClick={() => {
                setShowResults(false);
                setCurrentQuestionIndex(0);
                setUserAnswers({});
              }}
            >
              חזור לדף הראשי
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">חידון טריוויה</h1>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setLocation("/settings")} data-testid="button-settings">
                <Settings className="h-4 w-4 ml-2" />
                הגדרות חשבון
              </Button>
              <Button variant="outline" onClick={() => setLocation("/app-settings")} data-testid="button-app-settings">
                הגדרות אפליקציה
              </Button>
              <Button variant="outline" onClick={() => setLocation("/about")} data-testid="button-about">
                אודות
              </Button>
            </div>
          </div>
          <Button variant="outline" onClick={() => logoutMutation.mutate()} data-testid="button-logout">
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
          <div className="max-w-2xl mx-auto">
            <div className="mb-4 text-center">
              שאלה {currentQuestionIndex + 1} מתוך {questions.length}
            </div>
            <QuestionCard
              question={questions[currentQuestionIndex]}
              selectedAnswer={userAnswers[questions[currentQuestionIndex].id]}
              onSelectAnswer={(answer) => handleAnswer(questions[currentQuestionIndex].id, answer)}
            />
          </div>
        )}
      </main>
    </div>
  );
}