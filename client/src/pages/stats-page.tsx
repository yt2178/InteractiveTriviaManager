import { useQuery } from "@tanstack/react-query";
import { User, Question } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Settings, ArrowLeft, PieChart } from "lucide-react";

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

export default function StatsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: user?.isAdmin ?? false,
  });

  const { data: questions = [] } = useQuery<Question[]>({
    queryKey: ["/api/questions"],
  });

  const { data: userStats = {} } = useQuery<Record<number, UserStats>>({
    queryKey: ["/api/users/stats"],
    queryFn: async () => {
      if (!user?.isAdmin) return {};
      
      const stats: Record<number, UserStats> = {};
      for (const u of users) {
        const response = await fetch(`/api/users/${u.id}/stats`);
        if (response.ok) {
          stats[u.id] = await response.json();
        }
      }
      return stats;
    },
    enabled: user?.isAdmin && users.length > 0,
  });

  const { data: questionStats = {} } = useQuery<Record<number, QuestionStats>>({
    queryKey: ["/api/questions/stats"],
    queryFn: async () => {
      if (!user?.isAdmin) return {};
      
      const stats: Record<number, QuestionStats> = {};
      for (const q of questions) {
        const response = await fetch(`/api/questions/${q.id}/stats`);
        if (response.ok) {
          stats[q.id] = await response.json();
        }
      }
      return stats;
    },
    enabled: user?.isAdmin && questions.length > 0,
  });

  if (!user?.isAdmin) {
    setLocation("/");
    return null;
  }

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
            <Button variant="outline" onClick={() => setLocation("/settings")}>
              <Settings className="h-4 w-4 ml-2" />
              הגדרות חשבון
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8 space-y-8">
        <section>
          <h2 className="text-xl font-semibold mb-4">סטטיסטיקות משתמשים</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">סה"כ משתמשים</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">{users.length}</p>
              </CardContent>
            </Card>
          </div>

          <div className="mt-8">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>שם משתמש</TableHead>
                  <TableHead>סה"כ תשובות</TableHead>
                  <TableHead>תשובות נכונות</TableHead>
                  <TableHead>אחוז הצלחה</TableHead>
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
                <Card key={q.id}>
                  <CardHeader>
                    <CardTitle className="text-lg truncate">{q.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p>סה"כ תשובות: {stats.totalAnswers}</p>
                      <p>תשובות נכונות: {stats.correctAnswers}</p>
                      <p>אחוז הצלחה: {successRate}%</p>
                      <div className="mt-4">
                        <h4 className="text-sm font-medium mb-2">התפלגות תשובות:</h4>
                        {q.options.map((option, index) => {
                          const count = stats.answerDistribution[index] || 0;
                          const percentage = stats.totalAnswers > 0
                            ? Math.round((count / stats.totalAnswers) * 100)
                            : 0;

                          return (
                            <div key={index} className="flex items-center gap-2 mb-1">
                              <div className="text-sm">{option}:</div>
                              <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    index === q.correctAnswer ? "bg-green-500" : "bg-primary"
                                  }`}
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                              <div className="text-sm">{percentage}%</div>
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
