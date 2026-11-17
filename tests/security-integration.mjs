import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import net from "node:net";
import pg from "pg";

const { Pool } = pg;
const root = process.cwd();
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error("Set TEST_DATABASE_URL to a dedicated test database before running security integration tests.");
}

const databaseName = decodeURIComponent(new URL(testDatabaseUrl).pathname.slice(1));
if (!/(?:^|[-_])test(?:$|[-_])/i.test(databaseName)) {
  throw new Error("TEST_DATABASE_URL must point to a dedicated database with 'test' in its name.");
}

const testPool = new Pool({ connectionString: testDatabaseUrl });
let appProcess;
let appLogs = "";
let schemaReady = false;
const testUsernames = [];

function runCommand(command, args, env, timeoutMs = 120_000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    const append = (chunk) => {
      output = `${output}${chunk}`.slice(-12_000);
    };
    child.stdout.on("data", append);
    child.stderr.on("data", append);

    const timeout = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`${command} timed out.\n${output}`));
    }, timeoutMs);

    child.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once("exit", (code) => {
      clearTimeout(timeout);
      if (code === 0) resolve(output);
      else reject(new Error(`${command} exited with code ${code}.\n${output.replaceAll(testDatabaseUrl, "[redacted test database URL]")}`));
    });
  });
}

