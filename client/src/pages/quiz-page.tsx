import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import type { PublicQuestion, RetryRequest } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuestionCard from "@/components/question-card";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Progress } from "@/components/ui/progress";
import { Confetti } from "@/components/confetti";
import Header from "@/components/header";

type AnswerResult = {
  selectedAnswer: number;
  correctAnswer: number;
  isCorrect: boolean;
};

export default function QuizPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerResult>>({});
  const [showResults, setShowResults] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: questions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<PublicQuestion[]>({ queryKey: ["/api/questions"] });

  const { data: answeredQuestions = [] } = useQuery<number[]>({
    queryKey: ["/api/user/answered-questions"],
  });

  const { data: retryRequests = [] } = useQuery<RetryRequest[]>({
    queryKey: ["/api/user/retry-requests"],
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });

  const requestRetryMutation = useMutation({
    mutationFn: (questionId: number) =>
      apiRequest("POST", "/api/retry-requests", { questionId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/retry-requests"] });
      toast({ title: "הבקשה נשלחה למנהל" });
    },
    onError: (error: Error) => {
      toast({ title: "שגיאה בשליחת הבקשה", description: error.message, variant: "destructive" });
    },
  });

  const currentQuestion = questions[currentQuestionIndex];
  const correctCount = Object.values(answers).filter((answer) => answer.isCorrect).length;
  const score = questions.length ? Math.round((correctCount / questions.length) * 100) : 0;
  const isPerfect = score === 100 && questions.length > 0;

  const handleAnswer = async (questionId: number, answerIndex: number) => {
    if (isSubmitting || answers[questionId]) return;

    const alreadyAnswered = answeredQuestions.includes(questionId);
    const approvedRetry = retryRequests.some(
      (request) => request.questionId === questionId && request.status === "approved",
    );
    const pendingRetry = retryRequests.some(
      (request) => request.questionId === questionId && request.status === "pending",
    );

    if (alreadyAnswered && !approvedRetry) {
      if (pendingRetry) {
        toast({ title: "הבקשה שלך עדיין ממתינה לאישור" });
      } else {
        requestRetryMutation.mutate(questionId);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/answers", {
        questionId,
        selectedAnswer: answerIndex,
      });
      const result = await response.json() as AnswerResult;
      setAnswers((previous) => ({
        ...previous,
        [questionId]: {
          selectedAnswer: answerIndex,
          correctAnswer: result.correctAnswer,
          isCorrect: result.isCorrect,
        },
      }));
      queryClient.invalidateQueries({ queryKey: ["/api/user/answered-questions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/retry-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users", user?.id, "stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats/all"] });

      toast({
        title: result.isCorrect ? "תשובה נכונה!" : "תשובה שגויה",
        description: result.isCorrect ? "כל הכבוד!" : `התשובה הנכונה היא: ${questions[currentQuestionIndex].options[result.correctAnswer - 1]}`,
        variant: result.isCorrect ? "default" : "destructive",
      });

      if (currentQuestionIndex < questions.length - 1) {
        window.setTimeout(() => setCurrentQuestionIndex((index) => index + 1), 900);
      } else {
        window.setTimeout(() => setShowResults(true), 900);
      }
    } catch (error) {
      toast({
        title: "לא ניתן לשמור את התשובה",
        description: error instanceof Error ? error.message : "נסה שוב בעוד רגע",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showResults) {
    return (
      <main id="main-content" tabIndex={-1} className="min-h-screen bg-background p-4">
        {isPerfect && <Confetti />}
        <Card className="mx-auto max-w-lg animate-in">
          <CardHeader className="text-center">
            <h1 className="text-2xl font-semibold leading-none tracking-tight">
              {isPerfect ? "תוצאות מעולות!" : "תוצאות החידון"}
            </h1>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="text-center text-4xl font-bold" aria-live="polite">{score}%</div>
            <Progress value={score} className="h-3" aria-label={`ניקוד: ${score}%`} />
            <p className="text-center text-lg">
              ענית נכון על <span className="font-bold text-green-600">{correctCount}</span> מתוך{" "}
              <span className="font-bold">{questions.length}</span> שאלות
            </p>
            <Button
              className="w-full"
              onClick={() => {
                setShowResults(false);
                setCurrentQuestionIndex(0);
                setAnswers({});
              }}
              data-testid="button-restart-quiz"
            >
              חזרה לחידון
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="container py-8">
        <h1 className="sr-only">חידון טריוויה</h1>
        {isLoading ? (
          <div className="py-16 text-center" role="status" aria-live="polite">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="mt-4">טוען שאלות...</p>
          </div>
        ) : isError ? (
          <div className="mx-auto max-w-md py-12 text-center" role="alert">
            <h2 className="mb-2 text-xl font-semibold">לא הצלחנו לטעון את החידון</h2>
            <p className="mb-4 text-muted-foreground">בדוק את החיבור ונסה שוב.</p>
            <Button onClick={() => refetch()}>נסה שוב</Button>
          </div>
        ) : questions.length === 0 ? (
          <div className="mx-auto max-w-md py-12 text-center text-muted-foreground">
            <h2 className="mb-2 text-xl font-semibold">אין שאלות זמינות</h2>
            <p>אנא המתן שהמנהל יוסיף שאלות חדשות לחידון.</p>
          </div>
        ) : currentQuestion ? (
          <div className="mx-auto max-w-2xl">
            <div className="mb-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-semibold">
                  שאלה {currentQuestionIndex + 1} מתוך {questions.length}
                </span>
                <span className="text-sm text-muted-foreground" aria-live="polite">
                  {Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% הושלם
                </span>
              </div>
              <Progress
                value={((currentQuestionIndex + 1) / questions.length) * 100}
                className="h-2"
                aria-label={`התקדמות: שאלה ${currentQuestionIndex + 1} מתוך ${questions.length}`}
              />
            </div>
            <QuestionCard
              question={currentQuestion}
              selectedAnswer={answers[currentQuestion.id]?.selectedAnswer}
              revealedCorrectAnswer={answers[currentQuestion.id]?.correctAnswer}
              isAnswerSubmitting={isSubmitting || requestRetryMutation.isPending}
              onSelectAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
            />
          </div>
        ) : null}
      </main>
    </div>
  );
}
