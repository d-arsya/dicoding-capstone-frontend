# Frontend coverage of Playwright scenarios

This matrix inventories every Scenario and Scenario Outline in the 30 files under ../dicoding-capstone-testing/features/ as of 17 December 2026 (144 definitions; the separate Playwright project expands outlines into more cases). A row names the **frontend-owned part**, not a claim that Vitest executes the full browser scenario.

Status means:

- **Module**: the cited Vitest test executes a frontend rule, cache key, request construction, or error path. Browser interaction and backend decisions still need their own tests.
- **Browser**: the frontend behavior needs browser rendering, keyboard, responsive, cookie, or navigation verification in the standalone Playwright suite. No equivalent unit claim is made here.
- **Server**: the scenario asserts NestJS or AI service authorization, persistence, data integrity, webhook, or model behavior; the frontend cannot prove it.
- **Mixed**: the scenario spans frontend and server behavior and still needs browser and/or server verification; cited tests, when present, cover only the frontend module part.

All evidence keys below identify an exact Vitest file and test title. “—” means no frontend module test applies. The standalone Playwright repository is not run by frontend CI.

## Execution and CI audit

- Source inventory: 30 feature files, 144 Scenario/Scenario Outline definitions (95 Mixed—all with frontend module evidence, 20 Browser, 29 Server), and 214 discovered Playwright cases (207 desktop, 7 mobile). The matrix has exactly one row per definition. Outline rows cover their Example cases by title; they are not 214 separate unit tests.
- Frontend Vitest after this change: 136 passed, 0 failed, 0 pending/skipped, 0 todo, across 28 test files. This is module coverage of applicable frontend rules, not execution of the browser scenarios.
- Previous push CI run 49974013892 at 41ff085e6adc110b9b99156426f1972a3b09716e completed successfully. Its Test step reported 21 files and 97 passing tests. Lint, formatting, typecheck, test, and build steps all concluded success. The “resolution step is skipped” log line belongs to pnpm dependency installation, not a skipped test.
- The package test script is vitest run. The Vite/Vitest config and CI workflow have no test exclusion, retry, allowOnly, passWithNoTests, continue-on-error, or test command status suppression. Test sources have no skip, todo, only, xit, or expected-failure markers. The two test-local catches assert an expected negative case or follow an explicit toThrow assertion; they do not turn a failing assertion into success.
- The green CI result was valid for its configured checks but did not run the standalone Playwright suite. Playwright discovery is not execution. Live browser/payment/stock/AI verification remains unexecuted until a validated isolated environment is available; historical HTML or narrative reports are not used as passing evidence.

## Test evidence keys

