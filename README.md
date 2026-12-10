# SchemeSaathi

SchemeSaathi is a free, local-first civic information application for discovering and understanding Indian government schemes. Its premise is **“AI understands. Rules decide.”**: optional mock/rule-based chat extraction helps collect profile details, while a deterministic backend eligibility engine calculates PASS, FAIL and UNKNOWN results.

> SchemeSaathi is not a government department or approval authority. It does not guarantee eligibility or benefit disbursement. The relevant authority makes the final decision.

## Key features

- English, Hindi and Hinglish interface controls
- Conversational demo profile extraction
- Manual profile entry with editable Saathi's Notes
- Deterministic backend eligibility engine
- PASS / FAIL / UNKNOWN explanations
- Local JSON scheme dataset
- Search, category and verification filters
- Scheme detail pages and official source links
- Two-to-three scheme comparison
- Browser-local saved schemes (Aapka Jhola)
- Privacy reset controls
- Demo, needs-review and verified source labels

## Zero-cost stack

| Component | Technology | Mandatory cost |
|---|---|---:|
| Frontend | React + Vite + TypeScript | ₹0 |
| Backend | Node.js + Express + TypeScript | ₹0 |
| Styling | Custom responsive CSS | ₹0 |
| Icons | Lucide React | ₹0 |
| Scheme storage | Local JSON | ₹0 |
| Saved schemes | Browser localStorage | ₹0 |
| Eligibility engine | Custom TypeScript rules | ₹0 |
| Profile extraction | Deterministic mock/rule-based fallback | ₹0 |
| Testing | Vitest + Testing Library + Supertest | ₹0 |
| Version control | Git + GitHub Free | ₹0 |

No API key, paid database, paid hosting, cloud account or credit card is required for this application.

## Project structure

```text
frontend/src/       React pages and components
backend/src/        Express API, rules engine and local scheme data
backend/tests/      Eligibility and API tests
frontend/src/test/  Frontend test setup
.github/workflows/  Free GitHub Actions CI
```

## Windows PowerShell setup

Requirements:
- Node.js 20 or later
- npm
- Git

```powershell
cd "C:\Users\TANISHA MALIK\OneDrive\Desktop\Schemesaathi-1"
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend proxies `/api` to `http://localhost:4000`.

Run services separately:

```powershell
npm run dev:frontend
npm run dev:backend
```

## Environment

Copy `.env.example` to `.env` if overrides are needed. The default configuration requires no values.

```text
PORT=4000
CORS_ORIGIN=http://localhost:5173
AI_PROVIDER=mock
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2
```

No optional external AI provider is enabled by default. No backend profile is persisted.

## Commands

```powershell
npm run build
npm run test
npm run lint
npm run typecheck
npm run dev
```

## API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Service status |
| GET | `/api/schemes` | List/filter schemes |
| GET | `/api/schemes/:id` | Scheme details |
| GET | `/api/schemes/categories` | Available categories |
| POST | `/api/profile/extract` | Rule-based mock extraction |
| POST | `/api/eligibility/evaluate` | Deterministic eligibility evaluation |
| POST | `/api/schemes/compare` | Compare 2–3 schemes |

## Eligibility engine

The engine supports age, income, state, occupation, education and boolean conditions. It supports nested AND/OR conditions. Boundary values follow configured inclusive/exclusive values. Missing values return UNKNOWN and are never guessed. The overall result is MATCH only when all required rules pass, UNKNOWN when no failure exists but information is missing, and FAIL when a required rule fails.

## Verification and data

Scheme records use local JSON and include department, benefits, rules, documents, official links and verification metadata. Records are labelled:

- **Officially sourced**: record links to an official source.
- **Needs review**: remains useful for discovery but requires refreshed government-rule verification.
- **Illustrative demo**: unverified demonstration only and excluded from broad verified-only recommendation presentation.

The data intentionally avoids invented benefit amounts or eligibility thresholds.

## Privacy

The default extractor processes text locally in the backend process and only extracts structured fields. Saved schemes and the optional browser profile use localStorage. The UI provides clear/profile controls. No sensitive identifiers or document uploads are requested.

## Known limitations

- Natural-language extraction is deterministic and limited to common English, Hindi and Hinglish phrases.
- Official policy and application details can change; users must confirm on the cited source.
- This MVP does not provide an exhaustive verified government scheme database.
- Optional deployment is not activated by this project.

## Future improvements

- Add a curated, community-reviewed scheme update workflow
- Add official-source verification timestamps for every eligibility threshold
- Add an optional local Ollama provider behind an explicit setting
- Expand state and regional language support

## Deployment

This project runs locally through VS Code at ₹0. GitHub Pages may require adapting the Express API and is not included as a mandatory deployment service.
