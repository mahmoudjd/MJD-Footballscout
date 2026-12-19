# Design implementation · Web design v2

The [follow-up review](docs/WEB_DESIGN_REVIEW.md) covers the changes on `codex/web-design-v2-completion`, browser checks and remaining verification limits. See the [feature plan](docs/WEB_FEATURE_PLAN.md) for proposed work.

Branch: `feat/web-design-v2` · Reference: [`docs/web-design-v2`](docs/web-design-v2/README.md) (templates unchanged) · Scope: `web-app/` only (no backend, API, auth logic or native app changes).

## Plan

1. **Design system** – tokens in `web-app/src/app/globals.css`, fonts in `app/layout.tsx`.
2. **Shared components** – `components/ui/*`, `components/layout/*`.
3. **Shell** – header, desktop nav, mobile tab bar, footer.
4. **Pages** – Home → Players/Search → Player profile → Compare → Watchlists → Squad builder → Recruitment → Account/Auth → Help/Legal → system states.
5. **QA** – `npm run typecheck`, `npm run lint`, `npm run build`, browser check at 320–1920 px against the templates.

## Design system

The UI is written against Tailwind's `emerald`, `lime` and `stone` scales. Remapping those scales reskins every component at once, so class names stay stable while the palette changes.

| Token | Value | Use |
| --- | --- | --- |
| `emerald-950` | `#141a19` | Ink: text, headings |
| `emerald-700` | `#006c49` | Brand / filled buttons (`.btn.dark`) / logo |
| `emerald-600` | `#007851` | Accent: active nav, tabs, focus of data |
| `emerald-50` | `#eef6f1` | Hover and tinted surfaces |
| `lime-*` | mint `#f2f7f4`–`#34b27e` | Former volt highlight; dark text stays readable |
| `stone-500` | `#5e6865` | Secondary text |
| `stone-200` | `#e2e8e5` | Lines and card borders |
| `stone-50` | `#f5f7f6` | Quiet surfaces, search field |
| Danger | `#bd2032` / text `#b42230` / bg `#ffe8eb` | Destructive actions, errors |
| Focus | `#3888fa` outline, 3 px | All interactive elements |
| `--font-display` | Barlow Condensed 700/800, uppercase | `h1`, `h2`, brand, big numbers |
| `--font-sans` | Archivo | Body, navigation, tables, forms |
| Radius | 12 px cards, 9 px buttons/fields, 6 px tags | |
| Shadows | none on cards; only floating layers (dialog, menus, select) | |
| Content width | 1330 px (`appShellWidthClassName`) | |
| Breakpoint | desktop nav from `lg` (1024 px); mobile tab bar below | |

## Route → template mapping

| Route | Templates (`docs/web-design-v2/…`) | Status |
| --- | --- | --- |
| `/` | `guest.html`, `index.html` | done (guest hero; signed-in radar row, figures, rankings, workspace) |
| `/search` | `search.html`, `limit.html` | done (form, result rows; limit/notice states use StatusState) |
| `/players` | `players.html`, `admin.html`, `empty.html` | done |
| `/players/[playerId]` | `player.html`, `attributes.html`, `career.html`, `similar.html`, `scouting.html`, `history.html`, `player-not-found.html` | done (tabs stay client-side, URL unchanged) |
| `/compare` | `compare.html`, `results.html` | done (picks in players table, leaders in score colours) |
| `/watchlists` | `watchlists.html`, `watchlist-new.html`, `watchlist-edit.html` | done (new/edit inline instead of separate pages: no new routes) |
| `/shadow-team` | `shadow-team.html`, `squad-new.html` | done (pitch, slots, tags) |
| `/recruitment` | `recruitment.html`, `candidate.html`, `templates.html`, `replacements.html`, `alerts.html`, `fit.html` | done (stats card, add form, pipeline columns; tools panel restyled by tokens) |
| `/help` | `help.html`, `help-faq.html`, `help-news.html` | done (anchor tabs keep `#faq` deep links) |
| `/profile` | `profile.html`, `security.html`, `mfa-setup.html`, `mfa-active.html`, `danger.html` | done (heading, underline tabs, flat sections) |
| `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email` | `login.html` … `unverified.html` | done (shared AuthCard = `.authbox`) |
| `/privacy`, `/terms`, `/cookies`, `/impressum`, `/delete-account` | same names | done (legal tabs + `.legal` card, nested `<main>` removed) |
| Global states | `loading.html`, `error.html`, `not-found.html`, `login-required.html` | done (`PageState`) |

