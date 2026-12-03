# VANTAGE Telegram bot

Standalone `python-telegram-bot 22.3` service for VANTAGE. It is deliberately
separate from the Django backend and talks to it only through the approved
Internal API:

| Flow | Backend call |
| --- | --- |
| Registration | `POST /api/internal/users/register/` |
| Registration check | `POST /api/internal/users/check-registration/` |

Both requests carry the shared `X-Internal-Bot-Key` header. The bot never
touches the database, never stores passwords, and never duplicates backend
validation rules.

## Menu

The five buttons and their layout come verbatim from `PROJECTS.md`:

1. `Ro'yxatdan o'tish`
2. `Adminga murojaat qilish`
3. `Ro'yxatdan o'tish qoidalari`
4. `Ta'riflar`
5. `Ro'yxatdan o'tkanimni tekshirish`

The registration flow collects `Username`, `Login`, then `Parol`. The password
step is required because the Internal API needs a password and the rules text
tells users to invent all three values. The bot sends the values to Django and
shows the backend result; all length/letter/digit/duplicate checks stay on the
backend.

Because registration replies contain the chosen login and password, the bot
only serves **private chats**. Group and channel updates are rejected before
any menu handler runs.

The registration-check flow collects `Login` and `Parol`, sends the user's
Telegram ID automatically, and shows a generic failure for unknown logins,
wrong passwords, mismatched Telegram IDs, and inactive accounts.

## Configuration

Copy `.env.example` to `.env` for local development, or set the variables in
the Render dashboard:

| Variable | Required | Meaning |
| --- | --- | --- |
| `BOT_TOKEN` | yes | BotFather token |
| `BACKEND_BASE_URL` | yes | Django origin, e.g. `https://vantage-backend.onrender.com` |
| `INTERNAL_BOT_API_KEY` | yes | Same value as the backend service |
| `ADMIN_USERNAMES` | recommended | Comma-separated admins; `@name`, `name`, and `t.me/name` accepted |
| `REQUEST_TIMEOUT_SECONDS` | no | Backend timeout, default `10` |
| `PORT` | Render | Starts the `/health` HTTP endpoint when present |
| `LOG_LEVEL` | no | Default `INFO` |

`.env` is ignored by git. Never commit a real token or key.

## Local run

From the repository root:

```powershell
.\.venv\Scripts\python.exe -m pip install -r bot\requirements.txt
$env:BOT_TOKEN = "..."
$env:BACKEND_BASE_URL = "http://127.0.0.1:8000"
$env:INTERNAL_BOT_API_KEY = "..."
$env:ADMIN_USERNAMES = "@ADMIN1_ID,@ADMIN2_ID"
.\.venv\Scripts\python.exe bot\main.py
```

## Render

Create a second Render Web Service pointing at this repository:

- **Build command:** `pip install -r bot/requirements.txt`
- **Start command:** `python bot/main.py`
- **Environment:** the variables above; `BACKEND_BASE_URL` must point to the
  Django service and `INTERNAL_BOT_API_KEY` must match it.
- Render provides `PORT`; the bot serves `GET /health` (also `/` and
  `/healthz`) for Render and Instatus while long polling runs.

Long polling is used instead of a webhook, so no public webhook URL or
Telegram secret token is needed. The health server runs in a daemon thread and
does not block the asyncio event loop.

## Tests

Mocked tests (no network, no Telegram, no Django):

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s bot\tests -t bot -v
```

They cover the exact API request/response contract, timeouts, connection
errors, malformed responses, all five menu buttons, both flows, validation
error mapping, admin username normalization, and the local health endpoint.

Real integration test (opt-in, creates one user in the target backend):

```powershell
$env:BOT_INTEGRATION_BASE_URL = "http://127.0.0.1:8123"
$env:BOT_INTEGRATION_API_KEY = "<backend INTERNAL_BOT_API_KEY>"
.\.venv\Scripts\python.exe -m unittest discover -s bot\tests -t bot -v
```

Only point the integration test at a disposable/test backend. It generates a
login starting with `botit_`.

## Notes

- `PROJECTS.md` lists the check endpoint as `GET`; the approved backend contract
  is `POST` because credentials must not appear in URLs. The bot uses `POST`.
- The `Ta'riflar` message replaces `PROJECTS.md`'s internal placeholder
  `Siz subsciption.user.plan ta'rifidasiz` with a user-facing explanation of
  the Free and VIP plans. No subscription endpoint or logic was added.
- The bot does not implement Telegram Mini App authentication.
