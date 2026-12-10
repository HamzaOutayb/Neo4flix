# Neo4flix frontend

The Angular 22 app provides Discover and account access. Browse, Recommendations, Watchlist, and rating history explain their current availability.

## Run locally

Build and start the backend with `docker compose up -d --build` from the repository root. Then run the following from `frontend/`.

```bash
npm ci
npm start
```

Open http://localhost:4200/. Angular proxies `/api/**` to `http://127.0.0.1:8080`. Set `NEO4FLIX_GATEWAY_URL` before running `npm start` to use a different gateway.

For production, run `npm run build` and serve `dist/frontend/browser/` from the same origin that forwards `/api/**` to the gateway. Resolve client-side routes to `index.html`. The browser API base is set in `src/environments/environment.ts`.

Run `npm test -- --watch=false` for the unit tests.

## API capability map

| Feature | Endpoint or gateway prefix | Method | Implementation | Frontend |
| --- | --- | --- | --- | --- |
| Sign in | `/api/v1/auth/login` | POST | User service verifies email and password. Returns 200 and `{ token }`. | Available |
| Registration | `/api/v1/auth/register` | POST | User service accepts email, username, and password. Returns 201 and `{ token }`. | Available |
| Movie list, search, filters, details, and artwork | Gateway forwards `/api/v1/movies/**` | — | Movie service imports records and poster URLs into Neo4j. It has no REST handlers or artwork-serving route. | Browse availability page |
| Ratings and rating history | Gateway forwards `/api/v1/ratings/**` | — | Service has no REST handlers. | Availability in Account |
| Recommendations | Gateway forwards `/api/v1/recommendations/**` | — | Service has no REST handlers. | Recommendations availability page |
| Profile read and updates, watchlist | Gateway forwards `/api/v1/users/**` | — | User service has authentication handlers only. | Current sign-in email and Watchlist availability |

The gateway resolves service instances through Eureka. The auth API issues a one-hour JWT in the response body. The frontend keeps it in the current browser tab’s session and signs out locally. Registration requires at least eight characters, an uppercase letter, and a symbol or punctuation mark. The auth controller can return a Spring Problem Detail for invalid credentials, duplicate accounts, or password policy failures.

The [design system](design-system/neo4flix/MASTER.md) records the visual direction and artwork sources.
