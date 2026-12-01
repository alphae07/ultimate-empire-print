# Project Ultimate Empire Print — Phase 1

Local-first publishing workspace for opportunity tracking, book planning, AI drafting, and review. This is a starter foundation, not yet an automated KDP publisher.

## Requirements
- Node.js 18+ (recommended current LTS)
- OpenAI API key for AI features (optional; dashboard works without it)

## Setup (Windows)
1. Extract this ZIP to a folder.
2. Install Node.js if you do not have it: https://nodejs.org/
3. Open Terminal/Command Prompt in the project folder.
4. Run `npm install`.
5. Copy `.env.example` to `.env` and add your API key to `OPENAI_API_KEY`.
6. Run `npm start`.
7. Open http://localhost:3000 in your browser.

To stop, press Ctrl+C in the terminal.

## Current features
- Dark publishing dashboard and overview metrics
- Opportunity Radar: add/edit score/status/delete opportunities
- Create book workspaces from opportunities or manually
- AI: outline, manuscript section generation, editorial QA, KDP listing metadata (requires API key)
- Save manuscripts locally and download Markdown
- Approval workflow (internal approval only; does not publish to KDP)
- Settings for model, imprint, marketplace, and API budget target
- Data stored locally in `data/store.json`

## Important security and limitations
- This is a single-user local development app. Do not expose it publicly or deploy it to a public hosting service as-is.
- Your OpenAI key is server-side in `.env`. Do not commit `.env` or share it. The `.env.example` file contains no secrets.
- The monthly API budget is a configuration target/display only in this phase; it is **not a hard spending enforcement mechanism**. Set an actual spending limit in your OpenAI account dashboard.
- Research is not yet automated or web-connected. Opportunity scores are manual estimates until the market research module is implemented.
- “Approve” is an internal status and does not upload/publish anything to Amazon KDP.
- Review AI outputs, claims, calculations, originality, market demand, and KDP formatting/policies before publishing.

## Next milestones
1. Opportunity research and evidence capture
2. Market opportunity scoring with sources and saved research snapshots
3. Structured book generation, workbook pages and content memory
4. Automated editorial, fact, math, completeness, and originality checks
5. Cover/interior generation and EPUB/print-ready exports
6. Human publishing checklist and KDP package
7. Analytics and catalog feedback loop

## Backups
Copy the `data/store.json` file to another location periodically. Do not store your API key in that file.

## Phase 2 — Opportunity Research Engine
- Evidence log per opportunity: source name, optional URL, observation, and positive/neutral/negative signal.
- Weighted scoring model: demand (25%), competition position (20%), differentiation gap (20%), audience clarity (15%), commercial potential (10%), and production feasibility (10%). Each factor is rated 0–5 and converted to a 100-point score.
- Research dossier is available from Opportunity Radar → Details.
- AI Studio includes competitor-review and market-gap analysis prompts. AI-generated research plans are frameworks, not live market evidence; enter independently verified observations into the evidence log.
- Scores are prioritization aids, not sales forecasts. A high score does not guarantee demand or royalties.

### Research discipline
Use current Amazon listings, verified review excerpts, Google Trends observations, reader discussions, and other permitted sources. Record the date and URL where possible. Do not fabricate search volumes, rankings, reviews, competitor prices, or citations. Manually verify source material and comply with each website's terms; this build does not scrape Amazon or claim live marketplace access.

## Phase 3 — AI Book Production Factory

The book workspace now includes dedicated AI actions for a complete nonfiction book brief, detailed outline, next-chapter drafting, print-friendly workbook page packs, editorial review, and KDP listing metadata. Generated manuscript text can be saved and exported as Markdown.

A local automated manuscript check is available from each book workspace. It reports word count, Markdown heading count, content-block count, and a small set of common filler-phrase signals. These are preliminary structural checks only: they do not establish originality, factual accuracy, mathematical correctness, legal compliance, reader usefulness, or KDP readiness. Human review remains mandatory.

To run: install Node.js, run `npm install`, copy `.env.example` to `.env`, add your OpenAI API key, then run `npm start` and visit http://localhost:3000.

## Phase 4 — Advanced Quality & Validation Engine

- Advanced manuscript QA evaluates draft length, heading structure, content blocks, introduction/usage guidance, conclusion/next steps, unresolved placeholders, exact repeated long paragraphs, generic filler phrase frequency, and presence of a sources section.
- The QA report assigns a transparent 100-point triage score with per-check weights and a detailed result list.
- Publication gates deliberately remain blocked until mandatory human originality and factual/financial reviews are completed. The software does not claim that text matching or an AI review proves originality or factual accuracy.
- Workbook calculation validator supports deterministic `sum`, `savings`, and `percentage` checks. It reports calculated and expected values, tolerance, and pass/fail status.
- Calculation checks validate only the arithmetic represented by supplied inputs. They do not validate whether assumptions, source figures, interest methods, or financial instructions are appropriate.
- In each book workspace, use **Run advanced QA** for the manuscript report and **Validate workbook math** to enter a JSON array of calculation checks. A sample is prefilled.

