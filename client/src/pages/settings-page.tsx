import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const settingsSchema = z.object({
  username: z.string().min(1, "נדרש שם משתמש"),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
}).superRefine((data, ctx) => {
  if ((data.currentPassword && !data.newPassword) || (!data.currentPassword && data.newPassword)) {
    ctx.addIssue({
      code: "custom",
      message: "יש למלא את שתי הסיסמאות או לא למלא אף אחת מהן",
      path: ["newPassword"],
    });
  }
});

type SettingsForm = z.infer<typeof settingsSchema>;

export default function SettingsPage() {
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      username: user?.username || "",
      currentPassword: "",
      newPassword: "",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: SettingsForm) => {
      const res = await apiRequest("PATCH", "/api/user/settings", data);
      return res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({ title: "הגדרות נשמרו בהצלחה" });
      form.reset({ username: updatedUser.username, currentPassword: "", newPassword: "" });
    },
    onError: (error: Error) => {
      toast({
        title: "שגיאה בשמירת הגדרות",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user) {
    setLocation("/auth");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="container flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">הגדרות משתמש</h1>
            <Button variant="outline" onClick={() => setLocation(user.isAdmin ? "/admin" : "/")}>
              חזרה {user.isAdmin ? "לניהול" : "לחידון"}
            </Button>
          </div>
          <Button variant="outline" onClick={() => logoutMutation.mutate()}>
            התנתק
          </Button>
        </div>
      </header>

      <main className="container py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>עדכון פרטי משתמש</CardTitle>
            <CardDescription>
              כאן תוכלו לשנות את שם המשתמש והסיסמה שלכם
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>שם משתמש</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currentPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>סיסמה נוכחית</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="newPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>סיסמה חדשה</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={mutation.isPending}>
                  {mutation.isPending ? "שומר..." : "שמור שינויים"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
