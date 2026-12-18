# 011 npm scripts

Add the commands the README documents. Replace package.json with exactly this content. Create no
other files and change nothing else.

## files allowed
- package.json

## package.json
```json
{
  "name": "nightkitchen",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": {
    "node": ">=22.18.0"
  },
  "scripts": {
    "test": "vitest run",
    "test:cov": "vitest run --coverage",
    "typecheck": "tsc --noEmit",
    "crew": "node src/crew.ts",
    "night": "zsh scripts/night.sh",
    "plugtest": "zsh scripts/plugtest.sh",
    "baseline": "node src/cli/baseline.ts",
    "report": "node src/cli/report.ts",
    "audit": "node src/cli/audit.ts"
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

## do not
- do not run npm install. do not change dependencies.

## acceptance
- `npm run typecheck` exits 0
