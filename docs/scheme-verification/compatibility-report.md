# Scheme Data Compatibility Report

## Repository Audit

- Root package: npm workspaces currently contain only `frontend` and `backend`.
- Root package-lock: npm lockfile is present.
- Backend package: TypeScript ESM, `tsc`, Vitest, and ESLint.
- Frontend package: TypeScript ESM, Vite, Vitest, and React.
- Shared TypeScript base: strict mode, ES2022 target, JSON module resolution.
- Existing backend data: `backend/src/data/schemes.json` is cast to the backend `Scheme` type.
- Existing backend eligibility engine: supports `age`, `income`, `state`, `occupation`, `education`, `boolean`, `AND`, and `OR`.
- Existing frontend contract: optional fields, legacy names, and a limited verification status.

## Existing Scheme Contracts

The backend `Scheme` contract uses:

- `applicationUrl`
- `informationSources`
- `verification.sources`
- `status`
- `lastCheckedAt`
- `eligibility` as a nested `Condition`

The frontend `Scheme` contract uses the same legacy field names, but marks most fields optional. It also expects `verification.status`, `informationSources`, and `status`.

## Proposed Package Schema

The standalone package uses:

- `officialApplicationUrl`
- `officialApplicationUrlSourceId`
- `sources`
- `verification`
- `schemeStatus`
- `applicationWindow`
- `applicationAvailability`
- `eligibility` as a flat array of traceable rules

The package deliberately keeps source traceability and operational status separate. It also represents unavailable details with `null`, empty arrays, or `unknownFields`.

## Eligibility Operator Compatibility

The new schema supports:

- `equals`
- `not_equals`
- `greater_than`
- `greater_than_or_equal`
- `less_than`
- `less_than_or_equal`
- `in`
- `not_in`
- `between`
- `exists`

The existing backend engine can evaluate only:

- Age bounds
- Income bounds
- State membership
- Occupation membership
- Education membership
- Boolean field equality
- Nested `AND` / `OR`

The package's generic rules are not directly compatible with the existing `Condition` type. A future adapter should:

1. Map `age` rules to the existing `age` condition.
2. Map `annualIncome` rules to the existing `income` condition.
3. Map `state`, `occupation`, and `education` `in` rules to existing list conditions.
4. Map boolean `equals` rules to existing boolean conditions.
5. Treat all mandatory package rules as an `AND` group.
6. Explicitly decide how optional rules map to `OR` or are excluded.
7. Reject unsupported fields or operators instead of silently coercing them.

No backend eligibility-engine change was made because the assignment forbids modifying `backend/`.

## Integration Conflicts

- Field-name differences require an adapter (`applicationUrl` vs `officialApplicationUrl`; `status` vs `schemeStatus`).
- The new flat eligibility rules require conversion to existing nested `Condition` objects.
- The existing frontend contract does not expose `applicationWindow` or `applicationAvailability`.
- Existing API response types are shared contracts and were not changed.
- The root workspace does not include `packages/scheme-data`. Adding it to root npm workspaces would require changing a prohibited root file.

## Proposed Integration Changes

Anshul's backend should:

- Add a package import only after root workspace configuration is approved.
- Convert package records to the existing backend API shape.
- Convert eligibility rules to existing `Condition` objects with a supported adapter.
- Keep source and verification metadata in the API response.

Tanisha's frontend should:

- Continue consuming the existing API shape.
- Add optional fields only when the backend explicitly exposes them.
- Display `applicationWindow` and `applicationAvailability` separately from `schemeStatus`.
- Preserve the existing demo/needs-review behavior.

## Build and Test Commands

The package is standalone and defines:

- `npm run build --prefix packages/scheme-data`
- `npm run test --prefix packages/scheme-data`
- `npm run typecheck --prefix packages/scheme-data`

No root scripts or root workspace configuration were changed.

Executed results:

- Build: passed (`tsc -p tsconfig.json`)
- Typecheck: passed (`tsc -p tsconfig.json --noEmit`)
- Tests: passed (9 tests in 1 test file)
