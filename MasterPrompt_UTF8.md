__CodeLens AI__

__Debug, Fix & Comprehensive Testing__

*Master Prompt Document for AI Agent  ┬╖  v1\.0*

ΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöüΓöü

__Field__

__Value__

Document Type

Master Debug & Testing Prompt

Target System

CodeLens AI ΓÇö Codebase Intelligence Platform

Intended Agent

Senior AI Developer Agent \(Claude / GPT\-4o / Gemini\)

Scope

Full\-stack: Frontend ┬╖ Backend ┬╖ Plugin Engine ┬╖ Integrations

Version

1\.0

Date

2025

Classification

Internal Engineering ΓÇö Confidential

# __0\.  How to Use This Document__

This document is a structured master prompt intended to be fed in full to an AI coding agent \(or followed by a senior developer\)\. It guides the agent through five sequential phases:

__Phase__

__Name__

__Goal__

0

Orientation

Understand system architecture, repo layout, and current failure modes

1

Diagnosis

Reproduce every reported failure; produce a prioritised defect register

2

Surgical Fixing

Fix each defect in isolation; commit with test\-linked messages

3

Test Execution

Run all test suites; fill gaps; achieve coverage targets

4

Validation Gate

Confirm all acceptance criteria pass before sign\-off

ΓÜá  __Do NOT skip phases\. Each phase produces artefacts required by the next\. Work top\-to\-bottom within each section\.__

Γä╣  *Every numbered instruction is an explicit agent action\. Every checkbox \(ΓÿÉ\) is a mandatory verification gate\. Do not proceed past a gate that fails\.*

# __1\.  System Orientation ΓÇö Read Before Touching Code__

## __1\.1  Mandatory First Steps__

1. Clone the repository and confirm you are on the correct branch \(main / develop as directed\)\.
2. Run the full dependency install:

npm install && pip install \-r requirements\.txt \-\-break\-system\-packages

1. Copy environment template and fill all required secrets:

cp \.env\.example \.env   \# then populate GITHUB\_TOKEN, OPENAI\_KEY, DATABASE\_URL, REDIS\_URL

1. Start all infrastructure services:

docker compose up \-d postgres redis   \# or use the provided dev start script

1. Confirm all services are reachable before proceeding:

npm run health\-check   \# should print OK for: DB, Redis, GitHub API, LLM provider

## __1\.2  Architecture Map ΓÇö Know What You Are Touching__

__Service / Module__

__Path__

__Language__

__Responsibility__

Web Frontend

apps/web/

React 18 \+ TS

User\-facing UI, diagram rendering, explanation panels

API Gateway

apps/api\-gateway/

Fastify / Node\.js

Auth, rate limiting, routing, WebSocket hub

Orchestration Svc

services/orchestrator/

Node\.js / TS

Plugin registry, job dispatch, streaming coordinator

Repository Svc

services/repo\-service/

Python

GitHub API client, git clone, AST parsing \(tree\-sitter\)

LLM Gateway

services/llm\-gateway/

Python

Multi\-provider LLM abstraction, prompt management

Visualization Svc

services/viz\-service/

Node\.js

Mermaid/D3/Graphviz diagram generation

Plugin Engine

packages/plugin\-engine/

TypeScript

ExplanationPlugin interface, plugin loader, registry

Shared Types

packages/shared\-types/

TypeScript

Cross\-service type contracts

DB Migrations

db/migrations/

SQL / Prisma

Schema management

Test Suite

tests/

Jest \+ Pytest

Unit, integration, e2e tests

Infra / Docker

infra/

Docker / K8s Helm

Container and deployment configs

