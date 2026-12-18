# 001 scaffold

Create the project skeleton. Write each file below with exactly this content. Create no other files.

## files allowed
- package.json
- tsconfig.json
- vitest.config.ts
- .gitignore
- sonar-project.properties
- src/version.ts
- test/version.test.ts

## package.json
```json
{
  "name": "nightkitchen",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": { "node": ">=22.18.0" },
  "scripts": {
    "test": "vitest run",
    "test:cov": "vitest run --coverage",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@future-agi/omega-core": "1.5.0"
  },
  "devDependencies": {
    "@types/node": "^22.18.0",
    "@vitest/coverage-v8": "^3.2.4",
    "typescript": "^5.9.3",
    "vitest": "^3.2.4"
  }
}
```

## tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src", "test", "vitest.config.ts"]
}
```

## vitest.config.ts
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/crew.ts", "src/cli/**"],
      reporter: ["text", "lcov"]
    }
  }
});
```

## .gitignore
```
node_modules/
coverage/
state/
worktrees/
*.log
.env
```

## sonar-project.properties
```
sonar.projectKey=arun0786-co_nightkitchen
sonar.organization=arun0786-co
sonar.sources=src
sonar.tests=test
sonar.javascript.lcov.reportPaths=coverage/lcov.info
sonar.coverage.exclusions=src/crew.ts,src/cli/**
```

## src/version.ts
```ts
export const VERSION = "0.1.0";
```

## test/version.test.ts
```ts
import { describe, expect, it } from "vitest";
import { VERSION } from "../src/version.ts";

describe("version", () => {
  it("is semver", () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
```

## do not
- do not run npm install; the operator does it.
- do not create a README or any file not listed.

## acceptance
Report done when the files exist with exactly this content. The operator then runs:
- `npm install`
- `npx tsc --noEmit` exits 0
- `npx vitest run` shows 1 passed
