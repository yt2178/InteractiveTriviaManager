import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuizForm from "@/components/quiz-form";
import QuestionCard from "@/components/question-card";
import QRShareModal from "@/components/qr-share-modal";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Redirect } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Header from "@/components/header";
import { QrCode } from "lucide-react";

export default function AdminPage() {
  const { user, logoutMutation } = useAuth();
  const [showForm, setShowForm] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  const {
    data: questions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  if (!user?.isAdmin) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="container py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-semibold">ניהול שאלות</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {user.isSuperAdmin ? "אתה מנהל ראשי. יש לך גישה לכל השאלות והמשתמשים." : "אתה מנהל רגיל. יש לך גישה רק לשאלות שיצרת."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowQRModal(true)} variant="outline" data-testid="button-share-qr">
              <QrCode className="h-4 w-4 ml-1" />
              שיתוף QR
            </Button>
            <Button onClick={() => setShowForm(!showForm)} data-testid="button-add-question">
              {showForm ? "ביטול" : "הוסף שאלה"}
            </Button>
          </div>
        </div>

        <QRShareModal open={showQRModal} onOpenChange={setShowQRModal} />

        {showForm && (
          <div className="mb-8">
            <QuizForm onSuccess={() => setShowForm(false)} />
          </div>
        )}

        {isLoading ? (
          <div
            role="status"
            aria-live="polite"
            aria-label="טוען שאלות"
            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            <span className="sr-only">טוען שאלות...</span>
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
        ) : isError ? (
          <div role="alert" className="rounded-md border border-destructive/40 p-6 text-center">
            <h2 className="mb-2 text-lg font-semibold">לא הצלחנו לטעון את השאלות</h2>
            <p className="mb-4 text-muted-foreground">בדוק את החיבור ונסה שוב.</p>
            <Button onClick={() => void refetch()}>נסה שוב</Button>
          </div>
        ) : questions.length === 0 ? (
          <div className="text-center text-muted-foreground" role="status">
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