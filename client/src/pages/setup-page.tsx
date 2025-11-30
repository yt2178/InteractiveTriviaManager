import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function SetupPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleCreateSuperAdmin = async () => {
    if (!username || !password) {
      toast({ title: "שגיאה", description: "מלא את כל השדות", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      // Register first
      const registerRes = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username,
          password,
          confirmPassword: password,
        }),
      });

      if (!registerRes.ok) {
        throw new Error("Failed to register");
      }

      const user = await registerRes.json();

      // Make super admin
      const adminRes = await fetch(`/api/users/${user.id}/super-admin`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (!adminRes.ok) {
        throw new Error("Failed to make super admin");
      }

      toast({
        title: "✓ בהצלחה!",
        description: `${username} הוא עכשיו מנהל ראשי! 🎉 לך להתחברות`,
      });

      setUsername("");
      setPassword("");
    } catch (error) {
      toast({
        title: "שגיאה",
        description: error instanceof Error ? error.message : "משהו השתבש",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">🚀 הגדרת מנהל ראשי</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            עדיין אין משתמשים במערכת. אנא צור חשבון מנהל ראשי ראשון:
          </p>

          <div>
            <Label>שם משתמש</Label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="לדוגמה: admin"
            />
          </div>

          <div>
            <Label>סיסמה</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="סיסמה חזקה"
            />
          </div>

          <Button
            onClick={handleCreateSuperAdmin}
            disabled={loading}
            className="w-full"
          >
            {loading ? "יוצר..." : "צור מנהל ראשי 👑"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
