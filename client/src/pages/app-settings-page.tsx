
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";

export default function AppSettingsPage() {
  const [, setLocation] = useLocation();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [autoProgress, setAutoProgress] = useState(true);

  return (
    <div className="min-h-screen bg-background">
      <main id="main-content" tabIndex={-1} className="container py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <h1 className="text-2xl font-semibold leading-none tracking-tight">הגדרות אפליקציה</h1>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <Label htmlFor="sound">צלילי מערכת</Label>
              <Switch id="sound" checked={soundEnabled} onCheckedChange={setSoundEnabled} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="dark-mode">מצב כהה</Label>
              <Switch id="dark-mode" checked={darkMode} onCheckedChange={setDarkMode} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="auto-progress">מעבר אוטומטי לשאלה הבאה</Label>
              <Switch id="auto-progress" checked={autoProgress} onCheckedChange={setAutoProgress} />
            </div>
            <Button onClick={() => setLocation("/")} className="w-full">
              חזרה לחידון
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
