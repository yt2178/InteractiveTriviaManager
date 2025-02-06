import { Question } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface QuestionCardProps {
  question: Question;
  isAdmin?: boolean;
  selectedAnswer?: number;
  onSelectAnswer?: (index: number) => void;
}

export default function QuestionCard({ 
  question,
  isAdmin,
  selectedAnswer,
  onSelectAnswer
}: QuestionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="h-full overflow-hidden hover:shadow-lg transition-shadow duration-300">
        <CardHeader className="bg-gradient-to-r from-primary/5 to-primary/10">
          <CardTitle className="text-xl leading-tight">{question.question}</CardTitle>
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

          <div className="grid gap-3">
            {question.options.map((option, index) => (
              <Button
                key={index}
                variant={getButtonVariant(index, selectedAnswer, question.correctAnswer, isAdmin)}
                className={cn(
                  "justify-start h-auto py-3 px-4 text-right whitespace-normal text-base hover:translate-x-1 transition-transform mb-6", //Added mb-6 for spacing
                  selectedAnswer === undefined && "hover-lift"
                )}
                onClick={() => onSelectAnswer?.(index)}
                disabled={isAdmin || selectedAnswer !== undefined}
              >
                <span className="ml-2 text-sm opacity-75">
                  {String.fromCharCode(1488 + index)}.
                </span>
                {option}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function getButtonVariant(
  index: number,
  selectedAnswer: number | undefined,
  correctAnswer: number,
  isAdmin?: boolean
): "default" | "secondary" | "destructive" | "success" {
  if (isAdmin && index === correctAnswer) {
    return "success";
  }

  if (selectedAnswer === undefined) {
    return "default";
  }

  if (index === selectedAnswer) {
    return index === correctAnswer ? "success" : "destructive";
  }

  if (index === correctAnswer) {
    return "success";
  }

  return "secondary";
}