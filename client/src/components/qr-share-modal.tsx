import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import * as QRCode from "qrcode.react";
import { useState } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Copy, Download } from "lucide-react";
import type { SharedQuiz } from "@shared/schema";

interface QRShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function QRShareModal({ open, onOpenChange }: QRShareModalProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const { data: sharedQuizzes = [] } = useQuery<SharedQuiz[]>({
    queryKey: ["/api/shared-quizzes"],
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/shared-quizzes", { title, description });
      if (!res.ok) throw new Error("Failed to create quiz");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shared-quizzes"] });
      setTitle("");
      setDescription("");
      toast({ title: "✓ שותף בהצלחה!", description: "קוד QR נוצר" });
    },
    onError: () => {
      toast({
        title: "לא ניתן ליצור שיתוף",
        description: "בדוק את החיבור ונסה שוב.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (quizId: number) => {
      const res = await apiRequest("DELETE", `/api/shared-quizzes/${quizId}`);
      if (!res.ok) throw new Error("Failed to delete quiz");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shared-quizzes"] });
      toast({ title: "✓ הוסר", description: "השיתוף הוסר" });
    },
    onError: () => {
      toast({
        title: "לא ניתן להסיר את השיתוף",
        description: "בדוק את החיבור ונסה שוב.",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = (code: string) => {
    const url = `${window.location.origin}/#/shared/${code}`;
    navigator.clipboard.writeText(url);
    toast({ title: "✓ הועתק!", description: "הקישור הועתק" });
  };

  const downloadQR = (code: string) => {
    const qrElement = document.getElementById(`qr-${code}`);
    if (qrElement) {
      const canvas = qrElement.querySelector("canvas");
      if (canvas) {
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `quiz-${code}.png`;
        link.click();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>🎯 שיתוף חידון דרך QR Code</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Create new */}
          <div className="space-y-4 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
            <h3 className="font-semibold">יצירת שיתוף חדש</h3>
            <div>
              <Label htmlFor="shared-quiz-title">כותרת (אופציונלי)</Label>
              <Input
                id="shared-quiz-title"
                placeholder="לדוגמה: חידון ביולוגיה"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="shared-quiz-description">תיאור (אופציונלי)</Label>
              <Input
                id="shared-quiz-description"
                placeholder="לדוגמה: חידון ביולוגיה לכיתה י"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending}
              className="w-full"
            >
              {createMutation.isPending ? "יוצר..." : "יצור QR Code"}
            </Button>
          </div>

          {/* Active QR codes */}
          {sharedQuizzes.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-semibold">QR Codes פעילים</h3>
              {sharedQuizzes.map((quiz) => (
                <div key={quiz.id} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="font-semibold">{quiz.title || "שיתוף ללא כותרת"}</p>
                      {quiz.description && (
                        <p className="text-sm text-muted-foreground">{quiz.description}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        קוד: {quiz.code}
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteMutation.mutate(quiz.id)}
                      disabled={deleteMutation.isPending}
                      aria-label={`מחיקת שיתוף: ${quiz.title || "ללא כותרת"}`}
                    >
                      מחק
                    </Button>
                  </div>

                  <div
                    id={`qr-${quiz.code}`}
                    className="flex justify-center p-4 bg-white rounded"
                    role="img"
                    aria-label={`קוד QR לחידון ${quiz.title || "ללא כותרת"}`}
                  >
                    <QRCode.QRCodeSVG
                      value={`${window.location.origin}/#/shared/${quiz.code}`}
                      size={200}
                      level="H"
                      includeMargin
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(quiz.code)}
                      className="flex-1"
                    >
                      <Copy className="h-4 w-4 ml-1" />
                      העתק קישור
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => downloadQR(quiz.code)}
                      className="flex-1"
                    >
                      <Download className="h-4 w-4 ml-1" />
                      הורד תמונה
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {sharedQuizzes.length === 0 && !createMutation.isPending && (
            <p className="text-center text-muted-foreground text-sm">
              אין עדיין QR codes. אנא יצור אחד למעלה.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
