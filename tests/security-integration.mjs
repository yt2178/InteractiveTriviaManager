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

async function api(baseUrl, path, { method = "GET", body, cookie } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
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

async function main() {
  const testPort = await getFreePort();
  const baseUrl = `http://127.0.0.1:${testPort}`;
  const drizzleKit = `${root}/node_modules/.bin/drizzle-kit`;
  const bootstrapToken = randomBytes(32).toString("hex");

  await runCommand(drizzleKit, ["push"], {
    ...process.env,
    DATABASE_URL: testDatabaseUrl,
    NODE_ENV: "test",
  });
  schemaReady = true;

  appProcess = spawn(`${root}/node_modules/.bin/tsx`, ["server/index.ts"], {
    cwd: root,
    env: {
      ...process.env,
      DATABASE_URL: testDatabaseUrl,
      SESSION_SECRET: randomBytes(32).toString("hex"),
      ADMIN_BOOTSTRAP_TOKEN: bootstrapToken,
      NODE_ENV: "test",
      PORT: String(testPort),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  appProcess.stdout.on("data", (chunk) => { appLogs = `${appLogs}${chunk}`.slice(-12_000); });
  appProcess.stderr.on("data", (chunk) => { appLogs = `${appLogs}${chunk}`.slice(-12_000); });
  await waitForServer(baseUrl);

  let checks = 0;
  const verify = (condition, message) => {
    assert.ok(condition, message);
    checks++;
  };

  verify((await api(baseUrl, "/api/questions")).status === 401, "Unauthenticated users must not read questions.");
  const setupStatus = await api(baseUrl, "/api/setup-status");
  verify(setupStatus.status === 200 && setupStatus.data?.requiresAdminBootstrap && setupStatus.data?.bootstrapConfigured, "The empty database should require a configured bootstrap token.");

  const suffix = randomBytes(6).toString("hex");
  const password = randomBytes(20).toString("base64url");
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

  const wrongPassword = await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password: `${password}-wrong` },
  });
  verify(wrongPassword.status === 401, "Invalid credentials must not create a session.");
  const login = await api(baseUrl, "/api/login", {
    method: "POST",
    body: { username: testUsernames[1], password },
  });
  verify(login.status === 200 && Boolean(login.cookie), "Valid credentials should establish a session.");
  verify((await api(baseUrl, "/api/logout", { method: "POST", cookie: login.cookie })).status === 200, "A user can end their session.");
  verify((await api(baseUrl, "/api/questions", { cookie: login.cookie })).status === 401, "A logged-out session must no longer access protected data.");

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
