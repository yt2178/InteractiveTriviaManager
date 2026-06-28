# העלאה לגיטהב פייג' - הוראות מדויקות

## שלב 1: העתק את הקבצים מ-Replit

ב-Replit, הקבצים שתוצרו נמצאים בתיקייה `dist/public/`.

**3 קבצים שצריכים להעלאה:**
- `index.html` → קובץ הכניסה הראשי
- `.nojekyll` → קובץ ריק (מונע בעיות Jekyll)
- `assets/` → תיקייה עם 2 קבצי JavaScript ו-CSS

**Tips:**
- לחץ ימינית על תיקיית `assets` ובחר "Download"
- לחץ ימינית על `index.html` ובחר "Download"
- `dist/public/.nojekyll` הוא קובץ ריק - תיצור בידנית עם השם הזה

---

## שלב 2: העלאה לגיטהב

**1. גש לריפוזיטורי שלך:**
```
https://github.com/yt2178/InteractiveTriviaManager
```

**2. צור branch חדש `gh-pages`:**
- לחץ על "main" (הבוחר הבראשי של GitHub)
- הקלד "Create branch: gh-pages from main"

**3. עבור ל-branch `gh-pages`:**
- בחר את ה-branch מתוכנית הנפתחת

**4. העלא את הקבצים:**
- לחץ על "Add file" → "Upload files"
- גרור את הקבצים שהורדת מ-Replit:
  - `index.html`
  - `.nojekyll`
  - ואת התיקייה `assets` (עם הקבצים שבתוכה)
- חשוב: הקבצים חייבים להיות בשורש (root) של ה-branch, לא בתת-תיקייה!
- לחץ "Commit changes"

---

## שלב 3: הגדרות GitHub Pages

**1. גש להגדרות:**
```
https://github.com/yt2178/InteractiveTriviaManager/settings/pages
```

**2. שנה את ההגדרות:**
- **Source:** בחר `Deploy from a branch` (GitHub Actions)
- **או:** בחר `gh-pages` / `/(root)` אם מעדיפים ידנית

**3. שמור** → חכה 2-3 דקות

---

## התוצאה

האתר יעלה בכתובת:
```
https://yt2178.github.io/InteractiveTriviaManager/
```

## פרטים התחברות

- משתמש: `admin`
- סיסמה: `admin123`
- הרשאה: Super Admin

## אם האתר לא עולה אחרי 2-3 דקות

1. וודא ש-ה-קבצים בריפוזיטורי בשורש (root) של branch gh-pages
2. וודא שיש `index.html` (לא רק `assets` בלד)
3. בדוק שהגדרת ה-Pages היא `gh-pages`

## עזרה נוספת

אם צריך עזרה נוספת - פנה אלי!
