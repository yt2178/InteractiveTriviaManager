import { useQuery, useMutation } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Settings, CheckCircle, XCircle } from "lucide-react";
import { useLocation } from "wouter";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Progress } from "@/components/ui/progress";
import { Confetti } from "@/components/confetti";
import ThemeToggle from "@/components/theme-toggle";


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

    const isCorrect = answerIndex === questions[currentQuestionIndex].correctAnswer - 1;
    
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));

    if (isCorrect) {
      toast({
        title: "✓ תשובה נכונה!",
        variant: "default",
        description: "כל הכבוד!",
      });
    } else {
      toast({
        title: "✗ תשובה שגויה",
        variant: "destructive",
        description: `התשובה הנכונה היא: ${questions[currentQuestionIndex].options[questions[currentQuestionIndex].correctAnswer - 1]}`,
      });
    }

    if (currentQuestionIndex < questions.length - 1) {
      setTimeout(() => setCurrentQuestionIndex(prev => prev + 1), 1000);
    } else {
      setTimeout(() => setShowResults(true), 1000);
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
    const correctCount = questions.filter(q => userAnswers[q.id] === q.correctAnswer - 1).length;
    const isPerfect = score === 100;

    return (
      <div className="min-h-screen bg-background p-4">
        {isPerfect && <Confetti />}
        <Card className="max-w-lg mx-auto animate-in">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              {isPerfect ? (
                <>
                  <CheckCircle className="h-6 w-6 text-green-500 animate-success" />
                  תוצאות מעולות!
                </>
              ) : (
                <>
                  <XCircle className="h-6 w-6 text-orange-500" />
                  תוצאות החידון
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={`text-4xl font-bold text-center animate-success ${isPerfect ? 'text-green-600' : ''}`}>
              {score}%
            </div>
            <Progress value={score} className="h-3" aria-label={`ניקוד: ${score}%`} />
            <p className="text-center text-lg">
              ענית נכון על <span className="font-bold text-green-600">{correctCount}</span> מתוך <span className="font-bold">{questions.length}</span> שאלות
            </p>
            <Button
              className="w-full"
              onClick={() => {
                setShowResults(false);
                setCurrentQuestionIndex(0);
                setUserAnswers({});
              }}
              data-testid="button-restart-quiz"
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
              <ThemeToggle />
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
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold">שאלה {currentQuestionIndex + 1} מתוך {questions.length}</span>
                <span className="text-sm text-muted-foreground" aria-live="polite">
                  {Math.round((currentQuestionIndex / questions.length) * 100)}% הושלם
                </span>
              </div>
              <Progress 
                value={(currentQuestionIndex / questions.length) * 100} 
                className="h-2 animate-progress"
                aria-label={`התקדמות: שאלה ${currentQuestionIndex + 1} מתוך ${questions.length}`}
              />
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