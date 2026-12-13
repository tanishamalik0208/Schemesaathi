# SchemeSaathi backend

The backend is an Express REST API written in TypeScript. Scheme records are read from the local JSON dataset through a replaceable repository interface. Eligibility decisions are calculated by the existing deterministic eligibility engine; the API does not store user profiles.

## Setup

Requirements: Node.js 20 or newer and npm.

From this directory, install dependencies:

```powershell
npm install
```

Run the development server (default port `4000`):

```powershell
npm run dev
```

Build and start the production server:

```powershell
npm run build
npm start
```

Run validation commands:

```powershell
npm test
npm run typecheck
npm run lint
```

## Endpoints

Successful responses use `{ "success": true, "data": ... }`, except for health, which returns its specified message. Errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`; `details` is included for validation errors and missing scheme IDs when useful.

### `GET /api/health`

Returns HTTP 200:

```json
{ "success": true, "message": "SchemeSaathi backend is running" }
```

### `GET /api/schemes`

Returns an array of matching scheme records. Supported query parameters:

| Parameter | Meaning |
|---|---|
| `search` | Case-insensitive match across scheme data, including name, description, department, category, and eligibility details. |
| `category` | Exact category match; `All` disables the filter. |
| `state` | Match listed geographic eligibility coverage; `All` disables the filter. `location` remains supported as an alias for existing clients. |
| `status` | Verification label: `verified`, `needs_review`, or `demo`; `All` disables the filter. |
| `page` | One-based page number. |
| `limit` | Page size from 1 through 100. Defaults to 10 when pagination is requested. |

Pagination is applied when either `page` or `limit` is present. The response retains the scheme array in `data` and adds `meta.pagination`:

```json
{
  "success": true,
  "data": [],
  "meta": { "pagination": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 } }
}
```

Example: `GET /api/schemes?search=education&category=Education&state=Delhi&page=1&limit=10`.

### `GET /api/schemes/:id`

Returns the matching scheme in `data`. A malformed ID returns HTTP 400; a valid but unknown ID returns HTTP 404.

### `GET /api/schemes/categories`

Returns `["All", ...]` with categories available in the repository.

### `POST /api/eligibility/evaluate`

Accepts a profile and, optionally, one scheme ID:

```json
{
  "schemeId": "example-scheme",
  "profile": { "age": 20, "state": "Delhi", "occupation": "student" }
}
```

With `schemeId`, `data` includes scheme identity, category, verification label, and the eligibility engine result. Without it, `data` is a list of results for schemes not labeled `demo`. The result includes the overall `MATCH`, `UNKNOWN`, or `FAIL` outcome, individual conditions and explanations, and `missingFields`. Missing profile facts remain `UNKNOWN`; the API does not infer them.

### `POST /api/schemes/compare`

Accepts exactly two or three distinct IDs. Both `ids` (existing client contract) and `schemeIds` are supported:

```json
{ "ids": ["example-scheme-a", "example-scheme-b"] }
```

The response `data` is the corresponding scheme records in request order. Invalid counts or duplicate IDs return HTTP 400; if any validly formatted ID does not exist, the API returns HTTP 404 and lists missing IDs in `error.details`.

### `POST /api/profile/extract`

The existing local rule-based profile extraction endpoint remains available. It accepts `{ "text": "..." }`.

## Validation and errors

Invalid query parameters, IDs, profiles, or comparison requests return HTTP 400 with a consistent error envelope, for example:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "path": ["page"], "message": "Number must be greater than 0", "code": "too_small" }]
  }
}
```

Not-found resources return HTTP 404. Malformed JSON returns HTTP 400, oversized request bodies return HTTP 413, rate limiting returns HTTP 429, and unexpected errors return a generic HTTP 500 response without stack traces or internal paths.

## Scheme repository

`SchemeRepository` in `src/repositories/schemeRepository.ts` defines four data-access operations:

- `getAll()` returns all records.
- `findById(id)` retrieves one record.
- `searchAndFilter(filters)` applies supported search and filter criteria.
- `findByIds(ids)` returns matching records in requested order.

`JsonSchemeRepository` implements this interface using `src/data/schemes.json`. The API services depend on the interface, and `createApp(repository?)` accepts an implementation for tests or future replacement. When Utkarsh's scheme-data package is available, implement this interface as an adapter around its documented API and pass that adapter to `createApp`; no package API is assumed, and the controllers and services do not need to be rewritten.

## Dataset status and limitations

The bundled records have official-source links, but links alone do not independently verify every record, benefit, or eligibility condition. Accordingly, the bundled records are labeled `demo` and their disclaimers state that they are illustrative, not official guidance. Demo records remain available for discovery and details, but are excluded from bulk eligibility evaluation. Replace or promote records only through a review process that verifies their current content and sources.
