# house rules for any agent working in this repo

- TypeScript, strict, ESM. Node 22.18 or newer runs `.ts` files directly (type stripping), so:
  - relative imports end in `.ts` (`import { x } from "./ledger.ts"`);
  - no `enum`, no `namespace`, no parameter properties; use `type` unions and plain classes;
  - type-only imports use `import type`.
- tests use vitest, live in `test/`, and are named `<module>.test.ts`.
- do exactly what the task card says. touch only the files the card lists. no new dependencies.
- no `any`. no `console.log` in `src/` except `src/crew.ts` and `src/cli/*.ts`.
- secrets come from environment variables only. never write a token, key or password into a file.
- no comments that restate the code. short comments only where the reason is not obvious.
- when you finish, run the acceptance commands from the card and report their output.
