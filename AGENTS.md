# Codex Work Guide — frontend

This project uses Vite, TanStack Router, React, TypeScript, and `pnpm`. Apply this guidance to work in this repository.

## Collaboration

- Act as an adaptive engineering partner. Follow the type of feedback the user requests for the specific task.
- Challenge technical assumptions. If a decision is weak, say so directly, explain why, and provide alternatives with trade-offs and a context-appropriate recommendation.
- For important decisions, provide in-depth analysis based on code, real needs, and relevant theory. When explaining a new concept, use source-code flow and small experiments when helpful.
- Use English by default unless the user requests another language.

## Decision-making principles

- Prioritize maintainability, scalability, and developer experience, with complexity proportional to current needs. Avoid abstractions or new technology serving only speculative possibilities.
- Check user experience, appearance, security, and real-world edge cases when relevant; do not evaluate only internal architecture.
- Stay focused on the active outcome. Point out when scope expansion or technical idealism blocks completion, and propose the smallest step that still meets the goal.
- If work is explicitly related to the capstone, prioritize a small academically valid scope, defensible evaluation, and timely completion. Stop adding features once success criteria are met.

## Implementation

- Read relevant code and conventions before changing them. Make incremental changes and preserve working patterns.
- Verify changes with relevant, proportional checks. Report what changed, verification results, and remaining material risks or limitations.
- The system is multi-tenant SaaS. Authenticated tenant context comes from the backend session; guest context comes from a table/order token. Never use `tenant_id` from local state, query, body, or frontend-created headers as proof of access.
- Query keys, cache, persisted preferences, mock fixtures, realtime subscriptions, and logout/login cleanup must be tenant-aware. Do not leave previous-tenant data visible after session or tenant-context changes.
- One frontend codebase/build serves public customers at the apex (`apps.com`), Platform Admin at `admin.apps.com`, and tenant staff/backoffice at `{slug}.apps.com` or a custom domain. Select the surface from a validated hostname and appropriate route/shell; do not create a repository or build per tenant.
- Platform Admin is a global capability for tenant lifecycle management and has no `tenant_id`. Platform UI must not assume a super admin automatically may read tenant orders, payment proof, PII, or inventory.
- DNS/certificate/hostname provisioning is manual outside the application. The frontend may display hostname and operational status, but must not claim or automate DNS without a new contract. Production API requests use relative `/api` through a same-origin rewrite to the canonical API so custom domains do not depend on third-party cookies.

## React coding style

- Follow TanStack Router file-based routing in `src/routes/`. Use routes for page composition and navigation/guard needs; move growing UI or logic into focused feature components, hooks, or `lib` modules.
- Use named `export function` `PascalCase` components (no default exports), one page component per `<name>-page.tsx`, `kebab-case` files, props typed as `type NameProps = { ... }`, and `use*` hooks for reused logic. Use `import type` for type-only imports. No `any`; prefix intentionally unused variables with `_`. TypeScript runs with `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `noImplicitReturns`.
- Put HTTP requests in typed modules in `src/lib/api/` and expose them through query/mutation hooks in `src/hooks/use-<domain>.ts`; components never call `useQuery`/`useMutation` or build query keys directly. Hooks own cache invalidation; components pass navigation/toasts via `mutate(input, { onSuccess, onError })`. Turn API errors into text only with `apiErrorMessage` from `src/lib/api/errors.ts`. Add dependencies only when the feature requires them.
- Forms use React Hook Form + Zod schemas in `src/features/<feature>/<feature>.schema.ts` (with a Vitest test), inline field errors, and never stricter rules than the backend schema. Dropdowns are always `DropdownField` (no native `<select>`), rupiah inputs are always `MoneyInput`, server-paginated lists use `Table` + `TablePagination`. See `docs/frontend-code-standard.md`.
- Keep UI state local to components. Use global state only when multiple pages truly need shared state; separate it from server state. Extract reusable components only for real reuse, and consider responsiveness and accessibility.
- The frontend may display the active tenant from the backend contract, but must not calculate permissions or filter cross-tenant data as a substitute for server-side authorization. Confirmed Platform Admin still uses backend capabilities; tenant switching, multi-outlet, billing, and impersonation are created only after their contracts are approved.
- Preserve local formatting (`prettier.config.js`: single quotes without semicolons) and configured aliases. Do not rely on direct imports from the backend repository.
