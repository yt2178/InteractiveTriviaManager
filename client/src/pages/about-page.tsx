import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";
import { Users, Shield, Award } from "lucide-react";
import Header from "@/components/header";

export default function AboutPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="container py-8 space-y-8">
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <h1 className="text-3xl font-semibold leading-none tracking-tight">אודות חידון טריוויה</h1>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-lg">ברוכים הבאים לחידון הטריוויה המקיף שלנו! 🎯</p>
            <p>האפליקציה פותחה כדי לאפשר למשתמשים לבחון את הידע שלהם במגוון נושאים תוך שמירה על סטטיסטיקות וביצועים.</p>
            
            <div className="space-y-4 mt-6">
              <h3 className="text-xl font-bold">🔐 תפקידים במערכת:</h3>
              
              <div className="grid gap-4 md:grid-cols-2">
                {/* משתמש רגיל */}
                <Card className="bg-accent/5 border-accent/20">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      משתמש רגיל
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p>✓ עונה על שאלות בחידון</p>
                    <p>✓ רואה את הניקוד שלהם</p>
                    <p>✓ בקשת ענייה חוזרת על שאלה</p>
                    <p>✓ עדכון סיסמה וחשבון</p>
                  </CardContent>
                </Card>

                {/* מנהל */}
                <Card className="bg-primary/5 border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Shield className="h-5 w-5" />
                      מנהל
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p>✓ יצירה, עריכה ומחיקת שאלות</p>
                    <p>✓ אישור בקשות ענייה חוזרת</p>
                    <p>✓ צפיה בסטטיסטיקות משתמשים</p>
                    <p>✓ ניתוח ביצועי שאלות</p>
                  </CardContent>
                </Card>

                {/* מנהל ראשי */}
                <Card className="bg-purple-500/5 border-purple-500/20 md:col-span-2">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Award className="h-5 w-5" />
                      מנהל ראשי (Super Admin)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <p>✓ כל הרשאות מנהל</p>
                    <p>✓ ניהול משתמשים (הוספה, מחיקה, שינוי הרשאות)</p>
                    <p>✓ קביעת מנהלים אחרים</p>
                  </CardContent>
                </Card>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t pt-6">
              <h3 className="text-2xl font-bold">🎓 מדריך המתחיל - כיצד משחקים (למשתמש רגיל):</h3>
              
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg space-y-3 border border-blue-200 dark:border-blue-800">
                <p className="font-semibold text-blue-900 dark:text-blue-100">זה מה שאתה צריך לעשות בתור משתמש רגיל:</p>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">📝 שלב 1: הרשמה וכניסה</p>
                    <p className="text-muted-foreground">• אם אתה משתמש חדש: לחץ על "הרשמה" והכנס שם משתמש וסיסמה</p>
                    <p className="text-muted-foreground">• אם כבר יש לך חשבון: לחץ על "התחברות" והכנס את הפרטים שלך</p>
                  </div>

                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">🎯 שלב 2: עמוד החידון (העמוד הראשי)</p>
                    <p className="text-muted-foreground">• אחרי התחברות, אתה נכנס לעמוד החידון</p>
                    <p className="text-muted-foreground">• שם תראה שאלות - קרא כל שאלה בעיון</p>
                    <p className="text-muted-foreground">• בחר אחת מ-4 התשובות האפשריות</p>
                  </div>

                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">✅ שלב 3: קבלת תגובה</p>
                    <p className="text-muted-foreground">• אם ענית נכון: תראה ✓ בירוק וההודעה "תשובה נכונה!"</p>
                    <p className="text-muted-foreground">• אם ענית לא נכון: תראה ✗ באדום ותגיד לך מה התשובה הנכונה</p>
                    <p className="text-muted-foreground">• המערכת תעבור לשאלה הבאה בעצמה</p>
                  </div>

                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">🏆 שלב 4: ראיית הניקוד</p>
                    <p className="text-muted-foreground">• אחרי שסיימת את כל השאלות, תראה את הניקוד הסופי שלך</p>
                    <p className="text-muted-foreground">• ניקוד 100%? קונפטי יתפוצץ! 🎉</p>
                    <p className="text-muted-foreground">• אתה יכול לשחק שוב וללא הגבלה</p>
                  </div>

                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">📊 שלב 5: צפיה בסטטיסטיקות שלך</p>
                    <p className="text-muted-foreground">• לחץ על "סטטיסטיקות" בתפריט העליון</p>
                    <p className="text-muted-foreground">• שם תראה כמה שאלות ענית, כמה ענית נכון, ואחוז ההצלחה שלך</p>
                    <p className="text-muted-foreground">• זה עוזר לך לראות את ההתקדמות שלך</p>
                  </div>

                  <div>
                    <p className="font-bold text-blue-900 dark:text-blue-100">💡 טיפים שימושיים:</p>
                    <p className="text-muted-foreground">• אם ענית על שאלה וודא רוצה לנסות שוב - לחץ על "בקשה לענייה חוזרת"</p>
                    <p className="text-muted-foreground">• במנו העליון יש כפתור 🌙 לשינוי למצב אפל (dark mode)</p>
                    <p className="text-muted-foreground">• בעמוד "הגדרות" אתה יכול לשנות את שם המשתמש והסיסמה שלך</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t pt-6">
              <h3 className="text-2xl font-bold">🛡️ מדריך המנהל - כיצד משתמשים (למנהל):</h3>
              
              <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg space-y-3 border border-amber-200 dark:border-amber-800">
                <p className="font-semibold text-amber-900 dark:text-amber-100">זה מה שאתה צריך לעשות בתור מנהל:</p>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">📝 שלב 1: עמוד הניהול</p>
                    <p className="text-muted-foreground">• לחץ על כפתור "ניהול" בתפריט העליון</p>
                    <p className="text-muted-foreground">• שם תראה את כל השאלות שקיימות בחידון</p>
                  </div>

                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">➕ שלב 2: הוספת שאלה חדשה</p>
                    <p className="text-muted-foreground">• לחץ על כפתור "הוסף שאלה"</p>
                    <p className="text-muted-foreground">• מלא: טקסט השאלה, 4 תשובות אפשריות, בחר איזו התשובה הנכונה</p>
                    <p className="text-muted-foreground">• אתה יכול להוסיף תמונה לשאלה אם רוצה</p>
                    <p className="text-muted-foreground">• לחץ "שמור" והשאלה תופיע במיידי לכל המשתמשים</p>
                  </div>

                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">✏️ שלב 3: עריכת שאלה קיימת</p>
                    <p className="text-muted-foreground">• בעמוד הניהול, לחץ על שאלה שקיימת</p>
                    <p className="text-muted-foreground">• לחץ על כפתור "ערוך" או איקס שלה</p>
                    <p className="text-muted-foreground">• שנה מה שצריך לשנות ולחץ "שמור"</p>
                  </div>

                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">🗑️ שלב 4: מחיקת שאלה</p>
                    <p className="text-muted-foreground">• בעמוד הניהול, לחץ על כפתור המחיקה (סל אשפה) ליד השאלה</p>
                    <p className="text-muted-foreground">• בחר "אישור" כדי למחוק סופית</p>
                    <p className="text-muted-foreground">• השאלה תיעלם מכל המשתמשים</p>
                  </div>

                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">📊 שלב 5: צפיה בסטטיסטיקות</p>
                    <p className="text-muted-foreground">• לחץ על "סטטיסטיקות" בתפריט העליון</p>
                    <p className="text-muted-foreground">• שם תראה 2 דברים:</p>
                    <p className="text-muted-foreground">  1️⃣ הסטטיסטיקות שלך (כמו משתמש רגיל)</p>
                    <p className="text-muted-foreground">  2️⃣ סטטיסטיקות כלליות - כמה משתמשים, כמה תשובות בסך הכל, אחוז הצלחה כללי</p>
                    <p className="text-muted-foreground">• תוכל לראות לכל משתמש כמה ענה נכון</p>
                    <p className="text-muted-foreground">• לכל שאלה תוכל לראות אחוז הצלחה וההתפלגות של התשובות</p>
                  </div>

                  <div>
                    <p className="font-bold text-amber-900 dark:text-amber-100">💡 טיפים למנהל:</p>
                    <p className="text-muted-foreground">• בדוק סטטיסטיקות בקביעות כדי לראות איזו שאלה קשה לכולם</p>
                    <p className="text-muted-foreground">• אם שאלה קשה מדי - ערוך אותה או מחק אותה</p>
                    <p className="text-muted-foreground">• בעמוד הניהול תראה כמה שאלות יש ומי יצר אותן</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t pt-6">
              <h3 className="text-2xl font-bold">👑 מדריך מנהל ראשי - כיצד משתמשים (ל-Super Admin):</h3>
              
              <div className="bg-purple-50 dark:bg-purple-950 p-4 rounded-lg space-y-3 border border-purple-200 dark:border-purple-800">
                <p className="font-semibold text-purple-900 dark:text-purple-100">זה מה שאתה צריך לעשות בתור מנהל ראשי:</p>
                
                <div className="space-y-4 text-sm">
                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">✅ יש לך את כל הרשאות המנהל!</p>
                    <p className="text-muted-foreground">• כל מה שמנהל רגיל עושה - אתה יכול גם</p>
                    <p className="text-muted-foreground">• בנוסף לזה, יש לך עוד הרשאה ספיציאלית: ניהול משתמשים</p>
                  </div>

                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">👥 שלב 1: עמוד ניהול משתמשים</p>
                    <p className="text-muted-foreground">• לחץ על "משתמשים" בתפריט העליון (רואים זה רק מנהלים ראשיים)</p>
                    <p className="text-muted-foreground">• שם תראה רשימה של כל המשתמשים במערכת</p>
                  </div>

                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">🛡️ שלב 2: הפוך משתמש למנהל</p>
                    <p className="text-muted-foreground">• בעמוד ניהול משתמשים, תראה לכל משתמש toggle (מתג) "מנהל"</p>
                    <p className="text-muted-foreground">• לחץ על המתג כדי להפוך משתמש רגיל למנהל</p>
                    <p className="text-muted-foreground">• עכשיו אותו משתמש יכול ליצור שאלות וצפות בסטטיסטיקות</p>
                  </div>

                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">🔄 שלב 3: הורדת הרשאות מנהל</p>
                    <p className="text-muted-foreground">• אם תרצה להחזיר מנהל למשתמש רגיל</p>
                    <p className="text-muted-foreground">• לחץ על המתג "מנהל" שוב כדי להוריד את הרשאותיו</p>
                  </div>

                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">🗑️ שלב 4: מחיקת משתמש</p>
                    <p className="text-muted-foreground">• בעמוד ניהול משתמשים, תראה לכל משתמש כפתור "מחק"</p>
                    <p className="text-muted-foreground">• לחץ על כפתור המחיקה אם רוצה להסיר משתמש מהמערכת</p>
                    <p className="text-muted-foreground">• משתמש מחוק לא יוכל להתחבר עוד</p>
                  </div>

                  <div>
                    <p className="font-bold text-purple-900 dark:text-purple-100">💡 טיפים למנהל ראשי:</p>
                    <p className="text-muted-foreground">• תמיד תוכל לעשות הכל - אתה מנהל ראשי!</p>
                    <p className="text-muted-foreground">• בחר בזהירות איזה משתמש תהפוך למנהל</p>
                    <p className="text-muted-foreground">• בדוק סטטיסטיקות כדי לזהות משתמשים פעילים שיכולים להיות מנהלים טובים</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t pt-6">
              <h3 className="text-xl font-bold">📚 איך משתמשים באתר (סקירה מלאה):</h3>
              
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">1</div>
                  <div>
                    <p className="font-semibold">התחברות:</p>
                    <p className="text-sm text-muted-foreground">הכנס שם משתמש וסיסמה כדי להיכנס לחשבונך</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">2</div>
                  <div>
                    <p className="font-semibold">עמוד הבית - ענייה על שאלות:</p>
                    <p className="text-sm text-muted-foreground">כל משתמש רואה את השאלות הזמינות ויכול לענות עליהן. כל תשובה נכונה או שגויה מקבלת feedback מיידי.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">3</div>
                  <div>
                    <p className="font-semibold">עמוד ניהול (למנהלים):</p>
                    <p className="text-sm text-muted-foreground">מנהלים יכולים להוסיף שאלות חדשות, לערוך או למחוק שאלות קיימות. כל שאלה יכולה להכיל תמונה.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">4</div>
                  <div>
                    <p className="font-semibold">סטטיסטיקות (למנהלים):</p>
                    <p className="text-sm text-muted-foreground">צפיה בסטטיסטיקות כללית - כמה משתמשים, כמה תשובות, אחוז הצלחה, וביצועי כל שאלה.</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">5</div>
                  <div>
                    <p className="font-semibold">הגדרות:</p>
                    <p className="text-sm text-muted-foreground">כל משתמש יכול לעדכן את שם המשתמש שלו וסיסמתו. מנהלים ראשיים ניהלים משתמשים.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 mt-6 border-t pt-6">
              <h3 className="text-xl font-bold">💡 פיצ'רים מהשקה הנוכחית:</h3>
              <ul className="space-y-2 text-sm">
                <li className="flex gap-2">
                  <span>🌙</span>
                  <span>מצב אפל (Dark Mode) - החלף בין בהיר לאפל בכפתור בתפריט</span>
                </li>
                <li className="flex gap-2">
                  <span>✨</span>
                  <span>אנימציות ודברים מיוחדים - כשאתה מנצח (100%!), קונפטי מתפוצץ 🎉</span>
                </li>
                <li className="flex gap-2">
                  <span>📊</span>
                  <span>סרגל התקדמות - ראה איזה אחוז מהחידון כבר סיימת</span>
                </li>
                <li className="flex gap-2">
                  <span>⚡</span>
                  <span>Loading states - ספינר בכפתורים כשמשהו טוען</span>
                </li>
                <li className="flex gap-2">
                  <span>♿</span>
                  <span>נגישות מלאה - קלידבורד navigation, ARIA labels, וcolor contrast</span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-muted-foreground mt-6">גרסה 1.0.0 • חידון טריוויה אינטראקטיבי עם משוחקים וסטטיסטיקות</p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
