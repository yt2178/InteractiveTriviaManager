
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";

export default function AboutPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <main className="container py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>אודות חידון טריוויה</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>ברוכים הבאים לחידון הטריוויה שלנו!</p>
            <p>האפליקציה פותחה כדי לאפשר למשתמשים לבחון את הידע שלהם במגוון נושאים.</p>
            <p>גרסה 1.0.0</p>
            <Button onClick={() => setLocation("/")} className="w-full">
              חזרה לחידון
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
