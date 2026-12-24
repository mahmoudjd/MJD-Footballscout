import http from "node:http";
import { duplexPair } from "node:stream";
import type { Express } from "express";

/** Sends a real HTTP request to the app through an in-memory connection, without opening a port. */
export function testRequest(
  app: Express,
  method: string,
  path: string,
  { body, headers = {} }: { body?: unknown; headers?: Record<string, string> } = {},
) {
  const [client, server] = duplexPair();
  http.createServer(app).emit("connection", server);
  const payload = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);

  return new Promise<{ status: number; body: any }>((resolve, reject) => {
    const request = http.request(
      {
        method,
        path,
        createConnection: () => client as never,
        headers: {
          ...(payload === undefined
            ? {}
            : { "content-type": "application/json", "content-length": Buffer.byteLength(payload) }),
          ...headers,
        },
      },
      (response) => {
        let text = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (text += chunk));
        response.on("end", () => {
          const isJson = response.headers["content-type"]?.includes("application/json");
          resolve({ status: response.statusCode!, body: isJson ? JSON.parse(text) : text });
        });
      },
    );
    request.on("error", reject);
    request.end(payload);
  });
}