| Key | Exact Vitest file and test title                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H1  | src/lib/api/auth-flow.test.ts — “resolves host context through the server and namespaces cache by hostname”                                                |
| H2  | src/lib/api/auth-flow.test.ts — “does not treat an unknown host as a tenant”                                                                               |
| H3  | src/lib/api/auth-flow.test.ts — “uses CSRF for login/logout and clears the token after logout”                                                             |
| G1  | src/lib/auth/tenant-route-guards.test.ts — “keeps a safe deep link for login and rejects external redirects”                                               |
| G2  | src/lib/auth/tenant-route-guards.test.ts — “keeps the %s surface out of tenant routes” (two parameterized cases)                                           |
| G3  | src/lib/auth/tenant-route-guards.test.ts — “allows a matching tenant role and denies another role”                                                         |
| G4  | src/lib/auth/tenant-route-guards.test.ts — “routes forced password changes before role checks”                                                             |
| L1  | src/features/tenant-auth/tenant-auth.schema.test.ts — “requires a valid email and an 8-character password to log in”                                       |
| L2  | src/features/tenant-auth/tenant-auth.schema.test.ts — “parses login search params with defaults when empty or undefined”                                   |
| L3  | src/lib/api/tenant.test.ts — “refreshes once for concurrent 401s and retries each request”                                                                 |
| L4  | src/lib/api/tenant.test.ts — “sends the user to login when refresh fails”                                                                                  |
| C1  | src/lib/api/cashier-flow.test.ts — “keeps queue and shift cache keys tenant-specific and forwards queue filters”                                           |
| C2  | src/lib/api/cashier-flow.test.ts — “reuses an operation key until success and sends CSRF with shift cash”                                                  |
| C3  | src/lib/api/cashier-flow.test.ts — “sends explicit payment and transition operations with retry keys”                                                      |
| C4  | src/lib/api/cashier-flow.test.ts — “keeps Owner PIN out of the void body and creates a separate invoice”                                                   |
| C5  | src/lib/api/cashier-flow.test.ts — “propagates a failed void and reads receipts only from the receipt endpoint”                                            |
| C6  | src/lib/api/cashier-flow.test.ts — “uses the limited cashier complaint feed and CSRF-protected handle action”                                              |
| C7  | src/features/cashier/cashier.schema.test.ts — “voids only with a written reason and a 4-digit Owner PIN”                                                   |
| C8  | src/features/cashier/cashier.schema.test.ts — “checks additional-order options and backend item limits”                                                    |
| C9  | src/features/cashier/cashier.schema.test.ts — “confirms manual QRIS only after the verification box is ticked”                                             |
| C10 | src/features/cashier/cashier.schema.test.ts — “accepts zero cash but only whole, safe rupiah amounts”                                                      |
| P1  | src/lib/api/public-flow.test.ts — “uses encoded table and order tokens without a client tenant ID”                                                         |
| P2  | src/lib/api/public-flow.test.ts — “sends the checkout retry key and propagates a rejected order”                                                           |
| P3  | src/lib/api/public-flow.test.ts — “scopes recommendations to the table and deduplicates the cart query”                                                    |
| P4  | src/lib/api/public-flow.test.ts — “submits review payload to the order token and preserves duplicate failure”                                              |
| P5  | src/lib/api/public-flow.test.ts — “sends explicit sentiment filters and mutation, then exports rows”                                                       |
| P6  | src/features/customer-ordering/cart.test.ts — “keeps cart data scoped to each table token and removes an empty cart”                                       |
| P7  | src/features/customer-ordering/cart.test.ts — “reuses a key for the same pending request and scopes it to a table”                                         |
| P8  | src/features/customer-ordering/cart.test.ts — “creates a new key for a changed request or completed checkout”                                              |
| P9  | src/features/customer-ordering/cart.test.ts — “drops unavailable or invalid options before checkout and totals valid selections”                           |
| P10 | src/features/customer-ordering/cart.test.ts — “applies chat additions to the current cart and flags unknown menu IDs”                                      |
| P11 | src/features/customer-ordering/components/menu-list.test.ts — “searches menu content across categories”                                                    |
| P12 | src/features/customer-ordering/components/menu-list.test.ts — “uses the category filter when search is empty”                                              |
| P13 | src/features/customer-ordering/customer-ordering.schema.test.ts — “accepts local and international phones and sends them trimmed”                          |
| P14 | src/features/customer-ordering/customer-ordering.schema.test.ts — “rejects phones the backend cannot normalize to E.164”                                   |
| I1  | src/lib/api/management-flow.test.ts — “forwards warehouse search and seven-day forecast separately per tenant”                                             |
| I2  | src/lib/api/management-flow.test.ts — “retains a purchase-receive key after failure and clears it after success”                                           |
| I3  | src/lib/api/management-flow.test.ts — “retries stock opname posting at one revision but rotates key for a new revision”                                    |
| I4  | src/features/inventory/inventory.schema.test.ts — “trims the ingredient name and requires a whole minimum stock”                                           |
| I5  | src/features/inventory/inventory.schema.test.ts — “sends blank purchase text as null and needs quantity of at least 1”                                     |
| I6  | src/features/inventory/inventory.schema.test.ts — “accepts a zero count but not blanks or decimals”                                                        |
| M1  | src/lib/api/management-flow.test.ts — “keeps menu/table filters and tax rate pagination in the request”                                                    |
| M2  | src/lib/api/management-flow.test.ts — “sends category, table, and tax writes with CSRF and no tenant header”                                               |
| M3  | src/lib/api/management-flow.test.ts — “lists staff and submits creation without a client-selected tenant”                                                  |
| M4  | src/lib/api/management-flow.test.ts — “forwards reporting period filters and rejects invalid-range responses”                                              |
| M5  | src/lib/api/management-flow.test.ts — “keeps recommendation curation separate from cashier suggestions”                                                    |
| M6  | src/features/store-settings/store-settings.schema.test.ts — “converts the tax rate and limits it to 0-100 with 2 decimals”                                 |
| M7  | src/features/store-settings/store-settings.schema.test.ts — “requires a category, a non-blank name and a non-negative price”                               |
| M8  | src/features/tenant-staff/tenant-staff.schema.test.ts — “requires a 4-digit PIN and an 8 to 128 character password”                                        |
| M9  | src/features/owner-dashboard/reporting-search.test.ts — “uses the tenant-local day for presets”                                                            |
| M10 | src/features/owner-dashboard/reporting-search.test.ts — “allows presets up to 30 days and rejects data older than retention”                               |
| M11 | src/features/owner-dashboard/owner-dashboard.schema.test.ts — “rejects a range longer than 366 days”                                                       |
| PL1 | src/lib/api/platform-flow.test.ts — “uses the separate platform session and sends login with CSRF”                                                         |
| PL2 | src/lib/api/platform-flow.test.ts — “keeps tenant search, status, and pagination in the platform request”                                                  |
| PL3 | src/lib/api/platform-flow.test.ts — “scopes assistant usage detail to a tenant and date range”                                                             |
| PL4 | src/lib/api/platform-flow.test.ts — “sends sentiment period and tenant drill-down requests”                                                                |
| PL5 | src/lib/api/platform-flow.test.ts — “requests model reload and surfaces a failed response”                                                                 |
| PL6 | src/features/platform-admin/platform-admin.schema.test.ts — “requires a valid owner email and name”                                                        |
| PL7 | src/features/platform-admin/assistant/platform-assistant.test.ts — “flags tenants with many failures or slow first replies”                                |
| CH1 | src/lib/api/chatbot-flow.test.ts — “creates a table-scoped session and turns API failures into typed errors”                                               |
| CH2 | src/lib/api/chatbot-flow.test.ts — “sends the session bearer only to the table history endpoint”                                                           |
| CH3 | src/lib/api/chatbot-flow.test.ts — “accepts valid SSE events and ignores malformed or unsupported events”                                                  |
| CH4 | src/lib/api/chatbot-flow.test.ts — “rejects failed chat responses without turning them into an empty reply”                                                |
| CH5 | src/hooks/use-chatbot.test.ts — “renews an expired token and resends the same message once”                                                                |
| CH6 | src/hooks/use-chatbot.test.ts — “turns network failures into an Indonesian chatbot error”                                                                  |
| M12 | src/lib/api/management-flow.test.ts — “handles an empty staff list for cashier and propagates 403 on unauthorized creation”                                |
| RV1 | src/lib/api/reviews.test.ts — “normalizes and returns the review when backend responds with { review: PublicReview }”                                      |
| RV2 | src/features/reviews/reviews-access.test.ts — “shows not-found state for an invalid order token” & “blocks review form and submission for an unpaid order” |
| RV3 | src/features/reviews/reviews-access.test.ts — “keeps manual relabel and AI retry controls read-only for Owner and Cashier”                                 |
| P15 | src/lib/api/public-flow.test.ts — “propagates 404/409 for invalid or unpaid direct review links and 403 for Owner mutations”                               |

