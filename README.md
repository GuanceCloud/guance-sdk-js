# @guance/openapi-sdk

Node.js 18+ / TypeScript SDK for Guance OpenAPI. The generated client groups public endpoints by module and automatically handles `DF-API-KEY`, query/body/path encoding, response envelopes, and `ApiError`.

## Build locally

```bash
python3 tools/openapi_sdk/generate.py --source-root /Users/livesite/Desktop/front/cloudcare-forethought-backend --target js
cd ../guance-sdk-js
node test/smoke.mjs
```

## Create a client

```ts
import { Client, ApiError } from "@guance/openapi-sdk";

const client = new Client({
  apiKey: "YOUR_DF_API_KEY",
  baseUrl: "https://openapi.guance.com",
  timeoutMs: 30_000,
  headers: { "X-Source": "internal-tool" },
});
```

`DF-API-KEY` is added automatically. Business calls normally only pass `path`, `query`, `body`, and optional extra `headers`.

## List data

```ts
const response = await client.board.list({ query: { pageIndex: 1, pageSize: 10 } });
console.log(response.content);
console.log(response.traceId);
```

## Path parameters

```ts
const response = await client.board.get({
  path: { dashboard_uuid: "dsbd_xxxx32" },
});
```

## POST body

```ts
const response = await client.workspace.modify({
  body: { name: "demo workspace" },
});
```

## Query data with a typed content model

```ts
const response = await client.queryData.queryDataV1({
  body: {
    queries: [
      {
        qtype: "dql",
        query: {
          q: "M::`cpu`:(avg(`usage_idle`))",
          timeRange: [1708911106000, 1708912906999],
          interval: 10,
          maxPointCount: 720,
          tz: "Asia/Shanghai",
        },
      },
    ],
    fieldTagDescNeeded: false,
  },
});

for (const item of response.content?.data ?? []) {
  for (const series of item.series ?? []) {
    for (const row of series.values ?? []) {
      console.log(Object.fromEntries((series.columns ?? []).map((name, index) => [name, row[index]])));
    }
  }
}
```

`queryDataV1`, `queryData`, and `queryDataAsynchronous` return `ApiResponseEnvelope<QueryDataContent>`. Other operations return `ApiResponseEnvelope<unknown>` until a typed content model is added.

## Error handling

```ts
try {
  await client.board.list({ query: { pageIndex: 1, pageSize: 10 } });
} catch (error) {
  if (error instanceof ApiError) {
    console.log(error.status, error.errorCode, error.traceId);
    console.log(error.envelope);
  }
}
```
