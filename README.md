<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.png">
    <img alt="tally: self-hosted, cookie-free web analytics" src="docs/assets/banner-light.png" width="100%">
  </picture>
</p>

<p align="center">
  <a href="https://tally.gitanshu.me"><img alt="Website: tally.gitanshu.me" src="https://img.shields.io/badge/website-tally.gitanshu.me-087c72?style=flat-square"></a>
  <a href="https://github.com/Gitax18/tally/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Gitax18/tally/ci.yml?branch=main&style=flat-square&label=CI&logo=githubactions&logoColor=white"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-087c72?style=flat-square"></a>
  <img alt="Tracker: 807 bytes gzipped" src="https://img.shields.io/badge/tracker-807%20B%20gzipped-087c72?style=flat-square">
  <img alt="Cookies: none" src="https://img.shields.io/badge/cookies-none-087c72?style=flat-square">
</p>

<p align="center">
  <a href="https://tally.gitanshu.me">Website</a> &nbsp;&middot;&nbsp;
  <a href="#features">Features</a> &nbsp;&middot;&nbsp;
  <a href="#self-hosting">Self-hosting</a> &nbsp;&middot;&nbsp;
  <a href="#development">Development</a> &nbsp;&middot;&nbsp;
  <a href="#documentation">Docs</a>
</p>

**tally** is small, self-hosted web analytics. It shows how many people visit your websites, which
pages they read and how they found you, without cookies, consent banners or anything that follows
people around the web. You run your own copy, so the numbers belong to you.

<p align="center">
  <a href="https://tally.gitanshu.me"><img alt="See it live at tally.gitanshu.me" src="https://img.shields.io/badge/See%20it%20live-tally.gitanshu.me-087c72?style=for-the-badge"></a>
  &nbsp;
  <a href="docs/getting-started.md"><img alt="Host your own copy, step by step" src="https://img.shields.io/badge/Host%20your%20own-step%20by%20step-111111?style=for-the-badge"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-dark.png">
  <img alt="The tally dashboard: six metrics with their change against the previous period, a chart of the last 30 days, and panels for sources, pages, countries and devices" src="docs/screenshots/dashboard-light.png">
</picture>

## Features

- **One line per site.** Paste a script tag into your pages; single-page apps work without extra setup.
- **The numbers that matter:** visitors, visits, pageviews, bounce rate and engaged time, each
  compared with the previous period.
- **Where visitors come from:** sources, referrers and campaign links (`utm_*`, `ref`), plus
  pages, countries and devices.
- **Click to filter**, any period or custom range, every number in the site's own time zone.
- **Live visitor count**, refreshed every 30 seconds.
- **Private by design:** no cookies, no stored IP addresses, no cross-site tracking.
- **Tiny and fast:** the tracker is 807 bytes gzipped and never delays your page.
- **Any number of sites** for about $12 a month in hosting.

## How it works

```mermaid
flowchart LR
    site(["Your website<br/>one script tag"]) -- "pageviews" --> service["Go service<br/>on Heroku"]
    service --> db[("Postgres")]
    you(["You"]) -- "password" --> dash["Next.js dashboard<br/>on Vercel"]
    dash -- "private API" --> service
```

1. **The tracker** on your site reports each pageview and how long it was actually looked at.
2. **The service** (one Go binary) works out the country and device, discards the IP address, and
   stores the visit in Postgres.
3. **The dashboard** (Next.js) is password-protected and reads the numbers from the service with
   a shared secret that never reaches a browser.

## Self-hosting

| Piece     | Where           | Plan                    | Cost per month |
| --------- | --------------- | ----------------------- | -------------- |
| Service   | Heroku          | Basic dyno              | $7             |
| Database  | Heroku Postgres | Essential-0 (1 GB)      | $5             |
| Dashboard | Vercel          | Hobby                   | $0             |

| The service                                                                                                                                       | The dashboard                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/Gitax18/tally) | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FGitax18%2Ftally&root-directory=web&project-name=tally-dashboard&env=API_URL,API_SECRET,SESSION_SECRET&envDescription=API_URL%20is%20the%20service%27s%20public%20URL%2C%20API_SECRET%20the%20same%20value%20as%20on%20Heroku%2C%20SESSION_SECRET%20any%2032%2B%20random%20characters&envLink=https%3A%2F%2Fgithub.com%2FGitax18%2Ftally%2Fblob%2Fmain%2Fdocs%2Fself-hosting.md%233-deploy-the-dashboard-to-vercel) |

1. **Hash a password** for the dashboard:
   `go run github.com/Gitax18/tally/cmd/server@latest hash-password`
2. **Deploy the service** with the Heroku button and paste the hash when asked.
3. **Optionally give it your own domain**, such as `a.example.com`, so ad blockers leave it alone.
4. **Deploy the dashboard** with the Vercel button: `API_URL` is the service's address,
   `API_SECRET` is copied from Heroku, and `SESSION_SECRET` is 32+ random characters.
5. **Add a site** in the dashboard and paste its one-line snippet into your pages.

> [!TIP]
> **New to hosting?** [docs/getting-started.md](docs/getting-started.md) walks through every click,
> with a check after each step. The full reference is
> [docs/self-hosting.md](docs/self-hosting.md).

## Development

You need Go 1.27+, Node 24+ with pnpm (`corepack enable`), Docker and `make`.

```sh
git clone https://github.com/Gitax18/tally.git && cd tally
make db migrate seed     # local Postgres, the schema, and 90 days of demo data
make run                 # the service on http://127.0.0.1:8090
```

In a second terminal:

```sh
cd web && pnpm install && cd ..
make web-dev             # the dashboard on http://localhost:3010
```

Sign in with the development password `tally-dev-password`. `make check` runs the Go linters and
tests; [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

## Documentation

| Guide                                          | What is in it                                                         |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| [Getting started](docs/getting-started.md)     | Your own copy online, step by step, for first-timers                  |
| [Self-hosting](docs/self-hosting.md)           | Deployment, configuration, updates, backups and troubleshooting       |
| [Metrics](docs/metrics.md)                     | The exact definition of every number on the dashboard                 |
| [Privacy](docs/privacy.md)                     | What is collected and what is not, written for your visitors          |
| [API](docs/api.md)                             | The JSON API behind the dashboard                                     |
| [Security](SECURITY.md)                        | How tally is protected, its known limitations, and reporting problems |

## Contributing

Bug reports, documentation fixes and code are welcome. For anything bigger than a small fix, please
[open an issue](https://github.com/Gitax18/tally/issues) first. Every change keeps tally private by
design, the tracker under 1 KB, and the stack to plain Postgres and one Go process. See
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Country data: [IP Geolocation by DB-IP](https://db-ip.com), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/footer-dark.png">
    <img alt="tally. Your analytics. Your database. Nobody else's." src="docs/assets/footer-light.png" width="100%">
  </picture>
</p>
