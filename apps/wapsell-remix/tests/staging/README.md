# Staging browser smoke

This suite targets an already-running Wapsell staging deployment. It does not
start the local dev server and does not start or use the Playwright mock API.

## Run

From `apps/wapsell-remix`:

```bash
STAGING_BASE_URL=http://127.0.0.1:18601 npx playwright test --config=playwright.staging.config.ts
```

On Windows PowerShell:

```powershell
$env:STAGING_BASE_URL = "http://127.0.0.1:18601"
npx playwright test --config=playwright.staging.config.ts
```

Install the Chromium browser first if it is not already available:

```bash
npx playwright install chromium
```

## Scope

The initial suite is intentionally read-only. It verifies:

- SSR response and rendered content for the login route;
- direct navigation and reload of the password-recovery deep link;
- client navigation between login, recovery and registration.

It does **not** prove credential authentication, tenant isolation, product CRUD,
inventory, sales, payments, messaging, uploads, or persistence. Those require
dedicated seeded test identities and isolated test data, and must be added as
separate business journeys before the migration is accepted.

## Safety and evidence

- Point only to the isolated staging environment; never production.
- Do not put credentials, tokens, cookies, or database URLs in test source or
  command-line arguments.
- Capture the tested Git SHA, staging image digests, test report, and failure
  traces for every run.
- A passing run against an older staging image is not evidence for a newer
  candidate SHA.
- The current staging host must first be rebuilt from the exact approved
  candidate commit. This suite must not be treated as proof that this has
  happened.
