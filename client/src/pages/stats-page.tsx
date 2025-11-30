import { useQuery } from "@tanstack/react-query";
import { User, Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import ThemeToggle from "@/components/theme-toggle";

interface UserStats {
  totalAnswers: number;
  correctAnswers: number;
  incorrectAnswers: number;
}

interface QuestionStats {
  totalAnswers: number;
  correctAnswers: number;
  answerDistribution: Record<number, number>;
}

interface AllStatsResponse {
  users: User[];
  questions: Question[];
  userStats: Record<number, UserStats>;
  questionStats: Record<number, QuestionStats>;
}

export default function StatsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: allStats, isLoading } = useQuery<AllStatsResponse>({
    queryKey: ["/api/stats/all"],
    enabled: user?.isAdmin ?? false,
  });

  const users = allStats?.users ?? [];
  const questions = allStats?.questions ?? [];
  const userStats = allStats?.userStats ?? {};
  const questionStats = allStats?.questionStats ?? {};

  if (!user?.isAdmin) {
    setLocation("/");
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b p-4">
          <div className="container flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold">סטטיסטיקות</h1>
              <ThemeToggle />
              <Button variant="outline" onClick={() => setLocation("/admin")} data-testid="button-back">
                <ArrowLeft className="h-4 w-4 ml-2" />
                חזרה לניהול
              </Button>
            </div>
          </div>
        </header>
        <main className="container py-8 space-y-8">
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-5 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          <section>
            <Skeleton className="h-6 w-40 mb-4" />
            <div className="bg-card rounded-lg border p-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-4 py-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  const totalAnswersAcrossUsers = Object.values(userStats).reduce((sum, stats) => sum + stats.totalAnswers, 0);
  const totalCorrectAnswers = Object.values(userStats).reduce((sum, stats) => sum + stats.correctAnswers, 0);
  const averageSuccessRate = totalAnswersAcrossUsers > 0 
    ? Math.round((totalCorrectAnswers / totalAnswersAcrossUsers) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">סטטיסטיקות</h1>
            <Button variant="outline" onClick={() => setLocation("/admin")}>
              <ArrowLeft className="h-4 w-4 ml-2" />
              חזרה לניהול
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8 space-y-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">סה"כ משתמשים</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{users.length}</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">סה"כ תשובות</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{totalAnswersAcrossUsers}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">אחוז הצלחה כללי</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{averageSuccessRate}%</p>
              <Progress value={averageSuccessRate} className="mt-2" />
            </CardContent>
          </Card>
        </div>

        <section>
          <h2 className="text-xl font-semibold mb-4">סטטיסטיקות משתמשים</h2>
          <div className="bg-card rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>שם משתמש</TableHead>
                  <TableHead>סה"כ תשובות</TableHead>
                  <TableHead>תשובות נכונות</TableHead>
                  <TableHead>אחוז הצלחה</TableHead>
                  <TableHead>התקדמות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const stats = userStats[u.id];
                  if (!stats) return null;

                  const successRate = stats.totalAnswers > 0
                    ? Math.round((stats.correctAnswers / stats.totalAnswers) * 100)
                    : 0;

                  return (
                    <TableRow key={u.id}>
                      <TableCell>{u.username}</TableCell>
                      <TableCell>{stats.totalAnswers}</TableCell>
                      <TableCell>{stats.correctAnswers}</TableCell>
                      <TableCell>{successRate}%</TableCell>
                      <TableCell className="w-[200px]">
                        <Progress value={successRate} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-4">סטטיסטיקות שאלות</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {questions.map((q) => {
              const stats = questionStats[q.id];
              if (!stats) return null;

              const successRate = stats.totalAnswers > 0
                ? Math.round((stats.correctAnswers / stats.totalAnswers) * 100)
                : 0;

              return (
                <Card key={q.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg truncate">{q.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>אחוז הצלחה</span>
                          <span className="font-bold">{successRate}%</span>
                        </div>
                        <Progress value={successRate} />
                      </div>
                      
                      <div className="space-y-1">
                        <div className="text-sm font-medium">התפלגות תשובות:</div>
                        {q.options.map((option, index) => {
                          const count = stats.answerDistribution[index] || 0;
                          const percentage = stats.totalAnswers > 0
                            ? Math.round((count / stats.totalAnswers) * 100)
                            : 0;

                          return (
                            <div key={index} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="truncate max-w-[70%]">{option}</span>
                                <span>{percentage}%</span>
                              </div>
                              <Progress 
                                value={percentage}
                                className={index === q.correctAnswer ? "bg-green-100" : ""}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
