import assert from "node:assert/strict";
import { buildLegacyExportData } from "../client/src/lib/legacy-export";

const legacyData = new Map<string, string>([
  ["trivia_users", JSON.stringify([
    { id: 7, username: "old-user", password: "plain-text-password", isAdmin: true, isSuperAdmin: true },
  ])],
  ["trivia_questions", JSON.stringify([
    {
      id: 11,
      adminId: 7,
      question: "Which answer is correct?",
      imageUrl: null,
      options: ["A", "B", "C", "D"],
      correctAnswer: 3,
    },
  ])],
  ["trivia_answers", JSON.stringify([
    {
      id: 19,
      userId: 7,
      questionId: 11,
      selectedAnswer: 3,
      isCorrect: true,
      answeredAt: "2025-01-02T03:04:05.000Z",
    },
  ])],
  ["trivia_retryRequests", JSON.stringify([
    { id: 21, userId: 7, questionId: 11, status: "pending", createdAt: "2025-01-02T03:04:05.000Z" },
  ])],
  ["trivia_sharedQuizzes", JSON.stringify([
    {
      id: 27,
      code: "OLD-CODE",
      adminId: 7,
      title: "Old share",
      description: null,
      createdAt: "2025-01-02T03:04:05.000Z",
      expiresAt: null,
    },
  ])],
]);

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => legacyData.get(key) ?? null,
  },
});

const exported = buildLegacyExportData("zero-based");
const serialized = JSON.stringify(exported);
assert.deepEqual(exported.users, [{ id: 7, username: "old-user" }]);
assert.equal(exported.answerIndexBase, "zero-based");
assert.equal(exported.questions[0].correctAnswer, 3);
assert.equal(exported.answers[0].selectedAnswer, 3);
assert.equal(Object.hasOwn(exported.answers[0], "isCorrect"), false);
assert.equal(serialized.includes("plain-text-password"), false);
assert.equal(serialized.includes("isSuperAdmin"), false);
assert.equal(serialized.includes("isAdmin"), false);
assert.equal(serialized.includes("OLD-CODE"), false);

legacyData.set("trivia_users", "{invalid");
assert.throws(() => buildLegacyExportData("zero-based"), /JSON תקין/);
legacyData.set("trivia_users", JSON.stringify([{ id: 7, username: "old-user", password: "secret" }]));
legacyData.set("trivia_questions", JSON.stringify([{ id: 11, question: "Bad index", options: ["A", "B", "C", "D"], correctAnswer: 0 }]));
assert.throws(() => buildLegacyExportData("one-based"), /שיטת הספירה/);

console.log("Legacy export tests passed (11 assertions).");
