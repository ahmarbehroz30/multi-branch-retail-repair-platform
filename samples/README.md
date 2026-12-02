# Code samples

Two files from the private project, shown as examples of the engineering style.

| File | What it shows |
|---|---|
| `attendanceQueueCore.ts` | Offline queue rules as pure functions: ordering, owner check, error classification, idempotent event ids. No framework imports. |
| `attendanceQueueCore.test.ts` | How those rules are tested with the Node test runner. |

Run the tests (Node 22+):

```bash
node --test --experimental-strip-types samples/attendanceQueueCore.test.ts
```