## Scenario matrix

Each section heading is the exact feature path. Titles below are copied from the corresponding Scenario or Scenario Outline. Evidence keys refer to the table above.

### features/auth/auth-security.feature

| Scenario title                                                                         | Frontend responsibility                                   | Evidence | Status  |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------- | ------- |
| Opening /login on the public host redirects to the public landing page                 | Reject tenant routes on public host                       | G2, H1   | Mixed   |
| Opening /login on the platform host redirects to the platform console                  | Keep platform and tenant shells separate                  | G2, PL1  | Mixed   |
| Opening /platform/tenants on a tenant host is blocked from platform console            | Keep platform route on platform host                      | G2       | Mixed   |
| Login page with changed=true query displays password changed banner                    | Parse changed query and render banner                     | L2       | Mixed   |
| Unauthenticated access to /change-password redirects to login                          | Require tenant session                                    | G1, G4   | Mixed   |
| Authenticated user without mustChangePassword is redirected away from /change-password | Route-level browser navigation                            | —        | Browser |
| Unauthenticated GET /api/v1/auth/me is rejected with HTTP 401                          | Server auth policy                                        | —        | Server  |
| Unauthenticated POST /api/v1/auth/refresh is rejected with HTTP 401                    | Server refresh policy                                     | —        | Server  |
| Authenticated POST /api/v1/auth/logout without X-CSRF-Token is rejected with HTTP 403  | Send CSRF for normal logout; server rejects missing token | H3       | Mixed   |
| Replaying a rotated refresh token is detected and rejected with HTTP 401               | Server token rotation policy                              | —        | Server  |

