import { QueryClient } from "@tanstack/react-query";

function buildQueryUrl(queryKey: readonly unknown[]): string {
  const first = queryKey[0];
  if (typeof first !== "string") throw new Error("נתיב הבקשה אינו תקין");

  if (first === "/api/users" && typeof queryKey[1] === "number" && queryKey[2] === "stats") {
    return `/api/users/${queryKey[1]}/stats`;
  }
  return first;
}

async function responseError(response: Response): Promise<Error> {
  const contentType = response.headers.get("content-type") || "";
  let message = response.statusText || "הבקשה נכשלה";
  try {
    if (contentType.includes("application/json")) {
      const body = await response.json();
      message = typeof body?.message === "string" ? body.message : message;
    } else {
      const body = await response.text();
      if (body) message = body;
    }
  } catch {
    // Keep the HTTP status as the fallback when the response body is empty.
  }
  return new Error(`${response.status}: ${message}`);
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown,
): Promise<Response> {
  const response = await fetch(url, {
    method,
    credentials: "include",
    headers: data === undefined ? undefined : { "Content-Type": "application/json" },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) throw await responseError(response);
  return response;
}

export const getQueryFn = (options: { on401: "returnNull" | "throw" }) => {
  return async ({ queryKey }: { queryKey: readonly unknown[] }) => {
    const response = await fetch(buildQueryUrl(queryKey), { credentials: "include" });
    if (options.on401 === "returnNull" && response.status === 401) return null;
    if (!response.ok) throw await responseError(response);
    if (response.status === 204) return null;
    return response.json();
  };
};

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
