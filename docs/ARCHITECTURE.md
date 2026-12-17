# HealthTrack architecture

The `src/app/(workspace)` route group shares authenticated navigation without changing public URLs. Pages and mutations still perform their own authorization and ownership checks. Interactive navigation lives in `WorkspaceShell` and page data remains on the server.

Next.js App Router renders the application. Server Components use domain services for reads and Server Actions or Route Handlers for mutations. Client Components handle interactive input and receive explicit display data. Database and authentication code run on the server. Pages that read session or health information use request-time rendering inside a Suspense boundary.

`src/lib/db.ts` creates the Prisma client lazily and reuses the MariaDB connection pool across requests. Runtime traffic uses the DML account. Prisma CLI migrations use separate credentials. Services receive the authenticated user ID from the server-side session and apply it to all user-owned queries. Shared catalog entries and private user foods require explicit visibility checks. Transactions cover related writes such as a saved diet and its meals.

Profile, nutrition, diet planning, fitness and report processing each have their own validation and domain services. Health and nutrition calculations are deterministic functions with explicit units and versioned rules. The calculation layer is independent of React, OCR and network services. Server code validates inputs, enforces medical exclusions and records which rule versions produced a persisted plan.

Medical file storage and local extraction stay outside the frontend. Access to an original or derived report must check both authentication and ownership. Extraction yields editable candidates, and only a user-confirmed value is treated as verified. API and action errors use user-facing messages without including query details, credentials or medical contents.

Vitest covers deterministic rules and persistence contracts. Playwright covers normal authenticated workflows when the corresponding routes are available. Development and test records use synthetic data.
