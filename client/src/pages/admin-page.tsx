import { useQuery } from "@tanstack/react-query";
import { Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import QuizForm from "@/components/quiz-form";
import QuestionCard from "@/components/question-card";
import QRShareModal from "@/components/qr-share-modal";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import Header from "@/components/header";
import { QrCode } from "lucide-react";

export default function AdminPage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [showForm, setShowForm] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  const { data: questions = [], isLoading } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  if (!user?.isAdmin) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold">השאלות שלך</h2>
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