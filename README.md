# Payoff: A Pro Wrestling Promotion Sim — M1a headless engine

Deterministic, headless TypeScript simulation of a 1950s wrestling territory.
Source documents are in `/design`, in order of precedence: `m1a-overrides.md` (the designer's
confirmed rulings), formula spec v0.3 (behavior), build brief v1.1 (implementation), design doc v0.9 (intent).
Status: **build steps 0–7 complete** (scaffold, core, one complete week with the ledger, world generation, relationships, the match, the economy, ratings over time).

```
pnpm install
pnpm check       # typecheck, lint, tests, generated-docs freshness check
pnpm smoke       # step-1 smoke test with its log output
pnpm gen:docs    # regenerate docs/REGISTRY.md and packages/constants/constants.md
```

- `packages/engine` — pure simulation (no I/O, no host clock or randomness; enforced by tsconfig and ESLint)
- `packages/constants` — `constants.json` (the only place tunable values live), schema, validation, hash
- `packages/cli` — all file I/O (currently the docs generator)
- `packages/harness` — multi-seed harness (step 13)
- `docs/DECISIONS.md` — every resolved ambiguity; *Needs designer decision* first
- `docs/REGISTRY.md` — generated list of every formula
