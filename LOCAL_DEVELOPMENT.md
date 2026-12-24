# Local development

The local configuration uses an isolated MongoDB database and does not overwrite deployment credentials.

## Addresses

- Web app: `http://localhost:3002`
- Backend: `http://localhost:8080`
- MongoDB: `mongodb://127.0.0.1:27017/MJD_FootballScout_Local`

## Start

Open two terminals from the repository root.

Terminal 1:

```bash
cd server
npm run dev:local
```

Terminal 2:

```bash
cd web-app
npm run dev:local
```

Then open `http://localhost:3002`.

## Login

Google OAuth is intentionally disabled in the local test configuration. A local test account is available:

- Email: `scout@mjd.local`
- Password: `Scout123!`

## Password Reset

In local development, the forgot-password response includes a local reset link so the complete flow can be tested without an email provider.

For production email delivery, configure these backend variables:

- `RESEND_API_KEY`
- `PASSWORD_RESET_FROM_EMAIL`, for example `MJD Football Scout <noreply@example.com>`
- `CLIENT_URL`, used to create the reset link

Reset links expire after 30 minutes and can be used only once.

## Account Deletion

`DELETE /auth/me` permanently deletes the user document, all sessions, watchlists, shadow teams, scouting reports and recruitment data. A new collection with a `userId` must be added there. Documents with `isActive: false` are blocked accounts, including those deactivated before permanent deletion was introduced.
- Role: `user`

You can also create additional accounts on `/signup`.

Automatic player updates are disabled locally. For the [local Transfermarkt catalogue](server/READme.md#transfermarkt-suchkatalog), run `npm run transfermarkt:sync` followed by `npm run performance:sync` and `npm run websites:sync` in `server/`. The API reloads changed files on the next access. If the default table is missing, it downloads the base player table into memory for 24 hours. Statistics, MJD Elo, honours and official websites still require the local imports.

Submitted searches check MongoDB and Transfermarkt first. If neither supplies a direct match, the server queries TheSportsDB and the configured API-Football source in parallel. TheSportsDB needs no personal key. A suspended API-Football account pauses requests to that provider for 15 minutes. An unavailable provider does not discard other results. Docker builds include the base player table by default.

Only Save inserts a player. The profile update and admin bulk update can link older profiles by name and consult online providers when the catalogue has no match. Spelling suggestions are for search only. Ambiguous matches leave the saved profile unchanged.

The optional [PlayerElo API](https://playerelo.football/api-access) adds a separate rating on submitted, signed-in searches. Set `PLAYERELO_API_KEY` in `server/.env.development.local` and restart the API. Leave the key empty to run locally without this service. If the catalogue has no matches, submitting a search also checks the existing fallback providers.
# Email and MFA

See [EMAIL_AUTH_SETUP.md](./EMAIL_AUTH_SETUP.md) for local email previews, Resend configuration and MFA encryption keys.
