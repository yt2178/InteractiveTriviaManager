
import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit, Trash } from "lucide-react";
import { type Question } from "@shared/schema";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import QuizForm from "./quiz-form";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();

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
            <CardTitle className="text-xl leading-tight">{question.question}</CardTitle>
            {isAdmin && (
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" onClick={() => setShowEditDialog(true)} data-testid={`button-edit-question-${question.id}`}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => {
                    if (confirm("האם אתה בטוח שברצונך למחוק שאלה זו?")) {
                      deleteMutation.mutate();
                    }
                  }}
                  data-testid={`button-delete-question-${question.id}`}
                >
                  <Trash className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-6">
          {question.imageUrl && (
            <div className="relative h-48 overflow-hidden rounded-lg">
              <img 
                src={question.imageUrl}
                alt="תמונה לשאלה"
                className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-300"
              />
            </div>
          )}
          {question.options
            .filter(option => option.trim() !== "")
            .map((option, index) => (
              <Button
                key={index}
                variant={isAdmin ? "outline" : getButtonVariant(
                  index,
                  selectedAnswer,
                  question.correctAnswer ? question.correctAnswer - 1 : (revealedCorrectAnswer ?? -1),
                  isAdmin,
                )}
                disabled={isAnswerSubmitting}
                className={cn(
                  "justify-start h-auto py-3 px-4 text-right whitespace-normal text-base hover:translate-x-1 transition-transform w-full",
                  selectedAnswer === undefined && "hover-lift"
                )}
                onClick={() => onSelectAnswer?.(index)}
                aria-label={`תשובה ${index + 1}: ${option}`}
                aria-pressed={selectedAnswer === index}
                data-testid={`button-option-${question.id}-${index}`}
              >
                {option}
              </Button>
            ))}
        </CardContent>
      </Card>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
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
