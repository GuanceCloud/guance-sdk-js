import assert from "node:assert/strict";
import { createServer } from "node:http";
import { Client, ApiError } from "../dist/index.js";

const captured = {};

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  captured.path = url.pathname;
  captured.query = Object.fromEntries(url.searchParams.entries());
  captured.apiKey = req.headers["df-api-key"];

  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });
  req.on("end", () => {
    captured.body = body ? JSON.parse(body) : undefined;
    let payload;
    if (url.searchParams.get("fail") === "1") {
      res.statusCode = 400;
      payload = {
        code: 400,
        content: null,
        errorCode: "BadRequest",
        message: "bad request",
        success: false,
        traceId: "TRACE-error",
      };
    } else if (url.pathname === "/api/v1/df/query_data_v1") {
      payload = {
        code: 200,
        content: {
          data: [
            {
              cost: "1ms",
              complete: true,
              series: [{ columns: ["time", "avg"], values: [[1, 2.5]] }],
            },
          ],
        },
        errorCode: "",
        message: "",
        success: true,
        traceId: "TRACE-query",
      };
    } else {
      payload = {
        code: 200,
        content: { ok: true },
        errorCode: "",
        message: "",
        success: true,
        traceId: "TRACE-test",
      };
    }
    const text = JSON.stringify(payload);
    res.setHeader("content-type", "application/json");
    res.setHeader("content-length", String(Buffer.byteLength(text)));
    res.end(text);
  });
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

try {
  const { port } = server.address();
  const client = new Client({
    apiKey: "test-ak",
    baseUrl: `http://127.0.0.1:${port}`,
  });

  const list = await client.board.list({ query: { pageIndex: 1, pageSize: 10 } });
  assert.equal(captured.path, "/api/v1/dashboards/list");
  assert.equal(captured.query.pageIndex, "1");
  assert.equal(captured.query.pageSize, "10");
  assert.equal(captured.apiKey, "test-ak");
  assert.equal(list.traceId, "TRACE-test");

  const query = await client.queryData.queryDataV1({ body: { queries: [] } });
  assert.equal(captured.path, "/api/v1/df/query_data_v1");
  assert.deepEqual(captured.body, { queries: [] });
  assert.equal(query.content.data[0].cost, "1ms");
  assert.deepEqual(query.content.data[0].series[0].columns, ["time", "avg"]);

  await assert.rejects(
    () => client.board.list({ query: { fail: 1 } }),
    (error) => error instanceof ApiError && error.status === 400 && error.errorCode === "BadRequest",
  );
} finally {
  await new Promise((resolve) => server.close(resolve));
}
