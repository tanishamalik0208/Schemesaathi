# Scheme Data Compatibility Report

## Repository Audit

- Root package: npm workspaces contain only `frontend` and `backend`.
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

The frontend `Scheme` contract uses the same legacy field names, but marks most fields optional.

## Package Schema

The package intentionally mirrors the backend `Condition` union:

- `age`
- `income`
- `state`
- `occupation`
- `education`
- `boolean`
- `AND`
- `OR`

Package-local additions are:

- `sourceIds` on every condition
- `id`, `publisher`, and `supportedClaims` on sources
- `officialApplicationUrlSourceId`
- `applicationWindow`
- `applicationAvailability`
- `unknownFields`

These additions support traceability and operational-status separation without changing the backend condition model.

## Eligibility Compatibility

The package condition model is directly compatible with the existing backend engine for:

- Age bounds
- Income bounds
- State membership
- Occupation membership
- Education membership
- Boolean field equality
- Nested `AND` / `OR`

The package uses `sourceIds` to trace each condition. Existing backend conditions do not contain source IDs, so an adapter should remove package-only traceability fields when converting to the backend contract.

Manual review remains explicit:

- `manualChecks` records conditions that the current engine cannot evaluate.
- `evaluationMode: manual_review_required` prevents partial automated matches from being presented as confirmed eligibility.

## Integration Conflicts

- Field-name differences remain (`applicationUrl` vs `officialApplicationUrl`; `status` vs `schemeStatus`).
- The existing frontend contract does not expose `applicationWindow` or `applicationAvailability`.
- Existing API response types are shared contracts and were not changed.
- The root workspace does not include `packages/scheme-data`. Adding it to root npm workspaces would require changing a prohibited root file.

## Proposed Integration Changes

Anshul's backend should:

- Add a package import only after root workspace configuration is approved.
- Convert package records to the existing backend API shape.
- Keep `Condition` structure unchanged.
- Remove package-only `sourceIds` from backend conditions, or add a separate source map.
- Preserve `manualChecks` and `evaluationMode`.

Tanisha's frontend should:

- Continue consuming the existing API shape.
- Add optional fields only when the backend explicitly exposes them.
- Display `applicationWindow` and `applicationAvailability` separately from `schemeStatus`.
- Preserve existing demo/needs-review behavior.

## Validation

The package validates:

- Required fields
- Unique scheme IDs
- Unique source IDs
- Valid verification status
- Valid source URLs and dates
- Specific supported claims
- Valid eligibility condition structures
- Resolvable condition source references
- Valid scheme status
- Valid application-window and availability statuses
- Official source presence for verified records
- Dataset-wide unique source IDs
- Broken internal references
- Duplicate records

## Source Verification Follow-up

- PM-USP source URLs were replaced with live official National Scholarship Portal FAQ and guideline PDFs.
- PM YASASVI Post-Matric and Top Class are marked `needs_review` because the relevant Ministry URLs returned server errors during the current check.
- Source publishers and supported claims now identify the actual publisher and specific evidence for each source.
- Official application URL references point to sources that support the application/listing route.

## Executed Results

- Build: passed (`tsc -p tsconfig.json`)
- Typecheck: passed (`tsc -p tsconfig.json --noEmit`)
- Tests: passed (13 tests in 1 test file)

No root scripts or root workspace configuration were changed.
