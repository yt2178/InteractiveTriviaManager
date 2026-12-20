# 🎯 Interactive Trivia Manager

מערכת ניהול חידונים אינטראקטיבית מלאה עם ממשק משתמש יפה, ניהול משתמשים, וסטטיסטיקות מורכבות.

**[עברית](#עברית) | [English](#english)**

---

## עברית

### 📋 תוכן

- [תיאור](#תיאור)
- [תכונות](#תכונות)
- [דרישות מערכת](#דרישות-מערכת)
- [התקנה ועדכון](#התקנה-ועדכון)
- [הרצה](#הרצה)
- [ביעדים ידועים](#בעיות-ידועות)
- [שדרוגים תכננו](#שדרוגים-מתוכננים)

### תיאור

**Interactive Trivia Manager** היא מערכת חידונים מובנית בעזרת AI (Replit Agent) המאפשרת:
- יצירה וניהול של חידונים (שאלות רב-ברירה)
- התחברות משתמשים עם שתי רמות הרשאה (משתמש רגיל, מנהל)
- ענייה על שאלות עם משוב מיידי
- צפייה בסטטיסטיקות ותוצאות

### תכונות

✅ **ניהול משתמשים:**
- הרשמה והתחברות
- שתי רמות הרשאה: משתמש רגיל ו-מנהל
- קביעת סיסמה חדשה
- ניהול חשבונות למנהלים

✅ **ניהול שאלות (למנהלים):**
- יצירת שאלות חדשות
- ערוך מחיקה של שאלות
- תמיכה בתמונות
- 4 אפשרויות תשובה (multiple choice)

✅ **משחק חידונים (למשתמשים):**
- צפייה בשאלות
- בחירה בתשובה
- משוב מיידי (תשובה נכונה/לא נכונה)

✅ **סטטיסטיקות:**
- אחוז הצלחה לפי משתמש
- אחוז הצלחה לפי שאלה
- התפלגות תשובות
- דוח כללי

### דרישות מערכת

- **Node.js** 18 ומעלה
- **PostgreSQL** (או Neon database)
- **npm** או **yarn**

### התקנה ועדכון

#### 1. שכפול הריפו

```bash
git clone https://github.com/yt2178/InteractiveTriviaManager.git
cd InteractiveTriviaManager
```

#### 2. התקנת תלויויות

```bash
npm install
```

#### 3. הגדרת משתנה סביבה

יצור קובץ `.env` בתיקיית הפרויקט:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/trivia
```

**או עם Neon (מומלץ):**
```env
DATABASE_URL=postgresql://user:password@ep-xxxxx.neon.tech/trivia
```

#### 4. הגדרת מסד הנתונים

```bash
npm run db:push
```

### הרצה

#### מצב פיתוח

```bash
npm run dev
```
השרת ירוץ על `http://localhost:5000`

#### בדיקת TypeScript

```bash
npm run check
```

#### בנייה ל-production

```bash
npm run build
npm start
```

### ניווט בעמודים

| עמוד | URL | תיאור |
|------|-----|-------|
| התחברות | `/auth` | התחברות והרשמה |
| חידון | `/` | משחק החידונים |
| ניהול | `/admin` | ניהול שאלות (למנהלים) |
| סטטיסטיקות | `/stats` | צפייה בתוצאות (למנהלים) |
| משתמשים | `/users` | ניהול משתמשים (לsuper-admin בלבד) |
| הגדרות | `/settings` | שינוי סיסמה וש"משתמש |

### בעיות ידועות

#### ❌ בעיה: כפתור "התחבר" לא עושה כלום

**סיבה:** `insertUserSchema` דורש `confirmPassword` בהרשמה, אבל בטופס ההתחברות אין את השדה הזה.

**פתרון:** 
- הטופס משתמש ב-`insertUserSchema` לשני ההתחברות וההרשמה
- צריך ליצור `loginSchema` נפרד ללא `confirmPassword`

**סטטוס:** ⏳ בתיקון

#### ❌ בעיה: 25 npm vulnerabilities

```
npm audit
```

**סטטוס:** ⏳ צריך `npm audit fix`

#### ❌ בעיה: אין error handling מתאים

- חסרים try-catch blocks בנקודות קצה (endpoints)
- חסר validation input
- חסר rate limiting

**סטטוס:** ⏳ צריך שדרוג

### שדרוגים מתוכננים

הנה פירוט השדרוגים שתוכננו:

#### 🔴 Priority 1 (דחוף)

- [ ] תיקון validation בצד הלקוח (confirmPassword)
- [ ] עדכון כל npm vulnerabilities
- [ ] הוספת proper error handling

#### 🟠 Priority 2 (חשוב)

- [ ] הוספת password confirmation בעת הרשמה
- [ ] הוספת input validation
- [ ] הוספת rate limiting
- [ ] שדרוג ל-TypeScript strict mode

#### 🟡 Priority 3 (רצוי)

- [ ] הוספת tests (Jest)
- [ ] הוספת API documentation (Swagger)
- [ ] הוספת dark mode
- [ ] הוספת pagination לרשימות

#### 🟢 Priority 4 (עתידי)

- [ ] export results to PDF/CSV
- [ ] leaderboard page
- [ ] קטגוריות/תגיות לשאלות
- [ ] timer לשאלות
- [ ] difficulty levels
- [ ] email notifications

---

## Architecture

```
server/                ← Backend (Express)
  index.ts             ← entry point
  routes.ts            ← API endpoints
  auth.ts              ← authentication & sessions
  storage.ts           ← database layer
  db.ts                ← database connection
  vite.ts              ← vite integration

client/                ← Frontend (React)
  src/
    pages/             ← page components
    components/        ← reusable components
    hooks/             ← custom hooks
    lib/               ← utilities

shared/                ← Shared code
  schema.ts            ← database schemas & validation

migrations/            ← Database migrations (auto-generated)
```

---

## API Endpoints

### Authentication

```
POST /api/register      - הרשמה משתמש חדש
POST /api/login         - התחברות
POST /api/logout        - התנתקות
GET  /api/user          - קבל פרטי משתמש הנוכחי
PATCH /api/user/settings - עדכון הגדרות משתמש
```

### Questions

```
POST /api/questions              - יצירת שאלה חדשה (admin בלבד)
GET  /api/questions              - קבל את כל השאלות
PUT  /api/questions/:id          - ערוך שאלה (admin בלבד)
DELETE /api/questions/:id        - מחק שאלה (admin בלבד)
GET  /api/questions/:id/stats    - סטטיסטיקות לשאלה (admin בלבד)
```

### Answers

```
POST /api/answers                - שמור תשובה משתמש
GET  /api/users/:userId/stats    - סטטיסטיקות משתמש
```

### Users (Super Admin Only)

```
GET    /api/users                - קבל את כל המשתמשים
PATCH  /api/users/:id/admin      - הגדר admin status
DELETE /api/users/:id            - מחק משתמש
```

---

## טכנולוגיות

- **Frontend:** React 18, TypeScript, Vite, TailwindCSS, shadcn/ui
- **Backend:** Express, TypeScript, Passport.js
- **Database:** PostgreSQL (Neon), Drizzle ORM
- **Validation:** Zod
- **State Management:** TanStack React Query
- **Forms:** React Hook Form
- **Routing:** Wouter

---

## פיתוח

### הוספת תכונה חדשה

1. צור ענף חדש: `git checkout -b feature/your-feature`
2. בצע שינויים
3. commit: `git commit -m "feat: add your feature"`
4. push: `git push origin feature/your-feature`
5. פתח Pull Request

### Debugging

בדוק את console של הדפדפן (F12) בעת פיתוח.

הרצה ב-dev mode עם logs:

```bash
npm run dev
```

---

## License

MIT

---

## English

### Description

**Interactive Trivia Manager** is a full-featured quiz management system built with Replit Agent (AI). It allows:
- Creating and managing quizzes (multiple-choice questions)
- User authentication with two permission levels
- Real-time feedback on answers
- Statistics and results tracking

### Features

✅ User Management with two roles (user, admin)
✅ Quiz creation and editing (admin only)
✅ Real-time quiz gameplay with immediate feedback
✅ Statistics and analytics dashboard
✅ Responsive UI built with React + TailwindCSS

### Quick Start

```bash
# Clone
git clone https://github.com/yt2178/InteractiveTriviaManager.git
cd InteractiveTriviaManager

# Install
npm install

# Setup database
DATABASE_URL=postgresql://... npm run db:push

# Run
npm run dev
```

Visit `http://localhost:5000`

### Stack

- **Frontend:** React 18, TypeScript, Tailwind, shadcn/ui
- **Backend:** Express, Passport.js, Drizzle ORM
- **Database:** PostgreSQL (Neon)
- **Deployment:** Replit / Google Cloud Run

### Known Issues

1. ❌ Login button doesn't work - schema validation mismatch
2. ❌ 25 npm vulnerabilities - needs `npm audit fix`
3. ❌ Missing error handling on API routes

### Roadmap

- [ ] Fix login validation
- [ ] Update dependencies
- [ ] Add comprehensive error handling
- [ ] Add tests (Jest)
- [ ] Add API documentation (Swagger)
- [ ] Add more features (leaderboard, PDF export, etc.)

---

**Built with ❤️ using Replit Agent**
