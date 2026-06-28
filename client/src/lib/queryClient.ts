import { QueryClient } from "@tanstack/react-query";
import * as ls from "./localStorage";
import type { User, Question, Answer, SharedQuiz } from "@shared/schema";

// Build a fake Response object for compatibility
function mockResponse(data: unknown, status = 200, statusText = "OK"): Response {
  const body = JSON.stringify(data);
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => JSON.parse(body),
    text: async () => body,
    clone: function () { return this as Response; },
    body: null,
    bodyUsed: false,
    blob: async () => new Blob([body]),
    arrayBuffer: async () => new TextEncoder().encode(body).buffer as ArrayBuffer,
    formData: async () => { throw new Error("Not supported"); },
    url: "",
    redirected: false,
    type: "basic" as ResponseType,
    trailer: Promise.resolve(new Headers()),
  } as Response;
}

function mockError(message: string, status = 400): Response {
  return mockResponse({ message }, status, "Error");
}

function getCurrentUser(): User | null {
  return ls.getCurrentUser();
}

// API router using localStorage
async function localStorageApi(method: string, url: string, body?: unknown): Promise<Response> {
  const user = getCurrentUser();

  // Auth endpoints
  if (url === "/api/login" && method === "POST") {
    const { username, password } = body as { username: string; password: string };
    const found = ls.getUserByUsername(username);
    if (!found || found.password !== password) {
      return mockError("שם משתמש או סיסמה לא נכונים", 401);
    }
    const { password: _, ...safeUser } = found;
    ls.setCurrentUser(safeUser as User);
    return mockResponse(safeUser);
  }

  if (url === "/api/register" && method === "POST") {
    const { username, password } = body as { username: string; password: string };
    const newUser = ls.createUser({ username, password });
    const { password: _, ...safeUser } = newUser;
    ls.setCurrentUser(safeUser as User);
    return mockResponse(safeUser);
  }

  if (url === "/api/logout" && method === "POST") {
    ls.setCurrentUser(null);
    return mockResponse({ success: true });
  }

  if (url === "/api/user" && method === "GET") {
    if (!user) return mockError("לא מחובר", 401);
    const found = ls.getUser(user.id);
    if (!found) return mockError("לא מחובר", 401);
    const { password: _, ...safeUser } = found;
    return mockResponse(safeUser);
  }

  if (url === "/api/user/answered-questions" && method === "GET") {
    if (!user) return mockError("לא מחובר", 401);
    const answered = ls.getUserAnsweredQuestions(user.id);
    return mockResponse(answered);
  }

  if (url === "/api/user/settings" && method === "PATCH") {
    if (!user) return mockError("לא מחובר", 401);
    const { username, currentPassword, newPassword } = body as Record<string, string>;
    const updated = ls.updateUserSettings(user.id, username, currentPassword, newPassword);
    const { password: _, ...safeUser } = updated;
    ls.setCurrentUser(safeUser as User);
    return mockResponse(safeUser);
  }

  // Questions
  if (url === "/api/questions" && method === "GET") {
    if (!user) return mockError("לא מחובר", 401);
    const questions = user.isAdmin ? ls.getQuestions(user.id) : ls.getAllQuestions();
    return mockResponse(questions);
  }

  if (url === "/api/questions" && method === "POST") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const question = ls.createQuestion(user.id, body as Omit<Question, "id" | "adminId">);
    return mockResponse(question);
  }

  if (url.startsWith("/api/questions/") && method === "DELETE") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/").pop()!);
    ls.deleteQuestion(id);
    return mockResponse({}, 204);
  }

  if (url.startsWith("/api/questions/") && method === "PUT") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/").pop()!);
    const updated = ls.updateQuestion(id, body as Omit<Question, "id" | "adminId">);
    return mockResponse(updated);
  }

  // Answers
  if (url === "/api/answers" && method === "POST") {
    if (!user) return mockError("לא מחובר", 401);
    const { questionId, selectedAnswer } = body as { questionId: number; selectedAnswer: number };
    const answer = ls.saveAnswer(user.id, questionId, selectedAnswer);
    return mockResponse(answer);
  }

  // Stats
  if (url === "/api/stats/all" && method === "GET") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const stats = ls.getAllStats();
    return mockResponse({
      users: ls.getUsers().map((u) => { const { password: _, ...safe } = u; return safe; }),
      questions: ls.getAllQuestions(),
      userStats: stats.userStats,
      questionStats: stats.questionStats,
    });
  }

  if (url.match(/^\/api\/users\/\d+\/stats$/) && method === "GET") {
    if (!user) return mockError("לא מחובר", 401);
    const userId = parseInt(url.split("/")[2]);
    if (!user.isAdmin && user.id !== userId) return mockError("אין הרשאה", 403);
    const stats = ls.getUserStats(userId);
    return mockResponse(stats);
  }

  if (url.match(/^\/api\/questions\/\d+\/stats$/) && method === "GET") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const questionId = parseInt(url.split("/")[2]);
    const stats = ls.getQuestionStats(questionId);
    return mockResponse(stats);
  }

  // Users management
  if (url === "/api/users" && method === "GET") {
    if (!user?.isSuperAdmin) return mockError("אין הרשאה", 403);
    const users = ls.getUsers().map((u) => { const { password: _, ...safe } = u; return safe; });
    return mockResponse(users);
  }

  if (url.match(/^\/api\/users\/\d+\/admin$/) && method === "PATCH") {
    if (!user?.isSuperAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/")[2]);
    const { isAdmin } = body as { isAdmin: boolean };
    const updated = ls.updateUserAdmin(id, isAdmin);
    const { password: _, ...safeUser } = updated;
    return mockResponse(safeUser);
  }

  if (url.match(/^\/api\/users\/\d+$/) && method === "DELETE") {
    if (!user?.isSuperAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/")[2]);
    ls.deleteUser(id);
    return mockResponse({}, 204);
  }

  if (url.match(/^\/api\/users\/\d+\/super-admin$/) && method === "PATCH") {
    const id = parseInt(url.split("/")[2]);
    const allUsers = ls.getUsers();
    const hasSuperAdmin = allUsers.some((u) => u.isSuperAdmin);
    if (hasSuperAdmin) return mockError("יש כבר מנהל ראשי", 403);
    const updated = ls.updateUserSuperAdmin(id);
    const { password: _, ...safeUser } = updated;
    return mockResponse(safeUser);
  }

  if (url === "/api/check-super-admin" && method === "GET") {
    const users = ls.getUsers();
    const superAdmin = users.find((u) => u.isSuperAdmin);
    if (superAdmin) {
      return mockResponse({ exists: true, username: superAdmin.username, message: "יש מנהל ראשי במערכת" });
    }
    return mockResponse({ exists: false, totalUsers: users.length, message: "אין מנהל ראשי במערכת" });
  }

  // Retry requests
  if (url === "/api/retry-requests" && method === "GET") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const requests = ls.getRetryRequests();
    return mockResponse(requests);
  }

  if (url === "/api/retry-requests" && method === "POST") {
    if (!user) return mockError("לא מחובר", 401);
    const { questionId } = body as { questionId: number };
    ls.createRetryRequest(user.id, questionId);
    return mockResponse({}, 201);
  }

  if (url.match(/^\/api\/retry-requests\/\d+\/approve$/) && method === "POST") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/")[3]);
    ls.approveRetryRequest(id);
    return mockResponse({}, 200);
  }

  // Shared quizzes
  if (url === "/api/shared-quizzes" && method === "GET") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const quizzes = ls.getAdminSharedQuizzes(user.id);
    return mockResponse(quizzes);
  }

  if (url === "/api/shared-quizzes" && method === "POST") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const { title, description } = body as { title: string; description?: string };
    const quiz = ls.createSharedQuiz(user.id, { title, description });
    return mockResponse(quiz);
  }

  if (url.match(/^\/api\/shared-quizzes\/\d+$/) && method === "DELETE") {
    if (!user?.isAdmin) return mockError("אין הרשאה", 403);
    const id = parseInt(url.split("/").pop()!);
    ls.deleteSharedQuiz(id);
    return mockResponse({}, 204);
  }

  if (url.match(/^\/api\/shared-quiz\/[^\/]+$/) && method === "GET") {
    const code = url.split("/").pop()!;
    const quiz = ls.getSharedQuiz(code);
    if (!quiz) return mockError("שאלה משותפת לא נמצאה", 404);
    return mockResponse(quiz);
  }

  return mockError("נתונה לא נמצא", 404);
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  return localStorageApi(method, url, data);
}

export const getQueryFn = (options: { on401: "returnNull" | "throw" }) => {
  const { on401 } = options;
  return async ({ queryKey }: { queryKey: readonly unknown[] }) => {
    const res = await localStorageApi("GET", queryKey[0] as string);

    if (on401 === "returnNull" && res.status === 401) {
      return null;
    }

    if (!res.ok) {
      const text = (await res.text()) || res.statusText;
      throw new Error(`${res.status}: ${text}`);
    }
    return await res.json();
  };
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