### features/auth/login.feature

| Scenario title                                                                       | Frontend responsibility                          | Evidence | Status  |
| ------------------------------------------------------------------------------------ | ------------------------------------------------ | -------- | ------- |
| Successful login redirects each staff role properly                                  | Send login and navigate by role                  | H3, G3   | Mixed   |
| Login succeeds with uppercase and padded email                                       | Input normalization and browser submission       | —        | Browser |
| Staff user can submit the login form using the Enter key                             | Keyboard form submission                         | —        | Browser |
| Failed login with valid email and wrong password                                     | Surface server error in login UI                 | —        | Browser |
| Failed login with unregistered email                                                 | Surface server error in login UI                 | —        | Browser |
| Granular client-side validation on tenant login form                                 | Email/password schema                            | L1       | Mixed   |
| Deep-link redirect returns user to requested page after login                        | Preserve safe local redirect                     | G1, L2   | Mixed   |
| Open-redirect attempts in login query safely fall back to tenant workspace           | Reject external and browser-normalized redirects | G1       | Mixed   |
| Unauthenticated access to protected tenant routes redirects to login                 | Session guard on each route                      | G1       | Mixed   |
| Authenticated session persists across page reload and auto-redirects away from login | Session refresh and browser cookie persistence   | L3, L4   | Mixed   |
| Logging out clears the tenant session and blocks protected routes                    | CSRF logout and cache clearing in browser        | H3, G1   | Mixed   |

### features/auth/rbac.feature

| Scenario title                                           | Frontend responsibility                                 | Evidence | Status |
| -------------------------------------------------------- | ------------------------------------------------------- | -------- | ------ |
| Cashier is blocked from unauthorized routes              | Tenant role guard, with backend enforcement             | G3       | Mixed  |
| Admin is blocked from Owner-only and Cashier-only routes | Tenant role guard, with backend enforcement             | G3       | Mixed  |
| Owner is blocked from Cashier-only route                 | Tenant role guard, with backend enforcement             | G3       | Mixed  |
| Owner has read-only access on the Reviews dashboard      | Allow route read and keep relabel/retry read-only in UI | G3, RV3  | Mixed  |

### features/cashier/cashier-pos.feature

| Scenario title                                                                          | Frontend responsibility                            | Evidence   | Status |
| --------------------------------------------------------------------------------------- | -------------------------------------------------- | ---------- | ------ |
| Cashier switches between active order queue tabs and refreshes                          | Queue filters and rendered tabs                    | C1         | Mixed  |
| Cashier opens shift, confirms a pending cash order, and transitions to delivered        | Explicit shift, settlement and transition requests | C2, C3     | Mixed  |
| Void order form validates required reason and 4-digit Owner PIN                         | Form schema                                        | C7         | Mixed  |
| Void order rejects an invalid Owner PIN and succeeds with valid Owner PIN               | PIN header and rejection propagation               | C4, C5     | Mixed  |
| Additional order modal validates empty cart and creates a new cash invoice              | Cart schema and separate-invoice request           | C8, C4     | Mixed  |
| Print receipt button appears only after payment and opens valid receipt page            | Conditional button and receipt request             | C5         | Mixed  |
| Cashier creates a QRIS additional order, inspects the manual QRIS panel, and settles it | QRIS form and explicit confirmation request        | C8, C9, C3 | Mixed  |

### features/cashier/cashier-security.feature

| Scenario title                                                      | Frontend responsibility                        | Evidence | Status |
| ------------------------------------------------------------------- | ---------------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401             | Server auth policy; client uses tenant session | —        | Server |
| Owner and Admin are forbidden from Cashier-only <apiPath>           | Server role policy; frontend route guard       | G3       | Mixed  |
| Owner and Admin cannot open a cashier shift via POST /api/v1/shifts | Server role policy                             | —        | Server |

### features/cashier/cashier-shift.feature

| Scenario title                                                    | Frontend responsibility                   | Evidence | Status  |
| ----------------------------------------------------------------- | ----------------------------------------- | -------- | ------- |
| Closed shift disables payment, void, and additional order actions | Render disabled controls for closed shift | —        | Browser |
| Cashier can open a shift and close it with counted cash           | Shift cash validation and requests        | C10, C2  | Mixed   |

### features/chatbot/chatbot-security.feature