## Progress

- [x] Branch, plan, mapping
- [x] Palette remap, Barlow Condensed, white background, no page grid/gradients
- [x] Header (brand mark, text nav with green underline, search field + ⌘K, help, avatar), mobile tab bar, footer
- [x] Panel, Button, Chip/tag, Tabs (underline), Input, Textarea, Select, Dialog, Dropdown, StatusState, StatTile, SectionHeader (flat), Text display variants
- [x] App-wide sweep: card gradients → flat, card shadows removed, radii 12 px
- [x] Pages (see mapping)
- [x] Typecheck, lint, Prettier on changed files
- [x] Production build with Webpack. The default Turbopack build still encounters a local port restriction.
- [ ] Browser QA with real data (needs local backend)

## Design decisions

- **Real data only.** Template demo players, trend lines and invented stats are not copied. Where the backend has no data for a template element, the element is omitted or shows a neutral fallback.
- **Header search** opens local matches via `/search?query=…`. ⌘K and Ctrl+K focus the desktop field or open the search page on compact screens. The directory also filters by name, club and country.
- **Button variants** follow the templates: only filled green, outlined white, red text and filled red exist. `secondary` renders like `primary`.
- **Section headers** are plain title rows (template `.heading`); the `icon` prop stays for API compatibility but is not rendered.

## Fixed issues

- Legal pages and the squad builder use the single `main` in the root layout.
- Labels of inactive nav items hidden between 768–1279 px – fixed: desktop nav starts at 1024 px with visible labels, mobile tab bar below.

## Search debounce and N+1 review

- `/search` local matches were already debounced (300 ms, `useDebounce`). The server search stays submit-only on purpose: it calls the external data provider.
- Added debounce (250 ms) to the player pickers that scan the whole player list per keystroke: Compare (`ComparePageView.tsx`) and Squad builder (`ShadowTeamPageView.tsx`). The players page filters were already debounced.
- **N+1 fixed:** `searchPlayers` (`server/src/modules/players/players.controller.ts`) ran one `findOne` per search result. Now a single `find({fullName: {$in: …}})` plus a map.
- **Over-fetching fixed:** `/players/advanced`, `/players/compare`, `/players/:id/similar` and `/shadow-teams/:id` loaded every player with transfers, titles, awards and attributes. They now use the shared `PLAYER_LIST_PROJECTION` (`player.model.ts`), as `/players` already did. Only `/players/:id` returns those arrays, and both clients load profiles from there.
- Watchlists, recruitment and squads already batch related players with `$in`. The onboarding mail loop claims users one by one on purpose (atomic claim).

## Security review (OWASP Top 10:2025, static)

Scope: `server/src`, `web-app/src`. Static read; runtime, deployed headers and dependency CVEs not assessed.

| ID | Finding | Severity / confidence | Status |
| --- | --- | --- | --- |
| A01-001 | Open redirect after credentials login: `LoginPageView` passed `?callbackUrl=` unchecked to `router.push` (CWE-601). | Medium / High | **Fixed** – `lib/safe-callback-url.ts` allows only same-origin paths (rejects `https://…`, `//…`, `/\…`, `javascript:`). |
| A07-001 | `verifyGoogleIdToken` accepted any token audience when no client IDs were configured (route already returned 503 in that case). | Low / High | **Fixed** – fail closed. |
| A06-001 | `POST /search` needs no login. It triggers provider calls and refreshes stored players. Limited per IP and globally. The native app calls it without a token. | Medium / High | Open – require `activeAuthMiddleware` together with a native-app update. |
| A08-001 | `POST /players` stores client-supplied player data (schema-validated) in the shared database. Any user can add fabricated players. | Medium / High | Open – re-fetch the player server-side from the provider by its source id instead of trusting the body. |
| A01-002 | `GET /players/:id/reports` returns every user's reports, including private notes, to any signed-in user. The native app shows them; the web app shows only the summary and the user's own report. | Medium / High | Open – product decision: return only the caller's report plus the aggregate summary. |
| A02-001 | Public `GET /players/advanced` scans the full collection per request without rate limit. | Low / Medium | Open – add a rate limiter or server-side pagination. |

