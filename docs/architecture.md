# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Use route-specific React components and the shared API client with explicit loading, empty, success, and accessible error states.
- Presentation tier decision: Implement route components in the React tier after API behavior exists. Use the shared API client and render loading, empty, success, and accessible error states.
- Logic tier decision: Keep Express routes under `/api/` and place validation and business behavior in service functions.
- Data tier decision: Implement Mongoose validation and stable, non-destructive seed behavior in the data tier first.
- Activity tracking approach: Implement activity ID/reference validation and creation after the data models and team/user seed records exist.
- Team management approach: Implement team-name validation and member handling after Mongoose team validation is established.
- Leaderboard approach: Implement point aggregation in the service tier after activity records can be created.
- Workout suggestions approach: Implement suggestions by matching a user's goal or recent activity after data and activity behavior are available.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` - Failures indicate missing Mongoose field requirements or broken seed/upsert membership behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend` - Failures indicate missing route/service behavior for validation, teams, activities, leaderboard totals/ranks, or workout reasons.
- Frontend command: `npm test --prefix octofit-tracker/frontend` - Failures indicate missing API rendering or loading, empty, success, or accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` - Failures indicate TypeScript or backend build problems.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` - Failures indicate TypeScript or Vite production build problems.