| Scenario title                                                                         | Frontend responsibility                         | Evidence | Status |
| -------------------------------------------------------------------------------------- | ----------------------------------------------- | -------- | ------ |
| GET chat history without Bearer session token is rejected with HTTP 401                | Send bearer token; server rejects missing token | CH2      | Mixed  |
| POST chat messages without Bearer session token is rejected with HTTP 401              | Send bearer token; server rejects missing token | CH3      | Mixed  |
| POST chat session with invalid table token is rejected with HTTP 404                   | Propagate table-token error                     | CH1      | Mixed  |
| Internal chatbot complaints endpoint without X-Service-Token is rejected with HTTP 401 | Server-only service credential                  | —        | Server |

### features/chatbot/chatbot.feature

| Scenario title                                                                    | Frontend responsibility                                | Evidence | Status  |
| --------------------------------------------------------------------------------- | ------------------------------------------------------ | -------- | ------- |
| Chatbot widget displays starter quick replies, disclaimer, and input guardrails   | Rendered widget and input keyboard rules               | —        | Browser |
| Customer selects daily recommendation quick reply and can add menu from chat card | SSE parsing, cart application and rendered card        | CH3, P10 | Mixed   |
| Customer asks about spicy menu options via quick reply                            | Browser quick reply and external answer                | CH3      | Mixed   |
| Customer asks about restaurant opening hours via chatbot                          | Browser message and external answer                    | CH3      | Mixed   |
| Chatbot conversation persists across close-reopen and browser reload              | Bearer history and browser persistence                 | CH2, CH5 | Mixed   |
| Customer asks chatbot to add a menu item into the cart                            | Validate SSE cart operation against current cart       | CH3, P10 | Mixed   |
| Customer complaint in chatbot escalates to Cashier POS and can be marked handled  | Chat stream, cashier complaint feed and handle request | CH3, C6  | Mixed   |

### features/chatbot/complaints-security.feature

| Scenario title                                                                              | Frontend responsibility                                   | Evidence | Status |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                                     | Server auth policy                                        | —        | Server |
| Cashier is forbidden from Owner/Admin complaint history and summary endpoints               | Server role policy                                        | —        | Server |
| Cashier active complaints endpoint returns HTTP 200 without leaking customer chat summaries | Use limited cashier feed; server controls response fields | C6       | Mixed  |

### features/evaluation/forecast-and-ai-evaluation.feature

| Scenario title                                                                                                               | Frontend responsibility                                                         | Evidence | Status |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | -------- | ------ |
| Restock panel and Owner Dashboard match the 7-day Forecast API for ingredient ID, unit, period, prediction, and safety stock | Request seven-day forecast; exact cross-screen comparison needs browser/API run | I1       | Mixed  |
| Menu Chatbot passes 10 catalog questions and 10 out-of-scope questions and records provider and version evidence             | External model quality evaluation                                               | —        | Server |
| Pre-LLM Intent Router classifies and selects the target route before answering across at least 5 intents                     | External intent routing evaluation                                              | —        | Server |

### features/evaluation/pos-consistency-and-fefo.feature

| Scenario title                                                                                              | Frontend responsibility                                                                    | Evidence   | Status |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------- | ------ |
| QR table order matches identically across Customer Tracking, Cashier POS, and Receipt after cash settlement | Request public order, cashier detail and receipt; values need live cross-screen comparison | P1, C3, C5 | Mixed  |
| Two-batch FEFO ingredient deduction and Owner Dashboard revenue, tax, and HPP reconcile with zero variance  | Inventory and finance correctness belongs to backend; browser/API comparison remains E2E   | —          | Server |

### features/inventory/inventory-security.feature

| Scenario title                                                                  | Frontend responsibility                   | Evidence | Status  |
| ------------------------------------------------------------------------------- | ----------------------------------------- | -------- | ------- |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                         | Server auth policy                        | —        | Server  |
| Cashier GET <apiPath> is rejected with HTTP 403                                 | Server role policy and route guard        | G3       | Mixed   |
| Owner can read ingredients but is forbidden from Admin-only inventory mutations | Server role policy and read-only controls | —        | Browser |

### features/inventory/inventory.feature