async function getFreePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(baseUrl) {
  const deadline = Date.now() + 30_000;
  let lastError;
  while (Date.now() < deadline) {
    if (appProcess.exitCode !== null) {
      throw new Error(`Test server exited early.\n${appLogs}`);
    }
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) return;
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Test server did not become ready: ${lastError || appLogs}`);
}

async function api(baseUrl, path, { method = "GET", body, rawBody, cookie } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined && rawBody === undefined ? {} : { "content-type": "application/json" }),
      ...(cookie ? { cookie } : {}),
    },
    body: rawBody !== undefined ? rawBody : body === undefined ? undefined : JSON.stringify(body),
  });
  const text = response.status === 204 ? "" : await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return {
    status: response.status,
    data,
    cookie: response.headers.get("set-cookie")?.split(";")[0],
    requestId: response.headers.get("x-request-id"),
  };
}

async function stopServer() {
  if (!appProcess || appProcess.exitCode !== null) return;
  appProcess.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => appProcess.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 5_000)),
  ]);
  if (appProcess.exitCode === null) appProcess.kill("SIGKILL");
}

function startServer(baseUrl, port, bootstrapToken) {
  const childEnv = {
    ...process.env,
    DATABASE_URL: testDatabaseUrl,
    SESSION_SECRET: randomBytes(32).toString("hex"),
    NODE_ENV: "test",
    PORT: String(port),
  };
  if (bootstrapToken) childEnv.ADMIN_BOOTSTRAP_TOKEN = bootstrapToken;
  else delete childEnv.ADMIN_BOOTSTRAP_TOKEN;

  appProcess = spawn(`${root}/node_modules/.bin/tsx`, ["server/index.ts"], {
    cwd: root,
    env: childEnv,
    stdio: ["ignore", "pipe", "pipe"],
  });
  appProcess.stdout.on("data", (chunk) => { appLogs = `${appLogs}${chunk}`.slice(-12_000); });
  appProcess.stderr.on("data", (chunk) => { appLogs = `${appLogs}${chunk}`.slice(-12_000); });
  return waitForServer(baseUrl);
}

async function main() {
  const testPort = await getFreePort();
  const baseUrl = `http://127.0.0.1:${testPort}`;
  const drizzleKit = `${root}/node_modules/.bin/drizzle-kit`;
  const bootstrapToken = randomBytes(32).toString("hex");
  const suffix = randomBytes(6).toString("hex");
  const password = randomBytes(20).toString("base64url");

  await runCommand(drizzleKit, ["push"], {
    ...process.env,
    DATABASE_URL: testDatabaseUrl,
    NODE_ENV: "test",
  });
  schemaReady = true;

  await startServer(baseUrl, testPort);

  let checks = 0;
  const verify = (condition, message) => {
    assert.ok(condition, message);
    checks++;
  };

  const health = await api(baseUrl, "/api/health");
  verify(health.status === 200 && health.data?.ok === true, "The health endpoint should report app availability.");
  verify(/^[\da-f-]{36}$/i.test(health.requestId || ""), "API responses should include a request ID for safe troubleshooting.");
  const malformedJson = await api(baseUrl, "/api/login", {
    method: "POST",
    rawBody: '{"password":"must-not-leak",}',
  });
  verify(malformedJson.status === 400 && malformedJson.data?.message === "הבקשה אינה תקינה" && Boolean(malformedJson.requestId), "Malformed request errors must be generic and traceable without reflecting input.");
  const readiness = await api(baseUrl, "/api/ready");
  verify(readiness.status === 200 && readiness.data?.database === "ready", "Readiness should verify the database connection.");
  verify((await api(baseUrl, "/api/questions")).status === 401, "Unauthenticated users must not read questions.");
  const unavailableSetup = await api(baseUrl, "/api/setup-status");
  verify(unavailableSetup.status === 200 && unavailableSetup.data?.requiresAdminBootstrap && !unavailableSetup.data?.bootstrapConfigured, "An unset bootstrap secret must be reported safely.");

  const blockedUsername = `blocked-${suffix}`;
  testUsernames.push(blockedUsername);
  const blockedRegistration = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: blockedUsername, password, confirmPassword: password },
  });
  verify(blockedRegistration.status === 503, "The first account must not register when the bootstrap secret is unset.");

  await stopServer();
  appProcess = undefined;
  appLogs = "";
  await startServer(baseUrl, testPort, bootstrapToken);

  const setupStatus = await api(baseUrl, "/api/setup-status");
  verify(setupStatus.status === 200 && setupStatus.data?.requiresAdminBootstrap && setupStatus.data?.bootstrapConfigured, "The empty database should require a configured bootstrap token.");

  testUsernames.push(`admin-${suffix}`, `user-${suffix}`);
  const wrongBootstrapToken = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: testUsernames[0], password, confirmPassword: password, adminBootstrapToken: "incorrect-bootstrap-token" },
  });
  verify(wrongBootstrapToken.status === 403, "A wrong bootstrap token must not claim the initial admin account.");
  const adminRegistration = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: testUsernames[0], password, confirmPassword: password, adminBootstrapToken: bootstrapToken },
  });
  verify(adminRegistration.status === 201, "The first account should register successfully.");
  verify(adminRegistration.data?.isAdmin === true && adminRegistration.data?.isSuperAdmin === true, "The first account should receive the initial admin role.");
  verify(!Object.hasOwn(adminRegistration.data || {}, "password"), "Registration must not return a password hash.");
  verify(!Object.hasOwn(adminRegistration.data || {}, "adminBootstrapToken"), "Registration must not return the bootstrap token.");
  verify(Boolean(adminRegistration.cookie), "Registration should establish a session.");
  verify((await api(baseUrl, "/api/setup-status")).data?.requiresAdminBootstrap === false, "The bootstrap setup should close after the first account.");

  const admin = await api(baseUrl, "/api/user", { cookie: adminRegistration.cookie });
  verify(admin.status === 200 && !Object.hasOwn(admin.data || {}, "password"), "The current-user response must be safe.");

  const question = await api(baseUrl, "/api/questions", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: {
      question: "Integration test: 1 + 1?",
      options: ["1", "2", "3", "4"],
      correctAnswer: 2,
      imageUrl: null,
    },
  });
  verify(question.status === 201, "An admin should be able to create a valid question.");

  const adminQuestions = await api(baseUrl, "/api/questions", { cookie: adminRegistration.cookie });
  verify(adminQuestions.status === 200 && adminQuestions.data[0]?.correctAnswer === 2, "Admins may view the answer key.");

  const userRegistration = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: testUsernames[1], password, confirmPassword: password },
  });
  verify(userRegistration.status === 201 && userRegistration.data?.isAdmin === false, "Later accounts should receive regular-user permissions.");
  verify(Boolean(userRegistration.cookie), "Regular registration should establish a session.");

  const userQuestions = await api(baseUrl, "/api/questions", { cookie: userRegistration.cookie });
  verify(userQuestions.status === 200 && userQuestions.data.length === 1, "Signed-in users can load available questions.");
  verify(!Object.hasOwn(userQuestions.data[0], "correctAnswer"), "Regular users must not receive the answer key before answering.");
  verify((await api(baseUrl, "/api/users", { cookie: userRegistration.cookie })).status === 403, "Regular users must not list accounts.");
  verify((await api(baseUrl, "/api/questions", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: {},
  })).status === 403, "Regular users must not create questions.");
  verify((await api(baseUrl, `/api/questions/${question.data.id}`, {
    method: "PUT",
    cookie: userRegistration.cookie,
    body: { question: "Unauthorized edit" },
  })).status === 403, "Regular users must not edit admin questions.");

  const answer = await api(baseUrl, "/api/answers", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: { questionId: question.data.id, selectedAnswer: 1 },
  });
  verify(answer.status === 201 && answer.data?.isCorrect === true, "The server should calculate answer correctness.");
  verify(answer.data?.correctAnswer === 2, "The answer key may be returned after submission.");
  verify((await api(baseUrl, "/api/answers", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: { questionId: question.data.id, selectedAnswer: 0 },
  })).status === 409, "Duplicate answers must require an approved retry.");

  const retry = await api(baseUrl, "/api/retry-requests", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: { questionId: question.data.id },
  });
  verify(retry.status === 201, "A user can request a retry after answering.");
  const requests = await api(baseUrl, "/api/retry-requests", { cookie: adminRegistration.cookie });
  verify(requests.status === 200 && requests.data[0]?.status === "pending", "Admins can see pending retry requests.");
  verify((await api(baseUrl, `/api/retry-requests/${requests.data[0].id}/approve`, {
    method: "POST",
    cookie: adminRegistration.cookie,
  })).status === 200, "Admins can approve retry requests.");
  const userRetries = await api(baseUrl, "/api/user/retry-requests", { cookie: userRegistration.cookie });
  verify(userRetries.status === 200 && userRetries.data[0]?.status === "approved", "Users can see their approved retries.");

  const retryAnswer = await api(baseUrl, "/api/answers", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: { questionId: question.data.id, selectedAnswer: 0 },
  });
  verify(retryAnswer.status === 201 && retryAnswer.data?.isCorrect === false, "Approved retries are accepted and evaluated by the server.");

  const legacyPayload = {
    format: "trivia-legacy-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    answerIndexBase: "zero-based",
    users: [
      { id: 701, username: "legacy-member" },
      { id: 702, username: "legacy-unmapped" },
    ],
    questions: [{
      id: 801,
      question: "Legacy import: select option four",
      options: ["one", "two", "three", "four"],
      correctAnswer: 3,
    }],
    answers: [
      { userId: 701, questionId: 801, selectedAnswer: 3, answeredAt: new Date().toISOString() },
      { userId: 702, questionId: 801, selectedAnswer: 0, answeredAt: new Date().toISOString() },
    ],
    retryRequests: [
      { userId: 701, questionId: 801, status: "pending", createdAt: new Date().toISOString() },
      { userId: 701, questionId: 801, status: "approved", createdAt: new Date().toISOString() },
      { userId: 702, questionId: 801, status: "pending", createdAt: new Date().toISOString() },
    ],
    sharedQuizzes: [{
      id: 901,
      title: "Legacy shared quiz",
      description: "Imported safely",
      createdAt: new Date().toISOString(),
      expiresAt: null,
    }],
    userMappings: [
      { legacyUserId: 701, targetUserId: userRegistration.data.id },
      { legacyUserId: 702, targetUserId: null },
    ],
  };
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: userRegistration.cookie,
    body: legacyPayload,
  })).status === 403, "Regular accounts must not import legacy data.");
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    body: legacyPayload,
  })).status === 401, "Legacy import must require an authenticated account.");
  const invalidMapping = structuredClone(legacyPayload);
  invalidMapping.userMappings[0].targetUserId = 999999;
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: invalidMapping,
  })).status === 400, "Mappings to accounts that do not exist must be rejected.");
  const questionsAfterRejectedImport = await api(baseUrl, "/api/questions", { cookie: adminRegistration.cookie });
  verify(questionsAfterRejectedImport.data.length === 1, "A rejected import must leave no partial questions behind.");

  const imported = await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: legacyPayload,
  });
  verify(imported.status === 201, "A super-admin can import a valid legacy export.");
  verify(imported.data?.mappedUsers === 1 && imported.data?.questions === 1 && imported.data?.answers === 1, "Import must map only selected accounts and report imported counts.");
  verify(imported.data?.retryRequests === 1 && imported.data?.sharedQuizzes === 1, "Import must retain valid retry and share records.");
  verify(imported.data?.skippedAnswers === 1 && imported.data?.skippedRetryRequests === 2, "Import must report records skipped for unmapped or duplicate open requests.");
  const importedQuestions = await api(baseUrl, "/api/questions", { cookie: adminRegistration.cookie });
  const importedQuestion = importedQuestions.data.find((item) => item.question === "Legacy import: select option four");
  verify(importedQuestion?.correctAnswer === 4, "Zero-based legacy answer keys must convert to the server's one-based format.");
  const userQuestionList = await api(baseUrl, "/api/questions", { cookie: userRegistration.cookie });
  const importedQuestionForUser = userQuestionList.data.find((item) => item.id === importedQuestion?.id);
  verify(importedQuestionForUser && !Object.hasOwn(importedQuestionForUser, "correctAnswer"), "Imported answer keys must remain hidden from regular accounts.");
  const importedUserStats = await api(baseUrl, `/api/users/${userRegistration.data.id}/stats`, { cookie: adminRegistration.cookie });
  verify(importedUserStats.data?.totalAnswers === 3 && importedUserStats.data?.correctAnswers === 2, "Imported answer correctness must be recomputed server-side.");
  const importedRetryList = await api(baseUrl, "/api/retry-requests", { cookie: adminRegistration.cookie });
  verify(importedRetryList.data.some((request) => request.questionId === importedQuestion?.id && request.status === "pending"), "Mapped retry requests must point to the newly imported question.");
  const importedShares = await api(baseUrl, "/api/shared-quizzes", { cookie: adminRegistration.cookie });
  verify(importedShares.data.some((quiz) => quiz.title === "Legacy shared quiz" && quiz.code.length === 16), "Imported shared quizzes must receive new share codes.");
  const accountsAfterImport = await api(baseUrl, "/api/users", { cookie: adminRegistration.cookie });
  verify(accountsAfterImport.data.length === 2 && !accountsAfterImport.data.some((account) => account.username.startsWith("legacy-")), "Legacy passwords and accounts must never be imported.");
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: legacyPayload,
  })).status === 409, "The same legacy file must not be imported twice.");
  const injectedPassword = structuredClone(legacyPayload);
  injectedPassword.users[0].password = "legacy-plaintext-secret";
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: injectedPassword,
  })).status === 400, "The import format must reject embedded passwords and role flags.");
  const wrongAnswerBase = structuredClone(legacyPayload);
  wrongAnswerBase.answerIndexBase = "one-based";
  wrongAnswerBase.questions[0].correctAnswer = 0;
  verify((await api(baseUrl, "/api/admin/legacy-import", {
    method: "POST",
    cookie: adminRegistration.cookie,
    body: wrongAnswerBase,
  })).status === 400, "Legacy answer indices outside the chosen convention must be rejected.");

  const moderatorUsername = `moderator-${suffix}`;
  const moderatorPassword = randomBytes(20).toString("base64url");
  testUsernames.push(moderatorUsername);
  const moderatorRegistration = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: moderatorUsername, password: moderatorPassword, confirmPassword: moderatorPassword },
  });
  verify(moderatorRegistration.status === 201 && moderatorRegistration.data?.isAdmin === false, "New accounts must begin without admin permissions.");
  const promotedModerator = await api(baseUrl, `/api/users/${moderatorRegistration.data.id}/admin`, {
    method: "PATCH",
    cookie: adminRegistration.cookie,
    body: { isAdmin: true },
  });
  verify(promotedModerator.status === 200 && promotedModerator.data?.isAdmin === true && !Object.hasOwn(promotedModerator.data, "password"), "A super-admin can grant admin access without exposing credentials.");
  verify((await api(baseUrl, `/api/users/${userRegistration.data.id}/admin`, {
    method: "PATCH",
    cookie: moderatorRegistration.cookie,
    body: { isAdmin: true },
  })).status === 403, "An admin must not manage account roles.");
  verify((await api(baseUrl, `/api/users/${userRegistration.data.id}`, {
    method: "DELETE",
    cookie: moderatorRegistration.cookie,
  })).status === 403, "An admin must not delete user accounts.");

  const moderatorQuestion = await api(baseUrl, "/api/questions", {
    method: "POST",
    cookie: moderatorRegistration.cookie,
    body: {
      question: "Moderator-owned question",
      options: ["A", "B", "C", "D"],
      correctAnswer: 1,
    },
  });
  verify(moderatorQuestion.status === 201, "An admin can create a question in their own account.");
  const moderatorQuestionList = await api(baseUrl, "/api/questions", { cookie: moderatorRegistration.cookie });
  verify(moderatorQuestionList.data.length === 1 && moderatorQuestionList.data[0]?.id === moderatorQuestion.data.id, "Admins must see only questions they own.");
  verify((await api(baseUrl, `/api/questions/${question.data.id}`, {
    method: "PUT",
    cookie: moderatorRegistration.cookie,
    body: { question: "Attempted cross-owner edit", options: ["A", "B", "C", "D"], correctAnswer: 1 },
  })).status === 404, "Admins must not edit questions owned by another admin.");
  verify((await api(baseUrl, `/api/questions/${question.data.id}`, {
    method: "DELETE",
    cookie: moderatorRegistration.cookie,
  })).status === 404, "Admins must not delete questions owned by another admin.");
  verify((await api(baseUrl, `/api/questions/${question.data.id}/stats`, {
    cookie: moderatorRegistration.cookie,
  })).status === 403, "Admins must not see statistics for questions they do not own.");
  verify((await api(baseUrl, "/api/retry-requests", { cookie: moderatorRegistration.cookie })).data.length === 0, "Admins must see only retry requests for their own questions.");
  const importedOpenRetry = importedRetryList.data.find((request) => request.questionId === importedQuestion?.id);
  verify(Boolean(importedOpenRetry), "The imported open retry request should be available to verify owner checks.");
  verify((await api(baseUrl, `/api/retry-requests/${importedOpenRetry.id}/approve`, {
    method: "POST",
    cookie: moderatorRegistration.cookie,
  })).status === 400, "Admins must not approve retry requests for questions owned by another admin.");

  const moderatorShare = await api(baseUrl, "/api/shared-quizzes", {
    method: "POST",
    cookie: moderatorRegistration.cookie,
    body: { title: "Moderator share", description: "Owned by moderator" },
  });
  verify(moderatorShare.status === 201, "Admins can create shared quizzes.");
  const moderatorShares = await api(baseUrl, "/api/shared-quizzes", { cookie: moderatorRegistration.cookie });
  verify(moderatorShares.data.length === 1 && moderatorShares.data[0]?.id === moderatorShare.data.id, "Admins must see only shared quizzes they own.");
  verify((await api(baseUrl, `/api/shared-quiz/${moderatorShare.data.code}`, { cookie: moderatorRegistration.cookie })).status === 200, "New shared-quiz links should be publicly readable.");
  verify((await api(baseUrl, "/api/shared-quizzes", { cookie: adminRegistration.cookie })).data.length === 2, "Super-admins can view shares owned by all admins.");

  const wrongPassword = await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password: `${password}-wrong` },
  });
  verify(wrongPassword.status === 401, "Invalid credentials must not create a session.");
  const wrongPasswordChange = await api(baseUrl, "/api/user/settings", {
    method: "PATCH",
    cookie: userRegistration.cookie,
    body: { currentPassword: `${password}-wrong`, newPassword: randomBytes(20).toString("base64url") },
  });
  verify(wrongPasswordChange.status === 400, "Users must verify their current password before changing it.");
  const changedPassword = randomBytes(20).toString("base64url");
  const passwordChange = await api(baseUrl, "/api/user/settings", {
    method: "PATCH",
    cookie: userRegistration.cookie,
    body: { currentPassword: password, newPassword: changedPassword },
  });
  verify(passwordChange.status === 200 && !Object.hasOwn(passwordChange.data || {}, "password"), "Users can change passwords without exposing password hashes.");
  verify((await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password },
  })).status === 401, "The old password must stop working after a change.");
  const login = await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password: changedPassword },
  });
  verify(login.status === 200 && Boolean(login.cookie), "Valid credentials should establish a session.");
  verify((await api(baseUrl, "/api/logout", { method: "POST", cookie: login.cookie })).status === 200, "A user can end their session.");
  verify((await api(baseUrl, "/api/questions", { cookie: login.cookie })).status === 401, "A logged-out session must no longer access protected data.");

  const invalidLogins = [];
  for (let attempt = 0; attempt < 17; attempt++) {
    invalidLogins.push(await api(baseUrl, "/api/login", {
      method: "POST",
      body: { username: testUsernames[1], password: `invalid-${attempt}-${password}` },
    }));
  }
  verify(invalidLogins.every((result) => result.status === 401), "Invalid login attempts should fail before the rate limit is reached.");
  const limitedLogin = await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password: "another-invalid-password" },
  });
  verify(limitedLogin.status === 429 && Boolean(limitedLogin.requestId), "Repeated login failures must be throttled and traceable.");

  const invalidRegistrations = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    invalidRegistrations.push(await api(baseUrl, "/api/register", {
      method: "POST",
      body: { username: "x", password, confirmPassword: password },
    }));
  }
  verify(invalidRegistrations.every((result) => result.status === 400), "Invalid registration data should be rejected before the rate limit is reached.");
  const limitedRegistration = await api(baseUrl, "/api/register", {
    method: "POST",
    body: { username: `rate-limit-${suffix}`, password, confirmPassword: password },
  });
  verify(limitedRegistration.status === 429 && Boolean(limitedRegistration.requestId), "Repeated registrations must be throttled and traceable.");

  console.log(`Security integration tests passed (${checks} assertions).`);
}

try {
  await main();
} finally {
  await stopServer();
  if (schemaReady && testUsernames.length) {
    const { rows } = await testPool.query(
      "SELECT id FROM users WHERE username = ANY($1::text[])",
      [testUsernames],
    );
    const userIds = rows.map((row) => String(row.id));
    if (userIds.length) {
      await testPool.query(
        "DELETE FROM user_sessions WHERE sess #>> '{passport,user}' = ANY($1::text[])",
        [userIds],
      );
      await testPool.query(
        "DELETE FROM users WHERE username = ANY($1::text[])",
        [testUsernames],
      );
    }
  }
  await testPool.end();
}