### Phase 4 quality policy
A passing arithmetic check is not financial advice or proof that a workbook is correct in context. Before publication, a human must review every formula and sample, validate cited sources, inspect originality and permissions, proofread the complete manuscript, and verify final KDP files and metadata. No score automatically publishes a book.

## Phase 5 — Design & Publishing Factory

Each saved book workspace now has export and preflight actions:

- **Print layout HTML:** creates a clean 6 × 9 inch CSS print-layout preview with page margins and title page. Open it in a browser and use Print → Save as PDF after reviewing the layout. This HTML is a preview, not a certified KDP print PDF; choose exact trim size, bleed, paper, margins, and pagination before producing the final interior PDF.
- **EPUB export:** creates a basic EPUB 3 package with metadata, navigation, XHTML content, and stylesheet. It is a starting ebook file; validate it in Kindle Previewer and correct navigation, tables, images, accessibility, and formatting before upload.
- **Cover concept SVG:** creates an editable visual concept. It is not a complete KDP cover wrap. Final cover dimensions depend on trim size, page count, paper, and bleed; use KDP's current cover calculator/template and inspect the final file.
- **KDP preflight:** checks for a saved manuscript, title, placeholder text, presence of QA report, and workbook calculation report. It intentionally leaves cover review, print dimensions/pagination, rights/originality/citations/policy review as manual blockers.

Exports require a saved, non-empty manuscript. Internal approval and these export tools do not publish to Amazon. Never upload without checking current KDP specifications and previewing the actual final files.


## Phase 6 — Publishing Desk
- Per-book KDP listing metadata workspace: title, subtitle, description, keywords, category, language, identifier, and rights notes.
- Publishing stage tracking from research through live publication.
- Persistent, per-book publishing checklist with explicit human completion.
- Illustrative ebook and paperback royalty estimator. Inputs include list price, ebook file size, and estimated print cost.
- Publication record fields for submission date, Amazon URL, ASIN/revision notes.
- No Amazon account connection, upload, or auto-publishing is performed.

### Royalty estimator limitations
The calculator is an educational estimate, not an authoritative KDP quote. It uses simplified royalty-rate assumptions and a configurable print-cost estimate. Actual royalties depend on current KDP terms, marketplace, eligibility, list-price bands, delivery fees, printing cost, taxes, distribution choices, and other conditions. Verify each title using KDP's current pricing and royalty information before setting a price.

### Publishing checklist limitations
Checklist completion is user-entered and is not proof of compliance. Confirm current KDP metadata, content, AI disclosure, ISBN, cover, trim-size, bleed, interior-file, rights, and tax/payment requirements directly with KDP before submission. Publishing stage labels are internal tracking only.


## Phase 7 — Automation & Autopilot

- Local persistent scheduler with a 15-second worker poll while the Node server is running.
- Automation Center supports creating recurring AI workflows, run-now queueing, enable/disable, delete, global pause/resume, execution history, retry/backoff, and latest output.
- The scheduler starts **paused** on first install. Resume it explicitly from Automation Center.
- Jobs run only while this local application/server is running. Closing the terminal or shutting down the computer stops scheduled execution. This is not a hosted always-on service.
- Job prompts are user-defined AI tasks. The system does not claim to perform live Amazon research, scrape marketplaces, or publish to KDP. AI output must be independently verified.
- API token usage is recorded from provider response usage fields. To estimate costs and activate the local monthly budget check, set the current model's input and output USD-per-million-token rates in Settings. Rates must be verified against current provider pricing; if either rate is missing, the local cost-based cap is inactive.
- The local budget guard is an estimate and can be incomplete if a provider response omits usage. Set a hard spending limit in the OpenAI account as the authoritative safeguard.
- Automation records and run outputs are stored in `data/store.json`. Back up this file periodically. Do not put secrets in workflow prompts.
- Retry behavior is limited to configured attempts with increasing wait periods. Review failed runs before retrying. A scheduled job is not guaranteed to run at an exact minute.
- This remains a single-user local app. Do not expose it publicly without authentication, authorization, rate limiting, CSRF protection, and production hardening.

## Phase 8 — Analytics & Catalog Intelligence

The Analytics page is integrated into the local dashboard and stores sales, imports, and expenses in `data/store.json` alongside the existing workspace data.


### Analytics features
- KDP-style CSV import with common column name matching (title, ASIN/ISBN, month/date, units, returns, royalties, marketplace, format, page reads).
- Duplicate import row detection based on available identifying sales fields.
- Manual sales/royalty entries.
- Manual book expenses with category, date, currency, and optional book association.
- Book-level sales, royalties, USD expenses, and estimated net (USD royalties less USD costs).
- Monthly royalty/unit rollup.
- Sales CSV export and text monthly report download.
- Import history with imported/skipped/unmatched counts.

**Important:** This is not a live KDP connection. Imported and manual records are user-provided. NGN expenses are kept separate from USD calculations and are not converted without an exchange rate. Check the column matching and report results against your specific KDP export before relying on totals.


### Run locally
1. Install Node.js 18 or newer.
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env` if you plan to use the AI features, then add your API key locally (never commit `.env`).
4. Run `npm start` and open the local URL printed in the terminal.