| Scenario title                                                                                        | Frontend responsibility                                                     | Evidence | Status  |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | -------- | ------- |
| Admin opens the <section> inventory module                                                            | Browser route/rendering across seven sections                               | —        | Browser |
| Owner views warehouse stock in read-only mode without add-ingredient controls                         | Render read-only warehouse controls                                         | —        | Browser |
| Admin drills down into the first ingredient detail in warehouse                                       | Browser navigation and detail rendering                                     | —        | Browser |
| Add ingredient modal validates required name and threshold                                            | Ingredient schema                                                           | I4       | Mixed   |
| Admin creates a unique ingredient and finds it via warehouse search                                   | Search request construction; persistence is server-owned                    | I1       | Mixed   |
| New purchase draft form validates unselected ingredient                                               | Purchase form validation                                                    | I5       | Mixed   |
| Admin creates a purchase draft for a new ingredient, receives stock, and sees updated warehouse stock | Receive key retry and browser stock refresh; stock mutation is server-owned | I2       | Mixed   |
| Admin opens the first menu recipe editor                                                              | Browser navigation and editor rendering                                     | —        | Browser |
| Navigating to /inventory root redirects to /inventory/purchases                                       | Browser router redirect                                                     | —        | Browser |

### features/ordering/customer-ordering.feature

| Scenario title                                                                              | Frontend responsibility                                     | Evidence   | Status |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ---------- | ------ |
| Customer opens menu via valid table QR and completes a cash checkout                        | Table/catalog lookup, checkout request and browser tracking | P1, P2, P7 | Mixed  |
| Customer checks out without optional name using local 08 phone format                       | Phone normalization and checkout request                    | P13, P2    | Mixed  |
| Checkout form validates required and well-formed phone number                               | Phone schema                                                | P14        | Mixed  |
| Customer switches between menu category tabs                                                | Category filter plus rendered tabs                          | P12        | Mixed  |
| Customer searches menu items and sees empty state for unmatched keyword                     | Cross-category search and rendered empty state              | P11        | Mixed  |
| Customer increments, decrements, and removes an item from the cart                          | Table-scoped storage plus browser controls                  | P6         | Mixed  |
| Co-purchase recommendation strip appears after adding a menu item                           | Recommendation query plus rendered strip                    | P3         | Mixed  |
| Invalid table QR token shows not found feedback                                             | API error and browser feedback                              | P1         | Mixed  |
| Invalid order tracking token shows order not found feedback                                 | Order lookup and browser feedback                           | P1         | Mixed  |
| Table pending order anti-spam limit blocks the 4th unpaid order with HTTP 409 and cleans up | Preserve 409; limit enforcement belongs to backend          | P2         | Mixed  |

### features/ordering/order-idempotency-and-webhooks.feature

| Scenario title                                                                                                                            | Frontend responsibility                                                 | Evidence   | Status |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------- | ------ |
| Public order creation without Idempotency-Key is rejected with HTTP 400                                                                   | Frontend always supplies key; missing-key rejection is server policy    | P2         | Mixed  |
| Replaying an identical public order with the same Idempotency-Key returns X-Idempotent-Replay and rejects payload tampering with HTTP 409 | Retry key lifecycle frontend; replay/conflict server-owned              | P7, P8, P2 | Mixed  |
| Public QRIS order creation returns QRIS instructions or graceful QRIS_UNAVAILABLE based on local config                                   | Send payment method and surface API error; availability is server-owned | P2         | Mixed  |
| Unknown webhook provider is rejected with HTTP 404                                                                                        | Webhook endpoint is server-only                                         | —          | Server |
| Midtrans webhook rejects malformed payload and rejects cash order payment mismatch with HTTP 400                                          | Webhook verification is server-only                                     | —          | Server |

### features/platform/platform-admin.feature

| Scenario title                                                          | Frontend responsibility                                                    | Evidence      | Status  |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------- | ------- |
| Platform Admin logs in and views tenant list and AI assistant usage     | Separate platform session and API requests; browser rendering still needed | PL1, PL2, PL3 | Mixed   |
| Platform Admin searches tenants and opens tenant detail page            | Search params and browser navigation                                       | PL2           | Mixed   |
| Create tenant modal validates required restaurant and owner fields      | Owner field schema and modal rendering                                     | PL6           | Mixed   |
| Platform Admin drills down into a tenant AI assistant usage detail page | Tenant-scoped request and browser detail                                   | PL3           | Mixed   |
| Legacy platform route <legacyPath> redirects to /platform/tenants       | Browser router redirects                                                   | —             | Browser |

### features/platform/platform-security.feature

| Scenario title                                          | Frontend responsibility       | Evidence | Status |
| ------------------------------------------------------- | ----------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401 | Server platform authorization | —        | Server |

### features/platform/platform-sentiment.feature