ΓÜá  __Before modifying any file, run \`git status\` and ensure you are working on a feature branch, not main\. Name the branch: fix/core\-functionality\-<date>\.__

# __2\.  Phase 1 ΓÇö Diagnosis & Defect Register__

The agent must reproduce every failure mode listed below in a local environment before writing a single line of fix code\. For each item: reproduce ΓåÆ capture error message / stack trace ΓåÆ log in the Defect Register table at the end of this section\.

## __2\.1  GitHub Repository Ingestion ΓÇö Diagnosis Checklist__

### __Test Case GI\-01: Public repository ingestion \(small repo, < 5 MB\)__

- Submit URL: https://github\.com/expressjs/express
- Confirm the system returns a file tree within 10 seconds\.
- Confirm primary language detection returns JavaScript\.
- Confirm dependency manifest \(package\.json\) is detected\.
- If any step fails: capture the HTTP response, server log, and GitHub API response\. Log as GI\-01\-FAIL\.

### __Test Case GI\-02: Public repository ingestion \(medium repo, ~50 MB\)__

- Submit URL: https://github\.com/vercel/next\.js \(pin to a specific release tag\)\.
- Confirm streaming progress indicator appears in UI within 3 seconds\.
- Confirm initial summary is delivered before full analysis completes\.
- Confirm the system does NOT time out or return 504 within the first 60 seconds\.
- Capture time\-to\-first\-byte for the initial summary response\. Must be < 10 s\.

### __Test Case GI\-03: Large repository ingestion \(> 500 MB\)__

- Submit URL: https://github\.com/torvalds/linux \(shallow clone expected\)\.
- Confirm the system applies shallow clone strategy \(depth=1\)\.
- Confirm the job is queued and a job ID is returned immediately \(async mode\)\.
- Confirm job status polling endpoint returns progress updates every 5 seconds\.
- Confirm the system does NOT attempt full clone \(verify git log shows 1 commit\)\.

### __Test Case GI\-04: Private repository ingestion__

- Configure a valid GitHub PAT with repo scope in test environment\.
- Submit a URL to a private test repository\.
- Confirm OAuth token is used and NOT logged anywhere in plaintext\.
- Confirm the analysis result is scoped to the authenticated user's organization\.
- Submit the same URL unauthenticated ΓÇö confirm 401 Unauthorized response\.

### __Test Case GI\-05: Invalid / edge\-case URLs__

__Input__

__Expected Response__

__Pass/Fail__

https://github\.com/

400 ΓÇö No repo path provided

https://github\.com/does\-not\-exist\-xyz/repo

404 ΓÇö Repository not found

https://notgithub\.com/user/repo

400 ΓÇö Unsupported host

https://github\.com/user/repo/blob/main/x\.py

200 ΓÇö Single\-file mode activated

A 2000\-character random string

400 ΓÇö Invalid URL

Empty string

400 ΓÇö URL required

## __2\.2  Explanation Engine \(Plugin System\) ΓÇö Diagnosis Checklist__

### __Test Case EE\-01: Plugin Registry loads all built\-in plugins__

- On server start, confirm plugin registry log shows exactly 6 P0 plugins registered\.
- Call GET /api/plugins ΓÇö confirm JSON response lists all plugins with correct metadata\.
- Confirm each plugin has: id, name, version, supportedInputTypes, renderHint fields\.
- Confirm no plugin throws during initialization \(check startup logs for WARN/ERROR\)\.

### __Test Case EE\-02: Natural Language Summary plugin__

- Submit a single JavaScript file snippet\. Confirm plain\-English summary is returned\.
- Confirm summary contains: Purpose section, Key logic section, Patterns/conventions section\.
- Submit an empty file\. Confirm graceful response: 'No meaningful code found' ΓÇö NOT a 500 error\.
- Submit a file with syntax errors\. Confirm the plugin still attempts a best\-effort summary\.
- Measure response time for a 500\-line file\. Must be < 8 seconds \(p95\)\.

### __Test Case EE\-03: Architecture Diagram plugin__

- Submit a full repository URL\. Confirm an SVG or Mermaid diagram is returned\.
- Confirm the diagram contains at least: modules/directories as nodes, edges between dependent modules\.
- Confirm the diagram is interactive in the UI \(pan/zoom/click\)\.
- Confirm clicking a node opens an inline explanation panel\.
- Export diagram as PNG ΓÇö confirm file downloads correctly and is not corrupted\.
- Export diagram as SVG ΓÇö confirm valid SVG markup\.
- Export as Mermaid source ΓÇö confirm valid Mermaid syntax \(run through mermaid CLI validator\)\.

### __Test Case EE\-04: Call Graph Visualization plugin__

- Submit a Python file with multiple function calls\. Confirm a directed call graph is returned\.
- Confirm all functions in the file appear as nodes\.
- Confirm edges correctly represent caller ΓåÆ callee relationships \(spot\-check 5 manually\)\.
- Confirm recursive calls are represented without causing infinite loops in the renderer\.
- Confirm the graph renders within 5 seconds for a file with up to 200 functions\.

### __Test Case EE\-05: Data Flow Diagram plugin__

- Submit a repository with clear data pipelines \(e\.g\. an Express\.js CRUD app\)\.
- Confirm the diagram shows: data creation ΓåÆ transformation ΓåÆ storage ΓåÆ retrieval\.
- Confirm external data sources \(databases, APIs\) appear as distinct node types\.
- Confirm no data nodes are missing for top\-level entry points\.

### __Test Case EE\-06: Dependency Map plugin__

- Submit a Node\.js repo\. Confirm all package\.json dependencies appear in the map\.
- Confirm internal module dependencies are also mapped \(not just npm packages\)\.
- Confirm known\-vulnerable packages are flagged \(check against OSV / Snyk database\)\.
- Confirm the map is filterable by: direct deps only / transitive deps / internal only\.

### __Test Case EE\-07: Annotated Code View plugin__

- Submit a 100\-line function\. Confirm inline annotations appear beside each logical block\.
- Confirm annotations are contextually accurate \(spot\-check 3 annotations manually\)\.
- Confirm annotations do NOT overlap or obscure the source code\.
- Confirm syntax highlighting is preserved alongside annotations\.
- Confirm the view is scrollable and annotations stay in sync with code lines on scroll\.

### __Test Case EE\-08: Plugin isolation & error containment__

- Artificially inject a runtime error into one plugin\. Confirm other plugins continue to return results\.
- Confirm the failed plugin returns a structured error result \(not an unhandled rejection\)\.
- Confirm the UI shows a per\-plugin error state rather than crashing the entire explanation view\.
- Confirm the error is logged with plugin ID, error type, and stack trace\.

## __2\.3  Multi\-Scope Input Handling ΓÇö Diagnosis Checklist__

### __Test Case IS\-01 through IS\-05 ΓÇö Input Mode Matrix__

__Test ID__

__Input Mode__

__Test Input__

__Expected Behaviour__

__Pass/Fail__

IS\-01

Full Repository

https://github\.com/expressjs/express

Progressive streaming, full analysis

IS\-02

Directory / Module

ΓÇª/express/blob/master/lib

Targeted analysis of /lib only

IS\-03

Single File

ΓÇª/express/blob/master/lib/router/index\.js

File\-level analysis, < 3 s

IS\-04

Code Snippet

Pasted 50\-line JS snippet \(no URL\)

Stateless parse, inline explanation, < 3 s

IS\-05

PR Diff

GitHub PR URL

Diff\-aware analysis; only changed lines explained

- For each input mode: confirm the correct analysis strategy is activated \(check server logs for strategy selector output\)\.
- Confirm mode auto\-detection works when user does not explicitly select a mode\.
- Confirm switching between modes within the same session does NOT leak state from the previous mode\.

## __2\.4  UI & Frontend ΓÇö Diagnosis Checklist__

### __Test Case UI\-01: GitHub URL input bar__

- Paste a valid URL ΓÇö confirm submit button activates immediately\.
- Paste an invalid URL ΓÇö confirm inline validation error appears within 300 ms \(no server round\-trip\)\.
- Confirm URL bar accepts paste, drag\-and\-drop, and keyboard typing equally\.
- Confirm pressing Enter submits the form\.

### __Test Case UI\-02: Repository explorer sidebar__

- Confirm file tree renders for a medium\-sized repo within 5 seconds\.
- Confirm folders are collapsible / expandable\.
- Confirm clicking a file loads that file's explanation in the explanation panel\.
- Confirm complexity color\-coding is present on file nodes \(green ΓåÆ red scale\)\.
- Confirm the sidebar is scrollable for repos with > 500 files\.

### __Test Case UI\-03: Split view ΓÇö explanation panel \+ code viewer__

- Confirm both panels render side\-by\-side on a 1440px wide viewport\.
- Confirm scrolling in the code viewer syncs the annotation positions in the explanation panel\.
- Confirm the divider between panels is draggable to resize\.
- Confirm the layout degrades gracefully to stacked single\-column on viewports < 900px\.

### __Test Case UI\-04: Explanation technique selector__

- Confirm all registered plugins appear as tabs with icons\.
- Confirm switching tabs loads the correct plugin output without a full page reload\.
- Confirm the active plugin tab is visually highlighted\.
- Confirm a loading spinner appears while the plugin result is being fetched\.
- Confirm tab switching is possible before the current plugin finishes loading \(cancels previous request\)\.

### __Test Case UI\-05: Share & embed__

- Click 'Share' ΓÇö confirm a unique permalink URL is generated\.
- Open the permalink in a fresh incognito window ΓÇö confirm the same explanation view loads\.
- Click 'Embed' ΓÇö confirm an iframe code snippet is generated\.
- Paste the iframe snippet into an HTML file ΓÇö confirm it renders the explanation correctly\.

## __2\.5  Performance ΓÇö Diagnosis Checklist__

__Test ID__

__Scenario__

__SLA Target__

__Measurement Method__

__Pass/Fail__

PERF\-01

Snippet explanation \(500 lines\)

< 3 s p95

Browser DevTools Network tab

PERF\-02

Single file explanation \(2000 lines\)

< 8 s p95

Server APM trace

PERF\-03

Repo overview initial summary

< 10 s p95

WebSocket first message timestamp

PERF\-04

Full repo deep analysis \(100 MB\)

< 5 min

Job queue completion event

PERF\-05

Concurrent users \(50 simultaneous\)

No degradation > 20%

Load test with k6

PERF\-06

Cache hit ΓÇö repeated analysis

< 500 ms

Redis hit rate in logs

## __2\.6  Security ΓÇö Diagnosis Checklist__

- Confirm GitHub PATs are stored encrypted at rest \(verify no plaintext in DB\)\.
- Confirm PATs are NOT present in any server\-side log line \(grep logs for token patterns\)\.
- Confirm JWT tokens expire after 15 minutes\. Test: wait 16 minutes, retry a request ΓÇö confirm 401\.
- Submit a URL containing an XSS payload in the repo name field\. Confirm it is sanitized\.
- Attempt SQL injection via the repository search endpoint\. Confirm parameterized queries block it\.
- Confirm private repo analysis results are not accessible by a different authenticated user\.
- Confirm the /api/admin/\* routes return 403 for non\-admin JWT tokens\.

## __2\.7  Defect Register ΓÇö Fill During Diagnosis__

__Defect ID__

__Test Case__

__Severity__

__Component__

__Error / Symptom__

__Root Cause Hypothesis__

DEF\-001

Critical

DEF\-002

High

DEF\-003

High

DEF\-004

Medium

DEF\-005

Medium

DEF\-006

Low

DEF\-007

Low

Γä╣  *Severity: Critical = system unusable | High = core feature broken | Medium = degraded UX | Low = cosmetic / minor*

# __3\.  Phase 2 ΓÇö Surgical Fixing Protocol__

Follow this protocol for every defect in the Defect Register\. Work in order of severity \(Critical ΓåÆ High ΓåÆ Medium ΓåÆ Low\)\. Do NOT batch\-fix multiple defects in a single commit\.

## __3\.1  Fix Workflow ΓÇö Execute for Each Defect__

1. Create an isolated branch for the fix:

git checkout \-b fix/DEF\-00X\-short\-description

1. Write a failing unit test that precisely reproduces the defect BEFORE writing any fix code\. Commit the test:

git commit \-m 'test\(DEF\-00X\): add failing test reproducing <symptom>'

1. Identify the root cause\. Use the following decision tree:

- Is the defect in a service boundary \(API contract mismatch\)? ΓåÆ Check shared\-types package first\.
- Is the defect in the plugin engine? ΓåÆ Check ExplanationPlugin interface and plugin loader\.
- Is the defect in the Repository Service? ΓåÆ Check GitHub API client, AST parser, clone strategy\.
- Is the defect in the LLM Gateway? ΓåÆ Check prompt templates, provider abstraction, error handling\.
- Is the defect in the frontend? ΓåÆ Check API client, state management, WebSocket handler\.

1. Implement the minimal fix ΓÇö change only what is necessary to pass the failing test\.
2. Run the full test suite for the affected service:

npm test \-\- \-\-testPathPattern=<service\-name>   \# or: pytest tests/<service>/

1. Confirm the previously failing test now passes AND no existing tests regress\.
2. Commit the fix with a linked message:

git commit \-m 'fix\(DEF\-00X\): <description of fix> ΓÇö closes DEF\-00X'

1. Update the Defect Register: mark defect as FIXED, note the commit hash\.

## __3\.2  Critical Fix Areas ΓÇö Detailed Guidance__

### __FIX AREA A: GitHub API Rate Limiting & Error Handling__

If GI\-\* tests fail due to rate limit errors or API timeouts, implement the following:

- Implement exponential backoff with jitter for all GitHub API calls \(base: 1s, max: 64s, jitter: ┬▒500ms\)\.
- Add a GitHub App token pool to services/repo\-service/src/github\-client\.ts ΓÇö rotate tokens on 429 response\.
- Wrap every GitHub API call in a try/catch that maps HTTP status codes to typed application errors\.
- Add a circuit breaker \(use 'opossum' library\) around the GitHub API client ΓÇö open after 5 failures in 60s\.

// Example: token rotation on 429
if \(response\.status === 429\) \{
  tokenPool\.rotateToken\(\);
  await sleep\(backoff\.next\(\)\);
  return retry\(request\);
\}

### __FIX AREA B: Plugin Engine ΓÇö Registration & Isolation__

If EE\-01 or EE\-08 tests fail, check the plugin loader in packages/plugin\-engine/src/loader\.ts:

- Ensure plugin\.init\(\) is called inside a try/catch ΓÇö a crashing plugin must not prevent others from loading\.
- Validate each plugin against the ExplanationPlugin interface schema at load time\. Reject invalid plugins with a descriptive error\.
- Wrap plugin\.explain\(\) calls in Promise\.allSettled\(\) ΓÇö not Promise\.all\(\) ΓÇö so one plugin failure does not reject the entire batch\.

// WRONG ΓÇö one failure crashes all:
const results = await Promise\.all\(plugins\.map\(p => p\.explain\(ctx\)\)\);

// CORRECT ΓÇö failures are isolated:
const settled = await Promise\.allSettled\(plugins\.map\(p => p\.explain\(ctx\)\)\);
const results = settled\.map\(r => r\.status === 'fulfilled' ? r\.value : toErrorResult\(r\.reason\)\);

### __FIX AREA C: Large Repository Handling__

If GI\-03 or PERF\-04 tests fail, verify the chunked processing pipeline in services/orchestrator/:

- Confirm file prioritization logic runs BEFORE enqueuing jobs \(entry points first, test files last\)\.
- Confirm BullMQ job concurrency is set correctly \(max 10 parallel analysis workers per queue\)\.
- Confirm WebSocket streaming sends partial results as they arrive, not after full completion\.
- Add a depth\-limit guard: if repository file count exceeds 50,000, activate summary\-only mode automatically\.

### __FIX AREA D: LLM Gateway ΓÇö Reliability & Accuracy__

If EE\-02 or EE\-07 tests fail on accuracy or reliability, check services/llm\-gateway/:

- Ensure prompt templates include explicit output format instructions \(structured JSON response required\)\.
- Add response validation: if LLM output does not match expected schema, retry up to 2 times before returning error\.
- Implement a fallback chain: OpenAI ΓåÆ Anthropic ΓåÆ local cached response ΓÇö never return a blank explanation\.
- Add a confidence score to every explanation based on token probability distributions \(where API supports it\)\.

// Prompt template must include:
'Respond ONLY with valid JSON matching this schema: \{ purpose, keyLogic, patterns \}\.
Do not include markdown fences or preamble\.'

### __FIX AREA E: Frontend State & WebSocket Management__

If UI\-\* tests fail, investigate apps/web/src/:

- Confirm WebSocket connection is re\-established automatically on disconnect \(exponential backoff reconnect\)\.
- Confirm React state is reset completely when a new repository URL is submitted \(no stale explanation data\)\.
- Confirm tab switching cancels the in\-flight plugin request \(use AbortController\)\.
- Confirm the explanation panel does not render undefined or null data \(add defensive null checks throughout\)\.

# __4\.  Phase 3 ΓÇö Full Test Suite Execution__

After all defects are fixed, execute the full test suite in the following order\. Record pass/fail counts for each layer\. Do not proceed to Phase 4 unless all layers are GREEN\.

## __4\.1  Unit Tests ΓÇö Plugin Engine & Shared Types__

### __Commands__

cd packages/plugin\-engine && npm test \-\- \-\-coverage

cd packages/shared\-types && npm test

### __Coverage Targets__

__Module__

__Min Line Coverage__

__Min Branch Coverage__

__Min Function Coverage__

plugin\-engine/loader

90%

85%

90%

plugin\-engine/registry

90%

85%

90%

plugin\-engine/base\-plugin

85%

80%

85%

shared\-types/validators

95%

90%

95%

### __Required Unit Test Cases__

- PluginRegistry: registers a valid plugin successfully\.
- PluginRegistry: rejects a plugin missing required interface fields\.
- PluginRegistry: returns all registered plugins via getAll\(\)\.
- PluginLoader: isolates a crashing plugin ΓÇö other plugins load successfully\.
- PluginLoader: validates plugin interface at load time\.
- ExplanationResult: serializes and deserializes correctly\.
- AnalysisContext: validates required fields on construction\.

## __4\.2  Unit Tests ΓÇö Repository Service__

cd services/repo\-service && pytest tests/unit/ \-v \-\-cov=src \-\-cov\-report=term

### __Required Test Cases__

- GitHubClient: returns correct file tree for a known public repo\.
- GitHubClient: raises RateLimitError on 429; retries with backoff\.
- GitHubClient: raises RepoNotFoundError on 404\.
- ASTParser: correctly parses a JavaScript file and returns function list\.
- ASTParser: correctly parses a Python file and returns class/function list\.
- ASTParser: returns empty result \(not error\) for empty file\.
- ASTParser: returns partial result \(not error\) for file with syntax errors\.
- CloneStrategy: selects shallow clone for repo > 100 MB\.
- CloneStrategy: selects full clone for repo < 10 MB when deep analysis is requested\.
- LanguageDetector: correctly identifies primary language for 10 test repos\.

## __4\.3  Unit Tests ΓÇö LLM Gateway__

cd services/llm\-gateway && pytest tests/unit/ \-v \-\-cov=src

### __Required Test Cases__

- ProviderAbstraction: routes to OpenAI provider when OPENAI\_KEY is set\.
- ProviderAbstraction: falls back to Anthropic when OpenAI returns 503\.
- PromptBuilder: constructs correct prompt for NaturalLanguageSummary plugin\.
- PromptBuilder: constructs correct prompt for AnnotatedCodeView plugin\.
- ResponseValidator: accepts a valid JSON response\.
- ResponseValidator: retries \(up to 2x\) on malformed JSON response\.
- ResponseValidator: returns structured error after 3 failed attempts\.

## __4\.4  Unit Tests ΓÇö API Gateway & Orchestrator__

cd apps/api\-gateway && npm test \-\- \-\-coverage

cd services/orchestrator && npm test \-\- \-\-coverage

### __Required Test Cases__

- Auth middleware: accepts valid JWT ΓÇö passes request\.
- Auth middleware: rejects expired JWT \(>15 min\) ΓÇö returns 401\.
- Auth middleware: rejects tampered JWT signature ΓÇö returns 401\.
- Rate limiter: blocks 101st request within a sliding 60\-second window ΓÇö returns 429\.
- URL validator: accepts all valid GitHub URL formats\.
- URL validator: rejects all invalid URL patterns\.
- Job dispatcher: enqueues job in BullMQ with correct priority\.
- Job dispatcher: returns job ID immediately \(non\-blocking\)\.
- WebSocket hub: broadcasts plugin result to correct client room only\.

## __4\.5  Integration Tests ΓÇö Service\-to\-Service__

npm run test:integration   \# runs from repo root; requires docker compose up \-d

### __Required Integration Test Cases__

__Test ID__

__Services Under Test__

__Scenario__

__Expected Outcome__

INT\-01

API Gateway ΓåÆ Orchestrator

Submit valid GitHub URL via REST

Job ID returned; job appears in BullMQ queue

INT\-02

Orchestrator ΓåÆ Repo Service

Job dispatched for a small public repo

File tree and AST returned to orchestrator

INT\-03

Orchestrator ΓåÆ LLM Gateway

NL Summary plugin triggered with AnalysisContext

Structured ExplanationResult returned

INT\-04

Orchestrator ΓåÆ Viz Service

Architecture Diagram plugin triggered

Valid SVG string returned

INT\-05

Orchestrator ΓåÆ WebSocket Hub

Plugin result ready

Result streamed to correct client WebSocket

INT\-06

Repo Service ΓåÆ GitHub API

Valid PAT used for private repo

File content returned; token not logged

INT\-07

API Gateway ΓåÆ PostgreSQL

User session created on login

Session persisted; retrievable by session ID

INT\-08

Orchestrator ΓåÆ Redis

Cache check before analysis

Cache hit returns result in < 500 ms

## __4\.6  End\-to\-End \(E2E\) Tests__

npm run test:e2e   \# uses Playwright; requires full stack running

### __E2E Test Scenarios ΓÇö Must All Pass__

__E2E ID__

__User Journey__

__Steps__

__Pass Criteria__

E2E\-01

First\-time user explains a public repo

1\. Open app ΓåÆ 2\. Paste GitHub URL ΓåÆ 3\. Click Analyse ΓåÆ 4\. View NL Summary

Summary text appears within 15 s; no console errors

E2E\-02

Switch between explanation techniques

1\. Load repo explanation ΓåÆ 2\. Click Architecture Diagram tab ΓåÆ 3\. Click Call Graph tab

Each tab loads its plugin output; no stale data from previous tab

E2E\-03

Drill into a specific file from the file tree

1\. Load repo ΓåÆ 2\. Click a file in sidebar ΓåÆ 3\. View Annotated Code explanation

File\-level explanation loads; annotations aligned with code lines

E2E\-04

Share an explanation via permalink

1\. Load repo explanation ΓåÆ 2\. Click Share ΓåÆ 3\. Copy link ΓåÆ 4\. Open in incognito

Identical explanation view loads in incognito; no auth required for public repos

E2E\-05

Snippet\-mode explanation \(no repo\)

1\. Click 'Paste Code' ΓåÆ 2\. Paste 50\-line snippet ΓåÆ 3\. Click Analyse

Explanation returned in < 3 s; NL Summary and Annotated Code available

E2E\-06

Error recovery ΓÇö invalid URL

1\. Submit garbage URL ΓåÆ 2\. Read error ΓåÆ 3\. Correct URL ΓåÆ 4\. Submit again

Inline validation error; second submission succeeds without page reload

E2E\-07

Dark mode toggle

1\. Toggle dark mode ΓåÆ 2\. Load a repo explanation ΓåÆ 3\. Switch technique tabs

No visual glitches; all diagrams render correctly in dark mode

E2E\-08

Authenticated private repo

1\. Connect GitHub account ΓåÆ 2\. Submit private repo URL ΓåÆ 3\. View explanation

Explanation loads; no auth errors; result not visible to unauthenticated user

## __4\.7  Load Tests__

k6 run tests/load/codelens\-load\-test\.js

The load test script must simulate the following scenarios:

- Ramp\-up: 0 ΓåÆ 50 concurrent users over 2 minutes; hold for 5 minutes\.
- Spike: instantaneous spike to 200 concurrent users for 30 seconds\.
- Soak: 20 concurrent users for 30 minutes \(memory leak detection\)\.

### __Load Test Pass Criteria__

__Metric__

__Target__

__Failure Threshold__

p95 response time \(snippet\)

< 3 s

> 5 s = FAIL

p95 response time \(file\)

< 8 s

> 12 s = FAIL

Error rate

< 0\.1%

> 1% = FAIL

WebSocket drop rate

< 0\.5%

> 2% = FAIL

Memory growth \(soak test\)

< 10% over baseline

> 25% = FAIL

CPU utilisation \(peak\)

< 70%

> 90% = FAIL

## __4\.8  Security Tests__

npm run test:security   \# runs OWASP ZAP baseline scan \+ custom security test suite

- OWASP ZAP baseline scan: zero HIGH or CRITICAL findings\.
- Dependency audit: \`npm audit \-\-audit\-level=high\` returns zero high/critical vulnerabilities\.
- XSS test: all user\-controlled input is escaped in rendered HTML\.
- CSRF: all state\-mutating endpoints require CSRF token or use SameSite=Strict cookies\.
- Auth bypass: direct access to /api/private/\* without token returns 401\.
- Broken access control: user A cannot access user B's private repo analysis\.
- Secrets scan: \`git secrets \-\-scan\` returns zero plaintext secrets in codebase\.

# __5\.  Phase 4 ΓÇö Validation Gate & Sign\-Off__

All items in this section must be GREEN before the fix branch is merged\. The agent must produce a filled\-in copy of this gate as evidence of completion\.

## __5\.1  Functional Acceptance Criteria__

__AC ID__

__Acceptance Criterion__

__Evidence Required__

__Status__

AC\-01

All 6 P0 explanation plugins return valid output for a test repository

Plugin API response JSON \+ screenshot

AC\-02

GitHub ingestion works for public repos, private repos, single files, PR diffs, and code snippets

Test run log showing IS\-01 to IS\-05 PASS

AC\-03

Large repo \(> 500 MB\) is analysed via async job queue with streaming progress

Job queue dashboard screenshot \+ WebSocket message log

AC\-04

Plugin failure is isolated ΓÇö other plugins continue to function

Error injection test result log

AC\-05

Shareable permalinks load the correct explanation in an unauthenticated session

Playwright E2E\-04 pass \+ screenshot

AC\-06

Dark/light mode renders all diagrams and panels correctly

E2E\-07 pass \+ visual comparison screenshots

AC\-07

All edge\-case URLs return the correct structured error response

GI\-05 test matrix fully populated and all PASS

## __5\.2  Performance Acceptance Criteria__

__AC ID__

__Criterion__

__Target__

__Measured Value__

__Status__

PERF\-AC\-01

Snippet explanation p95 latency

< 3 s

PERF\-AC\-02

File explanation p95 latency

< 8 s

PERF\-AC\-03

Repo initial summary latency

< 10 s

PERF\-AC\-04

Cache hit latency

< 500 ms

PERF\-AC\-05

Error rate under 50 concurrent users

< 0\.1%

## __5\.3  Quality Gates ΓÇö Automated__

__Gate__

__Tool__

__Threshold__

__Status__

Unit test pass rate

Jest / Pytest

100% \(zero failing tests\)

Integration test pass rate

Jest

100%

E2E test pass rate

Playwright

100% \(8/8 scenarios\)

Line coverage ΓÇö plugin engine

Istanbul

>= 90%

Line coverage ΓÇö repo service

Coverage\.py

>= 85%

Load test: p95 snippet latency

k6

< 3 s

Security scan: HIGH findings

OWASP ZAP

0

Dependency vulnerabilities

npm audit

0 HIGH/CRITICAL

Linting errors

ESLint / Ruff

0 errors

TypeScript compilation

tsc \-\-noEmit

0 errors

## __5\.4  Final Agent Sign\-Off Checklist__

- All defects in the Defect Register are marked FIXED with a commit hash\.
- All unit test suites pass with zero failures\.
- All integration test suites pass with zero failures\.
- All 8 E2E test scenarios pass\.
- Load test results meet all PERF\-AC\-\* targets\.
- OWASP ZAP scan shows zero HIGH or CRITICAL findings\.
- npm audit shows zero HIGH or CRITICAL vulnerabilities\.
- Coverage targets are met for all measured modules\.
- ESLint and TypeScript report zero errors\.
- A PR is opened against main with: link to Defect Register, test run summary, performance report\.
- PR description includes: before/after latency measurements, plugin test matrix results, E2E pass screenshots\.

ΓÜá  __DO NOT merge if any gate above is RED\. Escalate to the engineering lead with a detailed failure report\.__

# __6\.  Regression Prevention & Ongoing Monitoring__

## __6\.1  CI/CD Gates to Add__

Ensure the following gates are added to the CI pipeline \(GitHub Actions / Jenkins\) before merging this fix branch:

- Run full unit \+ integration test suite on every PR\.
- Run E2E tests on every merge to develop\.
- Run load tests nightly on the staging environment\.
- Run \`npm audit\` and fail the build on HIGH/CRITICAL findings\.
- Run OWASP ZAP baseline scan on every staging deploy\.
- Enforce coverage thresholds via Jest \`\-\-coverageThreshold\` configuration\.

## __6\.2  Monitoring Alerts to Configure__

__Alert__

__Trigger Condition__

__Severity__

__Action__

High p95 latency

Snippet p95 > 4 s for 5 consecutive minutes

High

Page on\-call; investigate LLM gateway and cache

Plugin failure rate

Any plugin error rate > 5% over 10 minutes

High

Auto\-disable plugin; notify engineering

GitHub API errors

4xx/5xx rate > 10% over 5 minutes

Critical

Activate token rotation; check rate limits

Queue backlog

BullMQ queue depth > 1,000 jobs

Medium

Scale worker pool; notify ops

WebSocket drop rate

> 2% disconnections over 5 minutes

Medium

Investigate API gateway and load balancer

Memory leak \(containers\)

Container memory growth > 20% over 1 hour

High

Rolling restart; heap dump for analysis

Security scan new finding

Any HIGH/CRITICAL finding in nightly OWASP scan

Critical

Block deploy; immediate investigation

## __6\.3  Test Maintenance Rules__

1. Every new feature must ship with unit tests AND at least one E2E test scenario before it can be merged\.
2. Every bug fix must ship with a regression test that would have caught the bug before the fix\.
3. Load tests must be updated whenever a new plugin is added \(re\-baseline performance targets\)\.
4. Security tests must be re\-run whenever a new external integration is added\.
5. The Defect Register must be maintained as a living document ΓÇö closed defects archived monthly\.

*End of Master Prompt  ┬╖  CodeLens AI Debug & Testing Document  ┬╖  v1\.0*

