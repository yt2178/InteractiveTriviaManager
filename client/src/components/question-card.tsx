import { Question } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">{question.question}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {question.imageUrl && (
          <img 
            src={question.imageUrl}
            alt="Question illustration"
            className="w-full h-48 object-cover rounded-md"
          />
        )}
        
        <div className="grid gap-2">
          {question.options.map((option, index) => (
            <Button
              key={index}
              variant={getButtonVariant(index, selectedAnswer, question.correctAnswer, isAdmin)}
              className="justify-start h-auto whitespace-normal"
              onClick={() => onSelectAnswer?.(index)}
              disabled={isAdmin || selectedAnswer !== undefined}
            >
              {option}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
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