| Scenario title                                                                         | Frontend responsibility                                         | Evidence | Status |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------- | -------- | ------ |
| Platform Admin views cross-tenant sentiment overview and tenant drill-down without PII | Aggregate/detail requests; PII exclusion is server-owned        | PL4      | Mixed  |
| Platform Admin switches sentiment overview across all period ranges                    | Period query construction and browser filter controls           | PL4      | Mixed  |
| Platform Admin triggers sentiment model reload from S3                                 | Request and error feedback; actual model reload is server-owned | PL5      | Mixed  |

### features/reporting/owner-reporting.feature

| Scenario title                                                                      | Frontend responsibility                                     | Evidence | Status |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------- | ------ |
| Owner opens the dashboard overview and sees all KPI and operational panels          | Report request and browser KPI rendering                    | M4       | Mixed  |
| Owner switches period presets and preserves period across drill-down links          | Tenant-local preset and report query                        | M9, M4   | Mixed  |
| Custom date range rejects reversed dates and ranges over 366 days                   | Date schema and server-error propagation                    | M11, M4  | Mixed  |
| Owner opens the finance and shifts reports                                          | Shifts request and browser report panels                    | M4       | Mixed  |
| Owner views AI assistant analytics and sees 30-day retention guard for older dates  | Retention validation and report request                     | M10, M4  | Mixed  |
| Restaurant Admin can access the AI assistant analytics page                         | Route guard and report request                              | G3, M4   | Mixed  |
| Paid cash order in cashier POS increments paid transaction count on Owner Dashboard | Cash settlement request; count reconciliation is server/E2E | C3, M4   | Mixed  |

### features/reporting/reporting-security.feature

| Scenario title                                                                    | Frontend responsibility                             | Evidence | Status |
| --------------------------------------------------------------------------------- | --------------------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                           | Server report authorization                         | —        | Server |
| Cashier GET <apiPath> is rejected with HTTP 403                                   | Server role policy and route guard                  | G3       | Mixed  |
| Admin is forbidden from owner financial reports but allowed on assistant report   | Server role policy and frontend role guard          | G3       | Mixed  |
| Owner GET with invalid date range <query> on <endpoint> is rejected with HTTP 400 | Client date validation and server-error propagation | M11, M4  | Mixed  |

### features/reviews/admin-reviews.feature

| Scenario title                                                                 | Frontend responsibility                                             | Evidence | Status  |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------- | -------- | ------- |
| Submitted review is scored by AI and Admin can override manual sentiment label | Manual-label request and browser controls; AI score is server-owned | P5       | Mixed   |
| Admin switches across all sentiment filters and triggers CSV dataset export    | Filter and export requests plus browser controls                    | P5       | Mixed   |
| Owner can inspect reviews in read-only mode without manual relabel actions     | Render review fixture with read-only controls                       | —        | Browser |
| Admin and Owner see the chat complaints history section on the reviews page    | Render history and role-scoped controls                             | —        | Browser |

### features/reviews/customer-review.feature

| Scenario title                                                                      | Frontend responsibility                                | Evidence | Status  |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------ | -------- | ------- |
| Review CTA is hidden before payment and appears after order is paid                 | Browser order-status conditional rendering             | —        | Browser |
| Customer submits a review with rating, tags, and comment and cannot submit twice    | Review request and duplicate error plus browser state  | P4, RV1  | Mixed   |
| Direct review link for an unpaid order blocks submission                            | Browser guard; backend payment eligibility             | RV2, P15 | Mixed   |
| Direct review link with an invalid order token shows not-found state                | Browser error state and server token lookup            | RV2, P15 | Mixed   |
| Customer submits a rating-only review and duplicate API submission returns HTTP 409 | Review request and duplicate error; backend uniqueness | P4       | Mixed   |

### features/reviews/reviews-security.feature

| Scenario title                                                             | Frontend responsibility                                     | Evidence | Status |
| -------------------------------------------------------------------------- | ----------------------------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                    | Server review authorization                                 | —        | Server |
| Cashier GET <apiPath> is rejected with HTTP 403                            | Server review role policy                                   | —        | Server |
| Owner cannot call Admin-only manual sentiment or retry-sentiment endpoints | Server review role policy; browser keeps mutation read-only | RV3, P15 | Mixed  |
| Public review POST rejects invalid rating <rating> with HTTP 400           | Server review validation                                    | —        | Server |
| Public review POST rejects unknown order token with HTTP 404               | Server order lookup                                         | —        | Server |

