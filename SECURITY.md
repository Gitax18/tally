# Security policy

## Reporting a vulnerability

Please do not report security problems in public issues, discussions or pull requests.

Report them privately through GitHub instead: open the repository's **Security** tab and choose
**Report a vulnerability**, or go straight to
<https://github.com/Gitax18/tally/security/advisories/new>.

Please include:

- what an attacker could do, and what they need first (for example, network access only, or a
  dashboard session);
- the steps to reproduce it, or a proof of concept;
- the version or commit you tested.

You can expect an acknowledgement within a few days. Once the problem is confirmed, a fix is
prepared privately and released, and the advisory is published with credit to you unless you
prefer otherwise.

## Supported versions

tally is young: fixes go into the latest release on `main` only.

## Scope

In scope: the Go service (tracker, event endpoint, `/v1` API), the dashboard in `web/`, and the
deployment files in this repository.

Out of scope:

- **Forged analytics events.** The event endpoint has to be public, so anyone can send made-up
  pageviews for a site whose ID they know. The hostname check, bot filter and rate limit only
  limit this; see [Known limitations](#known-limitations) below.
- Problems in Heroku, Vercel, Postgres or other third-party services themselves.
- Denial of service through sheer request volume.

## How tally is protected

tally has a small attack surface on purpose: two public endpoints for the tracker, and a private
API that only the dashboard's server calls. This is what protects each part.

| Area | Protection |
|---|---|
| Dashboard sign-in | One password, stored only as a scrypt hash (N = 2^15, r = 8, p = 1, random 16-byte salt) and checked by the service. 5 attempts per minute per address |
| Dashboard session | A signed (HS256) token in an `httpOnly`, `SameSite=Lax` cookie, `Secure` in production, valid for 30 days. Every page except `/login` and every API route checks it |
| Dashboard to service | `Bearer API_SECRET`, at least 32 characters, compared in constant time. Calls are server to server; the secret never reaches a browser |
| Browser hardening | A per-request Content-Security-Policy with a nonce and `strict-dynamic`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, a same-origin referrer policy and opener policy, and `noindex` |
| Event intake | Bodies over 2 KB are refused; at most 30 requests per 10 seconds per address (per /64 for IPv6); the site must exist; the page's hostname must be the site's domain or a subdomain; known bots are dropped; only `http` and `https` URLs |
| Client address | On Heroku, the last `X-Forwarded-For` entry, which the router appends. Earlier entries are set by the client and are ignored |
| Database queries | Dimensions map to fixed, whitelisted column names. Filter and search values only ever reach SQL as bind parameters |
| Errors | Internal errors are logged and answered with a generic message |
| Data minimisation | No IP addresses, user agent strings or cookies are stored; only today's and yesterday's visitor salts exist; old data is deleted on a schedule |

## Known limitations

> [!WARNING]
> The event endpoint is public, as every client-side analytics endpoint must be. Anyone who reads
> your page source can send made-up pageviews for your site with a matching URL. The hostname check,
> bot filter and rate limit stop casual abuse, but treat the numbers as good estimates, not audited
> figures.

- **`API_SECRET` is a master key.** It can read everything and create, change or delete sites.
  Keep it only in your Heroku and Vercel settings, and rotate it by setting a new value in both.
- **One account, no second factor, no per-session sign-out.** Changing `SESSION_SECRET` signs out
  every browser. Use a long, random password.
- **The sign-in limit is per address and per process.** An attacker with many addresses gets more
  attempts, which is another reason for a long password.
- **Your hosting platform keeps its own logs.** Heroku's router logs include client IP addresses.
- **TLS is the platform's job.** The service speaks HTTP behind Heroku's router; always use `https`
  URLs for the snippet and for `API_URL`.

For how tally handles visitor data, see [docs/privacy.md](docs/privacy.md).
