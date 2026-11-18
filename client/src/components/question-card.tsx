
import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash } from "lucide-react";
import { type Question } from "@shared/schema";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import QuizForm from "./quiz-form";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface QuestionCardProps {
  question: Omit<Question, "correctAnswer"> & { correctAnswer?: number };
  revealedCorrectAnswer?: number;
  isAdmin?: boolean;
  selectedAnswer?: number;
  onSelectAnswer?: (index: number) => void;
  isAnswerSubmitting?: boolean;
}

export default function QuestionCard({ 
  question,
  revealedCorrectAnswer,
  isAdmin,
  selectedAnswer,
  onSelectAnswer,
  isAnswerSubmitting = false,
}: QuestionCardProps) {
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { toast } = useToast();
  const questionTitleId = `question-title-${question.id}`;
  const feedbackId = `question-feedback-${question.id}`;
  const revealedAnswerIndex = typeof question.correctAnswer === "number"
    ? question.correctAnswer - 1
    : revealedCorrectAnswer !== undefined
      ? revealedCorrectAnswer - 1
      : -1;
  const hasAnswerFeedback = selectedAnswer !== undefined && revealedCorrectAnswer !== undefined;

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/questions/${question.id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
      toast({ title: "השאלה נמחקה בהצלחה" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה במחיקת השאלה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="h-full overflow-hidden hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10">
          <div className="flex justify-between items-start">
            <CardTitle id={questionTitleId} className="text-xl leading-tight">{question.question}</CardTitle>
            {isAdmin && (
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowEditDialog(true)}
                  aria-label={`עריכת שאלה: ${question.question}`}
                  data-testid={`button-edit-question-${question.id}`}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`מחיקת שאלה: ${question.question}`}
                      data-testid={`button-delete-question-${question.id}`}
                    >
                      <Trash className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>למחוק את השאלה?</AlertDialogTitle>
                      <AlertDialogDescription>
                        השאלה תימחק לצמיתות. אי אפשר לבטל את הפעולה.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>ביטול</AlertDialogCancel>
                      <AlertDialogAction
                        disabled={deleteMutation.isPending}
                        onClick={(event) => {
                          event.preventDefault();
                          deleteMutation.mutate(undefined, {
                            onSuccess: () => setShowDeleteDialog(false),
                          });
                        }}
                      >
                        {deleteMutation.isPending ? "מוחק..." : "מחיקה"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          {question.imageUrl && (
            <div className="relative h-48 overflow-hidden rounded-lg">
              <img 
                src={question.imageUrl}
                alt={`תמונה לשאלה: ${question.question}`}
                className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-300"
              />
            </div>
          )}
          <div
            role="group"
            aria-labelledby={questionTitleId}
            aria-describedby={hasAnswerFeedback ? feedbackId : undefined}
            className="space-y-4"
          >
            {question.options
              .map((option, index) => ({ option, index }))
              .filter(({ option }) => option.trim() !== "")
              .map(({ option, index }) => (
              <Button
                key={index}
                variant={isAdmin ? "outline" : getButtonVariant(
                  index,
                  selectedAnswer,
                  revealedAnswerIndex,
                  isAdmin,
                )}
                disabled={isAnswerSubmitting}
                type="button"
                className={cn(
                  "justify-start h-auto py-3 px-4 text-right whitespace-normal text-base hover:translate-x-1 transition-transform w-full",
                  selectedAnswer === undefined && "hover-lift"
                )}
                onClick={() => onSelectAnswer?.(index)}
                aria-label={[
                  `תשובה ${index + 1}: ${option}`,
                  revealedAnswerIndex === index ? "התשובה הנכונה" : null,
                  selectedAnswer === index ? "התשובה שנבחרה" : null,
                ].filter(Boolean).join(". ")}
                aria-pressed={selectedAnswer === index}
                data-testid={`button-option-${question.id}-${index}`}
              >
                {option}
              </Button>
              ))}
            {hasAnswerFeedback && (
              <p id={feedbackId} role="status" aria-live="polite" className="font-medium">
                {selectedAnswer === revealedAnswerIndex
                  ? "תשובה נכונה."
                  : `תשובה שגויה. התשובה הנכונה היא: ${question.options[revealedAnswerIndex] ?? "לא זמינה"}.`}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogTitle className="sr-only">עריכת שאלה</DialogTitle>
          <DialogDescription className="sr-only">
            עדכון נוסח השאלה והתשובות האפשריות.
          </DialogDescription>
          <QuizForm 
            initialData={typeof question.correctAnswer === "number" ? question as Question : undefined}
            onSuccess={() => setShowEditDialog(false)}
            isEditing={true}
          />
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function getButtonVariant(index: number, selectedAnswer: number | undefined, correctAnswer: number, isAdmin: boolean | undefined) {
  if (selectedAnswer === undefined) return "outline";
  if (index === correctAnswer) return "success";
  if (index === selectedAnswer) return "destructive";
  return "outline";
}