### features/security/isolation.feature

| Scenario title                                                                  | Frontend responsibility     | Evidence | Status |
| ------------------------------------------------------------------------------- | --------------------------- | -------- | ------ |
| Internal AI sentiment endpoint rejects requests without X-Service-Token         | Server-to-server auth       | —        | Server |
| Internal AI sentiment endpoint rejects requests with an invalid X-Service-Token | Server-to-server auth       | —        | Server |
| Unpaid order cannot receive a customer review via public API                    | Backend payment eligibility | —        | Server |

### features/settings/recommendation-security.feature

| Scenario title                                                                                    | Frontend responsibility                       | Evidence | Status |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                                           | Server settings authorization                 | —        | Server |
| Cashier is forbidden from recommendation curation settings but allowed on cashier recommendations | Separate API clients; server role policy      | M5       | Mixed  |
| Owner can view recommendation settings but cannot mutate category roles or menu companions        | Render read-only controls; server role policy | M5       | Mixed  |

### features/settings/settings-security.feature

| Scenario title                                                                               | Frontend responsibility                | Evidence | Status |
| -------------------------------------------------------------------------------------------- | -------------------------------------- | -------- | ------ |
| Unauthenticated GET <apiPath> is rejected with HTTP 401                                      | Server settings authorization          | —        | Server |
| Cashier GET <apiPath> is rejected with HTTP 403                                              | Server settings role policy            | —        | Server |
| Owner can read restaurant config but is forbidden from Admin-only categories and tables APIs | Browser role guard; server role policy | G3, M2   | Mixed  |

### features/settings/store-settings.feature

| Scenario title                                                                                 | Frontend responsibility                                       | Evidence | Status  |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------- | ------- |
| Owner opens the <section> store settings page                                                  | Browser role-based section rendering                          | —        | Browser |
| Tax rate form rejects invalid rate "<rate>"                                                    | Frontend tax schema plus browser validation                   | M6       | Mixed   |
| Admin opens the <section> store settings page                                                  | Browser section rendering                                     | —        | Browser |
| Admin searches products, validates empty category modal, and opens new product editor          | Product query and form schema plus browser controls           | M1, M7   | Mixed   |
| Admin searches QR tables and validates empty create table modal                                | Table query and browser modal controls                        | M1       | Mixed   |
| New product editor validates required fields and existing product editor loads curation panels | Product schema and recommendation request plus browser editor | M7, M5   | Mixed   |
| Navigating to /settings root redirects to /settings/restaurant                                 | Browser router redirect                                       | —        | Browser |

### features/smoke/health.feature

| Scenario title                                                                                          | Frontend responsibility                                 | Evidence | Status |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------- | ------ |
| Backend and AI services report healthy status                                                           | Service health is external to frontend                  | —        | Server |
| Multi-surface hostnames route to the right landing surfaces                                             | Host-context request plus browser navigation            | H1, G2   | Mixed  |
| Host context API resolves public, tenant, and platform surfaces and rejects unknown hosts with HTTP 404 | Server host routing and frontend unknown-host rejection | H1, H2   | Mixed  |

### features/staff/staff-security.feature

| Scenario title                                                                | Frontend responsibility                    | Evidence | Status |
| ----------------------------------------------------------------------------- | ------------------------------------------ | -------- | ------ |
| Unauthenticated GET /api/v1/staff is rejected with HTTP 401                   | Server staff authorization                 | —        | Server |
| Cashier sees zero staff accounts on GET and is rejected with HTTP 403 on POST | Server role policy and browser empty state | G3, M12  | Mixed  |
| Cross-role staff creation is rejected with HTTP 403                           | Server staff hierarchy policy              | —        | Server |

### features/staff/staff.feature

| Scenario title                                                             | Frontend responsibility                  | Evidence | Status |
| -------------------------------------------------------------------------- | ---------------------------------------- | -------- | ------ |
| Owner opens staff management and sees Admin scope with existing accounts   | Staff list request and browser role view | M3       | Mixed  |
| Owner create-Admin modal validates required fields                         | Staff schema and browser form            | M8       | Mixed  |
| Owner reset password and reset PIN modals reject invalid values            | Staff schema and browser form            | M8       | Mixed  |
| Admin opens staff management and sees Cashier scope with existing accounts | Staff list request and browser role view | M3       | Mixed  |
| Admin create-Cashier modal validates required fields                       | Staff schema and browser form            | M8       | Mixed  |
