import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertQuestionSchema, InsertQuestion, Question } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export default function QuizForm({ 
  onSuccess, 
  initialData,
  isEditing 
}: { 
  onSuccess: () => void;
  initialData?: Question;
  isEditing?: boolean;
}) {
  const { toast } = useToast();

  const form = useForm<InsertQuestion>({
    resolver: zodResolver(insertQuestionSchema),
    defaultValues: {
      question: "",
      imageUrl: "",
      options: ["", "", "", ""],
      correctAnswer: 1,
    },
  });

  useEffect(() => {
    form.reset(initialData
      ? {
          question: initialData.question,
          imageUrl: initialData.imageUrl ?? "",
          options: [...initialData.options],
          correctAnswer: initialData.correctAnswer,
        }
      : {
          question: "",
          imageUrl: "",
          options: ["", "", "", ""],
          correctAnswer: 1,
        });
  }, [form, initialData]);

  const mutation = useMutation({
    mutationFn: async (data: InsertQuestion) => {
      const res = await apiRequest(
        isEditing ? "PUT" : "POST",
        isEditing ? `/api/questions/${initialData?.id}` : "/api/questions",
        data
      );
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
      toast({ title: isEditing ? "השאלה עודכנה בהצלחה" : "השאלה נוספה בהצלחה" });
      onSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: isEditing ? "שגיאה בעדכון השאלה" : "שגיאה בהוספת השאלה",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{isEditing ? "עריכת שאלה" : "הוספת שאלה חדשה"}</CardTitle>
        <CardDescription>
          {isEditing ? "עדכן את פרטי השאלה והתשובות." : "מלא את הפרטים הבאים ליצירת שאלה חדשה בחידון."}
          שים לב לבחור תשובה נכונה אחת מבין התשובות האפשריות (1-4).
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-6">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4" aria-label={isEditing ? "עדכן שאלה קיימת" : "הוסף שאלה חדשה"}>
            <FormField
              control={form.control}
              name="question"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>שאלה</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="הכנס את השאלה כאן" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>קישור לתמונה (לא חובה)</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value || ""} placeholder="https://example.com/image.jpg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {[0, 1, 2, 3].map((index) => (
              <FormField
                key={index}
                control={form.control}
                name={`options.${index}`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>תשובה {index + 1}</FormLabel>
                    <FormControl>
                      <Input {...field} value={String(field.value || "")} placeholder={`תשובה אפשרית ${index + 1}`} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}

            <FormField
              control={form.control}
              name="correctAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>תשובה נכונה (1-4)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={4}
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button 
              type="submit" 
              className="w-full"
              isLoading={mutation.isPending}
              disabled={mutation.isPending}
              data-testid={isEditing ? "button-update-question" : "button-create-question"}
              aria-busy={mutation.isPending}
            >
              {isEditing ? (mutation.isPending ? "מעדכן..." : "עדכן שאלה") : (mutation.isPending ? "מוסיף..." : "הוסף שאלה")}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}