Checked without finding: ownership filters on watchlists, squads, recruitment and report edit/delete; JWT algorithm pinning, token type, auth version and refresh rotation; bcrypt hashing; random token generation; rate limits on auth routes; Zod validation before Mongo queries; image host allowlist; baseline security headers. Git history contains a removed `server/.env` with a local MongoDB address only (no credentials).

## Changed and new components

New: `components/ui/detail-list.tsx` (DetailList, CardSection), `components/ui/stats-card.tsx`, `components/ui/page-state.tsx`, `components/layout/legal-tabs.tsx`, `features/watchlists/components/add-to-watchlist-menu.tsx`, `features/profile/components/profile-components/skill-radar.tsx`, `lib/safe-callback-url.ts`, home `radar-row`, `player-rankings`, `workspace-overview`.
Reworked: header, mobile tab bar, footer, all `components/ui/*` primitives, PlayersTable/PlayerTableRow (optional extra column), profile header/info/tabs, compare selection, watchlists, squad pitch, recruitment, account, help, auth card, legal layout, 404, error, login-required.

## Tests

| Check | Result |
| --- | --- |
| `npm run typecheck` (web-app) | pass |
| `npm run lint` (web-app) | pass, 0 warnings |
| Prettier on changed files | pass (7 untouched files were already unformatted on `main`) |
| `npx tsc --noEmit` (server) | pass |
| `npm test` (server) | 62/63 pass; the failing test needs a local port (`listen EPERM` in the sandbox), unrelated to the change |
| `safeCallbackUrl` self-check | pass (relative paths kept; `https://`, `//`, `/\`, `javascript:` rejected) |
| Web production build | `SKIP_ENV_VALIDATION=1 npm run build -- --webpack` passed. Turbopack encountered `EPERM` while binding a local port for CSS processing. |
| Browser, desktop 1440 px and mobile ~490 px | guest home, login, privacy, help, 404, players (API down → error state) render as in the templates |
| Local stack (MongoDB + server `dev:local` + web `dev:local`) | signup, local email verification, login with `callbackUrl` redirect, dashboard, watchlists (board created), squad builder, recruitment, profile render with real API responses, desktop and 375 px |
| Web scraper (`SCRAPERS_ENABLED=true`, local only) | pipeline runs and fails safely (empty result, UI empty state), but both sources block the server: BeSoccer HTTP 403, Playmakerstats Cloudflare challenge. Not bypassed. |

Fixed during local QA: account email no longer title-cased (`capitalize` now applies to the role only); Squad builder and Recruitment tab titles no longer repeat the site suffix.

## Open points

- Confirm the default Turbopack build in CI with local port binding available.
- Player data: the local database has no players and both scraper sources block requests. Set `API_FOOTBALL_KEY` in `server/.env.development.local` (licensed source) to import players and test profile tabs, compare and similarity. Browser QA with player data needs MongoDB and `server/.env.development.local` (see `LOCAL_DEVELOPMENT.md`): dashboard, profile tabs, compare, watchlists, squad builder, recruitment.
- Unused files that can be deleted (no importers left; deletion was not possible in the agent sandbox): `web-app/src/components/common/image-background.tsx`, `web-app/src/components/ui/player-spotlight-list.tsx`, `web-app/src/features/profile/components/profile-components/ProfileInfoItem.tsx`.
- Security findings A06-001, A08-001, A01-002, A02-001 need product decisions or a native-app update (see table above).
