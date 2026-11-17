import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, Upload } from "lucide-react";
import {
  legacyExportSchema,
  type LegacyExportData,
  type SafeUser,
} from "@shared/schema";
import { buildLegacyExportData } from "@/lib/legacy-export";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type ImportResult = {
  mappedUsers: number;
  questions: number;
  answers: number;
  retryRequests: number;
  sharedQuizzes: number;
  skippedAnswers: number;
  skippedRetryRequests: number;
};

export function LegacyDataTransfer({ users }: { users: SafeUser[] }) {
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [legacyData, setLegacyData] = useState<LegacyExportData | null>(null);
  const [exportAnswerIndexBase, setExportAnswerIndexBase] =
    useState<LegacyExportData["answerIndexBase"]>("one-based");
  const [userMappings, setUserMappings] = useState<Record<number, string>>({});
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const importMutation = useMutation({
    mutationFn: async () => {
      if (!legacyData) throw new Error("יש לבחור קובץ ייבוא תקין");
      const response = await apiRequest("POST", "/api/admin/legacy-import", {
        ...legacyData,
        userMappings: legacyData.users.map((legacyUser) => ({
          legacyUserId: legacyUser.id,
          targetUserId: userMappings[legacyUser.id] && userMappings[legacyUser.id] !== "skip"
            ? Number(userMappings[legacyUser.id])
            : null,
        })),
      });
      return response.json() as Promise<ImportResult>;
    },
    onSuccess: (result) => {
      setImportResult(result);
      setLegacyData(null);
      setFileName("");
      if (fileInput.current) fileInput.current.value = "";
      toast({ title: "הייבוא הושלם" });
    },
    onError: (error: Error) => {
      toast({
        title: "הייבוא לא הושלם",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  function downloadLegacyExport() {
    try {
      const data = buildLegacyExportData(exportAnswerIndexBase);
      if (
        data.questions.length === 0
        && data.answers.length === 0
        && data.retryRequests.length === 0
        && data.sharedQuizzes.length === 0
      ) {
        throw new Error("לא נמצאו שאלות או נתוני חידון ישנים בדפדפן הזה.");
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `trivia-legacy-export-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast({
        title: "קובץ הייצוא הורד",
        description: `${data.questions.length} שאלות ו־${data.answers.length} תשובות. הקובץ אינו כולל סיסמאות או הרשאות.`,
      });
    } catch (error) {
      toast({
        title: "לא ניתן לייצא את הנתונים",
        description: error instanceof Error ? error.message : "המידע בדפדפן אינו תקין",
        variant: "destructive",
      });
    }
  }

  async function handleFileChange(file?: File) {
    setImportResult(null);
    setLegacyData(null);
    setFileName("");
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      toast({ title: "הקובץ גדול מדי", description: "אפשר לייבא קובץ עד 8 מגה־בייט.", variant: "destructive" });
      return;
    }
    try {
      const parsedJson: unknown = JSON.parse(await file.text());
      const parsed = legacyExportSchema.safeParse(parsedJson);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message || "מבנה הקובץ אינו מוכר");
      }
      setLegacyData(parsed.data);
      setFileName(file.name);
      setUserMappings(Object.fromEntries(parsed.data.users.map((legacyUser) => [legacyUser.id, "skip"])));
    } catch (error) {
      toast({
        title: "לא ניתן לקרוא את הקובץ",
        description: error instanceof Error ? error.message : "יש לבחור קובץ ייצוא תקין.",
        variant: "destructive",
      });
    }
  }

  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="text-xl">העברת נתונים ישנים</CardTitle>
        <CardDescription>
          ייצוא מהדפדפן הישן וייבוא מבוקר למערכת. סיסמאות והרשאות ישנות לא מועתקות.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-5 md:grid-cols-2">
          <section className="space-y-3 rounded-md border p-4">
            <h4 className="font-medium">ייצוא מהדפדפן הישן</h4>
            <p className="text-sm text-muted-foreground">
              יש לבצע את הייצוא בדפדפן ובמכשיר שבהם נשמרו הנתונים.
            </p>
            <Label htmlFor="export-answer-index">שיטת מספור התשובה הנכונה</Label>
            <Select value={exportAnswerIndexBase} onValueChange={(value) => setExportAnswerIndexBase(value as typeof exportAnswerIndexBase)}>
              <SelectTrigger id="export-answer-index" aria-label="שיטת מספור התשובה הנכונה לייצוא">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="one-based">1 עד 4</SelectItem>
                <SelectItem value="zero-based">0 עד 3</SelectItem>
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" onClick={downloadLegacyExport}>
              <Download className="ms-2 h-4 w-4" aria-hidden="true" />
              הורדת קובץ ייצוא
            </Button>
          </section>

          <section className="space-y-3 rounded-md border p-4">
            <h4 className="font-medium">ייבוא קובץ</h4>
            <p className="text-sm text-muted-foreground">
              הייבוא מוסיף נתונים ואינו מוחק או משנה חידונים קיימים.
            </p>
            <Label htmlFor="legacy-import-file">קובץ ייצוא בפורמט JSON</Label>
            <Input
              ref={fileInput}
              id="legacy-import-file"
              type="file"
              accept=".json,application/json"
              onChange={(event) => void handleFileChange(event.target.files?.[0])}
              disabled={importMutation.isPending}
              aria-describedby="legacy-import-help"
            />
            <p id="legacy-import-help" className="text-xs text-muted-foreground">
              עד 8 מגה־בייט. שיוך משתמשים נדרש כדי לשחזר תשובות ובקשות לניסיון נוסף.
            </p>
          </section>
        </div>

        {legacyData && (
          <section className="space-y-4 border-t pt-5" aria-live="polite">
            <div>
              <h4 className="font-medium">תצוגה מקדימה: {fileName}</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                {legacyData.questions.length} שאלות · {legacyData.answers.length} תשובות ·{" "}
                {legacyData.retryRequests.length} בקשות ניסיון · {legacyData.sharedQuizzes.length} קישורי שיתוף
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              מספור התשובות בקובץ: {legacyData.answerIndexBase === "zero-based" ? "0 עד 3" : "1 עד 4"}.
            </p>
            {legacyData.users.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium">שיוך משתמשים ישנים לחשבונות קיימים</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {legacyData.users.map((legacyUser) => (
                    <div key={legacyUser.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[minmax(0,1fr)_minmax(150px,1fr)] sm:items-center">
                      <Label htmlFor={`legacy-user-${legacyUser.id}`}>
                        {legacyUser.username} <span className="text-muted-foreground">(מזהה {legacyUser.id})</span>
                      </Label>
                      <Select
                        value={userMappings[legacyUser.id] || "skip"}
                        onValueChange={(value) => setUserMappings((current) => ({ ...current, [legacyUser.id]: value }))}
                      >
                        <SelectTrigger id={`legacy-user-${legacyUser.id}`} aria-label={`שיוך ${legacyUser.username}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="skip">לא לשייך</SelectItem>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={String(user.id)}>
                              {user.username}{user.isSuperAdmin ? " (מנהל ראשי)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  משתמשים שלא שויכו לא יקבלו תשובות או בקשות ניסיון. חשבונות ישנים וסיסמאותיהם אינם נוצרים.
                </p>
              </div>
            )}

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button disabled={importMutation.isPending}>
                  <Upload className="ms-2 h-4 w-4" aria-hidden="true" />
                  {importMutation.isPending ? "מייבא…" : "בדיקה ואישור ייבוא"}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>לייבא את הנתונים האלה?</AlertDialogTitle>
                  <AlertDialogDescription>
                    ייווצרו {legacyData.questions.length} שאלות חדשות תחת חשבון מנהל־העל. תשובות ובקשות ייובאו רק למשתמשים ששויכו. אין אפשרות למזג שוב את אותו קובץ.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>חזרה לבדיקה</AlertDialogCancel>
                  <AlertDialogAction onClick={() => importMutation.mutate()}>
                    אישור ייבוא
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </section>
        )}

        {importResult && (
          <div className="rounded-md border border-green-600/40 bg-green-50 p-4 text-sm text-green-900 dark:bg-green-950/30 dark:text-green-100" role="status">
            <p className="font-medium">תוצאות הייבוא</p>
            <p className="mt-1">
              {importResult.questions} שאלות, {importResult.answers} תשובות, {importResult.retryRequests} בקשות ניסיון ו־{importResult.sharedQuizzes} קישורי שיתוף נשמרו.
            </p>
            {(importResult.skippedAnswers > 0 || importResult.skippedRetryRequests > 0) && (
              <p className="mt-1">
                לא שויכו {importResult.skippedAnswers} תשובות ו־{importResult.skippedRetryRequests} בקשות בגלל משתמשים שלא נבחרו.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
