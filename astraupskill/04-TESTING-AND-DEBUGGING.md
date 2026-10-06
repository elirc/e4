# Test the real service without installing anything

## Run it

```
node --experimental-vm-modules --test tests/runtime-newsletter-state.test.mjs
```

Expected on a fresh clone with no `node_modules`: `# tests 4`, `# pass 4`. The flag is required because the loader uses `vm.SourceTextModule`, which Node only exposes behind `--experimental-vm-modules`. You will see an `ExperimentalWarning`; it is harmless.

`npm test` is a different suite: Vitest runs `tests/domain-rules.test.ts` (7 tests over pure helpers) and needs `npm install`. It does not pick up the `.mjs` file (`vitest.config.ts:6`).

## How the loader works

`tests/helpers/load-typescript.mjs` (56 lines) is worth reading in full:

1. **Strip, don't compile** (`:38`). `stripTypeScriptTypes(source, { mode: 'transform' })` removes annotations and `import type` lines. The executed bytes are the production source minus types.
2. **Own realm** (`:10`). Modules run in a fresh `vm` context with only `console`, `Buffer`, `URL`, timers and whatever you pass as `globals`.
3. **Explicit boundaries** (`:44-50`). The linker resolves, in order: a stub you supplied for that exact specifier; one of three allowed built-ins (`node:crypto`, `node:util`, `node:buffer`); `@/` paths under `src/`; relative paths. Anything else throws `Unstubbed external dependency: <name>`.
4. **Sandboxed to the repo** (`:35-36`). Sources outside `root` are refused.

So the runtime test (`tests/runtime-newsletter-state.test.mjs:10-15`) stubs `@/lib/db`, `@/lib/env` (`isDatabaseConfigured: false` forces the dev branch), `@/server/auth/service`, `@/server/audit/service`, `@/server/dev-store` and `@/server/queues`. It does **not** stub `@/server/newsletters/idempotency`, so the real dedupe-key function runs.

## The fixture

`harness(status, failure)` (`:7-17`) builds a fresh store per call: one newsletter with the given status and two subscribers, one of them `' A@example.test '` with spaces and capitals so the key normalization is visible. The queue stub records each job and throws `failure` if one was given. Every test gets its own harness, so no test can leak state into another.

Two subscribers, not zero, is deliberate. With an empty list a broken retry would enqueue zero jobs and an assertion like "no new jobs" would pass vacuously.

## Debugging the loader

| Symptom | Cause | Fix |
|---|---|---|
| `Unstubbed external dependency: slugify` | the module (or something it imports) needs an npm package | add a stub with the exports the code uses, e.g. `slugify: { default: fn }` |
| `Cannot resolve test source` | a `@/` path or relative import has no `.ts`/`.js`/`index.ts` match | check the spelling against `git ls-files src` |
| `assert.deepEqual` fails on identical-looking objects | the object came from the VM realm, so its prototype is a different `Object` | compare `JSON.parse(JSON.stringify(x))`, as the existing test does at `:21-22` |
| `ExperimentalWarning: VM Modules` | expected | ignore |
| A stub is never called | the code took the other storage branch | check the `@/lib/env` stub sets `isDatabaseConfigured: false` |

When a test fails on counts, print `h.calls` and `h.data` before the failing assertion. Debug status before side effects: a test that starts from `queued` can never prove anything about a first queue.

## Source excerpt

From [tests/runtime-newsletter-state.test.mjs](../tests/runtime-newsletter-state.test.mjs) (lines 31-35).

```js
test('queue failure propagates and exposes existing queued-before-await recovery limitation',async()=>{
 const error=new Error('queue unavailable');const h=await harness('draft',error);
 await assert.rejects(h.queue,e=>e===error);assert.equal(h.data.newsletters[0].status,'queued');assert.equal(h.calls.jobs.length,2);assert.equal(h.calls.audits.length,0);
 await assert.rejects(h.queue,/Only draft newsletters/);assert.equal(h.calls.jobs.length,2);
});
```

The stub throws on the *first* job, yet two jobs are recorded: `Promise.all` starts every call before any of them settles. The test asserts the limitation honestly instead of asserting a rollback the service does not implement.

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
