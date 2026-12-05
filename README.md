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
  <img alt="Go 1.27" src="https://img.shields.io/badge/Go-1.27-00ADD8?style=flat-square&logo=go&logoColor=white">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-111111?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="PostgreSQL 17" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <br>
  <img alt="Tracker: 807 bytes gzipped" src="https://img.shields.io/badge/tracker-807%20B%20gzipped-087c72?style=flat-square">
  <img alt="Cookies: none" src="https://img.shields.io/badge/cookies-none-087c72?style=flat-square">
  <img alt="Stored IP addresses: none" src="https://img.shields.io/badge/stored%20IPs-none-087c72?style=flat-square">
  <a href="#host-your-own-copy"><img alt="Deploys to Heroku and Vercel" src="https://img.shields.io/badge/deploys%20to-Heroku%20%2B%20Vercel-430098?style=flat-square&logo=heroku&logoColor=white"></a>
  <a href="#contributing"><img alt="Pull requests welcome" src="https://img.shields.io/badge/PRs-welcome-087c72?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://tally.gitanshu.me">Website</a> &nbsp;&middot;&nbsp;
  <a href="#host-your-own-copy">Host your own</a> &nbsp;&middot;&nbsp;
  <a href="#features">Features</a> &nbsp;&middot;&nbsp;
  <a href="#privacy">Privacy</a> &nbsp;&middot;&nbsp;
  <a href="#faq">FAQ</a> &nbsp;&middot;&nbsp;
  <a href="#for-developers">Developers</a> &nbsp;&middot;&nbsp;
  <a href="#contributing">Contributing</a>
</p>

> *Analytics should tell you what you need to know about your site, not what anyone could learn
> about your visitors.*

**tally** shows you how many people visit your website, which pages they read and how they found
you. It sets no cookies, needs no consent pop-up, and never follows anyone around the web. You run
your own copy, so the numbers belong to you and nobody else.

Each website gets one line of code. A private dashboard shows visitors, pages, sources, countries
and devices, each compared with the period before. Everything is kept in your own database, and
nothing in it can identify a person. Hosting costs about $12 a month, however many sites you add,
and tally itself is free.

<p align="center">
  <a href="https://tally.gitanshu.me"><img alt="See it live at tally.gitanshu.me" src="https://img.shields.io/badge/See%20it%20live-tally.gitanshu.me-087c72?style=for-the-badge"></a>
  &nbsp;
  <a href="#host-your-own-copy"><img alt="Host your own copy, step by step" src="https://img.shields.io/badge/Host%20your%20own-step%20by%20step-111111?style=for-the-badge"></a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-dark.png">
  <img alt="The tally dashboard: six metrics with their change against the previous period, a chart of the last 30 days, and panels for sources, pages, countries and devices" src="docs/screenshots/dashboard-light.png">
</picture>

<p align="center"><sub>The dashboard, with made-up data. More screenshots are under <a href="#features">Features</a>.</sub></p>

## Start here

| If you want to…                                       | Go to                                                                                                                  |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| See what tally is about                               | **[tally.gitanshu.me](https://tally.gitanshu.me)**, the project's homepage. It runs on tally itself                    |
| Put your own copy online, without writing any code    | **[Host your own copy](#host-your-own-copy)**: two Deploy buttons and a few copy-and-pastes, about 45 minutes in all   |
| Try it on your own computer for free, or change it    | **[Run it on your computer](#run-it-on-your-computer)**                                                                |
| Know exactly what is counted, and what is not         | [docs/metrics.md](docs/metrics.md) and [docs/privacy.md](docs/privacy.md)                                              |

## Contents

- [Is tally for you?](#is-tally-for-you)
- [How it works, in plain words](#how-it-works-in-plain-words)
- [Host your own copy](#host-your-own-copy), step by step
- [Features](#features)
- [Privacy](#privacy)
- [FAQ](#faq)
- [For developers](#for-developers): run it locally, under the hood, configuration, API, security
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Acknowledgements](#acknowledgements) and [License](#license)

## Is tally for you?

| tally is a good fit if…                                                    | Look elsewhere if…                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| You run a blog, a portfolio, a small business site or a few side projects | You need funnels, heatmaps, session recordings or profiles of individual users       |
| You want simple, honest numbers and no cookie banner                       | Your sites get many millions of pageviews a month                                    |
| You are happy to pay about $12 a month in hosting, for all your sites      | It has to cost nothing at all                                                        |
| You like owning your data                                                  | You would rather not have any hosting accounts to look after                         |

Compared with the usual options:

|                                   | Cookie-based analytics              | Hosted privacy-first analytics         | tally                                |
| --------------------------------- | ----------------------------------- | -------------------------------------- | ------------------------------------ |
| Cookies or device storage         | Yes                                 | No                                     | No                                   |
| Consent banner usually needed     | Yes                                 | No                                     | No                                   |
| Where the data lives              | The vendor's servers                | The vendor's servers                   | Your own database                    |
| Cost                              | Free, paid with your visitors' data | A subscription that grows with traffic | Your hosting bill, about $12 a month |
| Can be read, changed or extended  | No                                  | Varies                                 | Yes, MIT-licensed                    |

tally does less than either. It has no funnels, heatmaps, session recordings or user profiles, and
it never will: the privacy guarantees come from not collecting what those features need.

## How it works, in plain words

tally has three parts, and each one lives in a different place:

1. **One line on your website.** It loads a tiny script (under 1 KB) that tells tally "someone just
   opened this page", and later how long they actually looked at it.
2. **The service, on Heroku.** It receives those notes, works out the visitor's country and type of
   device, throws the IP address away, and saves the visit in a database.
3. **The dashboard, on Vercel.** A private website where you sign in with your password and read
   the numbers. It asks the service for them with a _shared secret_: a long random password that
   only those two know.

```mermaid
flowchart LR
    visitor(["Someone opens<br/>your website"]) -- "the tally line reports<br/>the page they opened" --> service["The service<br/>on Heroku"]
    service -- "saves the visit,<br/>forgets the IP address" --> db[("The database<br/>Heroku Postgres")]
    you(["You"]) -- "sign in with<br/>your password" --> dash["The dashboard<br/>on Vercel"]
    dash -- "asks for the numbers<br/>with the shared secret" --> service
```

Want the technical version? See [Under the hood](#under-the-hood).

## Host your own copy

You don't need to write any code. You will make a few accounts, click two Deploy buttons, and copy
some values from one website to another. Every step ends with a check, so you know it worked
before you move on.

| Step                                                                       | What you do                                         | Time                    |
| -------------------------------------------------------------------------- | --------------------------------------------------- | ----------------------- |
| [1](#step-1-turn-your-password-into-a-hash)                                | Turn your dashboard password into a hash            | 5 minutes               |
| [2](#step-2-put-the-service-online-with-heroku)                            | Put the service and its database online             | 10 minutes              |
| [3](#step-3-give-the-service-your-own-address-optional)                    | Give the service your own address (optional)        | 10 minutes, plus DNS    |
| [4](#step-4-put-the-dashboard-online-with-vercel)                          | Put the dashboard online                            | 10 minutes              |
| [5](#step-5-add-your-website-and-count-your-first-visitor)                 | Add your website and count your first visitor       | 5 minutes               |

### What you need

|                                             | What it is for                                                                                    | Cost                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| A [GitHub](https://github.com/signup) account | Vercel signs you in with it, and keeps your copy of the dashboard's code there                  | Free                                      |
| A [Heroku](https://signup.heroku.com) account | Runs the service and its database. Heroku asks for a payment card and for two-step sign-in      | $7 (server) + $5 (database) a month       |
| A [Vercel](https://vercel.com/signup) account | Runs the dashboard. Sign up with your GitHub account                                            | Free on the Hobby plan, for personal use  |
| [Go](https://go.dev/dl/) on your computer   | Used once, to turn your password into a hash                                                      | Free                                      |
| A website you can edit                      | The site whose visitors you want to count                                                         |                                           |
| A domain name, optional                     | Gives tally an address such as `a.example.com`, which ad blockers leave alone                     | What you already pay for it               |

> [!TIP]
> **Just trying it out?** Heroku prorates its charges, so you can set tally up, play with it for a
> few days and then [delete it](#done-testing-delete-everything): you pay only for those days.
> Prices change, so check [Heroku's](https://www.heroku.com/pricing) before you sign up.

<details>
<summary><b>Words you will meet</b></summary>
<br>

| Word                       | What it means here                                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Terminal**               | The window where you type commands. On macOS, open the _Terminal_ app; on Windows, _PowerShell_                                            |
| **Hash**                   | A scrambled form of your password. It can check a password but cannot be turned back into one, so it is safe to store                     |
| **Service**                | The part of tally that collects visits and answers the dashboard's questions                                                               |
| **Dyno**                   | Heroku's word for the small server your service runs on                                                                                    |
| **Config var / environment variable** | A named setting, such as `API_URL`, that you type into Heroku's or Vercel's website rather than into the code                   |
| **Secret**                 | A long random value that works like a password between two programs. Never share it or post it anywhere                                   |
| **Deploy**                 | Put a version of the code online. Redeploy: do it again, for example after changing a setting                                             |
| **DNS record, CNAME**      | A setting at the company you bought your domain from, which points a name such as `a.example.com` at a server                              |

</details>

> [!TIP]
> Open a blank note before you start. You will collect a few values along the way:
>
> ```text
> ADMIN_PASSWORD_HASH  scrypt$32768$8$1$...                    (step 1)
> Service address      https://my-tally-1a2b3c.herokuapp.com   (step 2, or yours from step 3)
> API_SECRET           ...                                     (step 2)
> SESSION_SECRET       ...                                     (step 4)
> Dashboard address    https://tally-dashboard-xyz.vercel.app  (step 4)
> ```
>
> The secrets are keys to your data. Keep the note private and delete it when you are done; your
> password itself belongs in a password manager.

### Step 1: Turn your password into a hash

The dashboard is protected by one password. tally never stores the password itself, only its hash.

1. Install Go from **[go.dev/dl](https://go.dev/dl/)**: download the installer for your computer and
   run it.
2. Open a **new** terminal window, so that it finds Go, and run:

   ```sh
   go run github.com/Gitax18/tally/cmd/server@latest hash-password
   ```

   The first time, this takes a minute or two while Go downloads tally.
3. Type a password of **at least 12 characters** and press Enter, then type it again. Nothing
   appears while you type; that is normal.
4. Copy the line it prints, from `scrypt$` to the end, into your note.

> ✅ **Check:** you have one long line starting with `scrypt$32768$8$1$`. You will paste the hash
> into Heroku, and type the password whenever you sign in to the dashboard.

`go: command not found`? Close the terminal, open a new one, and try again.

### Step 2: Put the service online with Heroku

1. Click this button: &nbsp; [![Deploy to Heroku](https://www.herokucdn.com/deploy/button.svg)](https://www.heroku.com/deploy?template=https://github.com/Gitax18/tally)
2. Sign in to Heroku, or create the account. If Heroku asks you to add a payment card or set up
   two-step sign-in, do that first.
3. Fill in the form:
   - **App name:** anything you like, such as `my-tally`.
   - **Region:** _United States_ or _Europe_, whichever is closer to you. Remember it for step 4.
   - **ADMIN_PASSWORD_HASH:** paste the whole `scrypt$` line from step 1.
   - Leave everything else as it is. `API_SECRET` is generated for you.
4. Click **Deploy app** and wait a few minutes while Heroku builds tally and creates the database.
5. When it says the app was deployed, click **Manage App**, open the **Settings** tab, and find:
   - your app's address under **Domains** ("Your app can be found at…"). Copy it into your note.
   - **Config Vars**: click **Reveal Config Vars** and copy the value of `API_SECRET` into your note.

> ✅ **Check:** open your app's address with `/healthz` on the end, such as
> `https://my-tally-1a2b3c.herokuapp.com/healthz`. The page should say `ok`.
>
> The address on its own shows `{"error":"not_found"}`. That is fine: the service has no home page.

### Step 3: Give the service your own address (optional)

Ad blockers often block requests to `*.herokuapp.com`, so some visits would go uncounted. A plain
subdomain of your own, such as `a.example.com`, avoids most of that. If you don't have a domain,
skip this step: everything works without it, and you can add one later.

Pick a plain name such as `a` or `e`. Block lists look for names like `analytics`, `stats`,
`track` and `metrics`.

1. In your Heroku app, open **Settings → Domains → Add domain** and enter `a.example.com`, with
   your own domain. Heroku shows a **DNS target**, ending in `herokudns.com`.
2. At the company you bought your domain from (Cloudflare, Namecheap, GoDaddy, Porkbun, …), add a
   DNS record:

   | Type    | Name | Target / Value                |
   | ------- | ---- | ----------------------------- |
   | `CNAME` | `a`  | the DNS target Heroku showed  |

   **On Cloudflare**, set the record to **DNS only** (the grey cloud). With the orange cloud, Heroku
   can't get a certificate, and every visitor seems to come from Cloudflare.
3. Back in Heroku's **Settings**, under **SSL Certificates**, make sure **Automatic Certificate
   Management (ACM)** is on. If it isn't, choose **Configure SSL** and pick the automatic option.

> ✅ **Check:** after a few minutes (DNS can take up to an hour), `https://a.example.com/healthz`
> says `ok`. From now on, this is your service's address: replace the herokuapp.com one in your
> note.

<details>
<summary>The same with the Heroku command line</summary>

```sh
heroku domains:add a.example.com -a my-tally   # prints the DNS target
heroku certs:auto:enable -a my-tally           # free TLS certificate
```

If your domain has CAA records (`dig CAA example.com`), one of them must allow `letsencrypt.org`.

</details>

### Step 4: Put the dashboard online with Vercel

1. Click this button: &nbsp; [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FGitax18%2Ftally&root-directory=web&project-name=tally-dashboard&env=API_URL,API_SECRET,SESSION_SECRET&envDescription=API_URL%20is%20the%20service%27s%20public%20URL%2C%20API_SECRET%20the%20same%20value%20as%20on%20Heroku%2C%20SESSION_SECRET%20any%2032%2B%20random%20characters&envLink=https%3A%2F%2Fgithub.com%2FGitax18%2Ftally%2Fblob%2Fmain%2Fdocs%2Fself-hosting.md%233-deploy-the-dashboard-to-vercel)
2. Sign in with GitHub. Vercel offers to create a repository for your copy of the code; keep the
   suggested name and continue.
3. Fill in the three values:

   | Name             | Value                                                                                                                                                      |
   | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | `API_URL`        | Your service's address from your note, such as `https://a.example.com`. Start with `https://` and leave out `/healthz`                                    |
   | `API_SECRET`     | The `API_SECRET` from Heroku, exactly as it is                                                                                                            |
   | `SESSION_SECRET` | 32 or more random characters. On macOS or Linux, run `openssl rand -hex 32` in a terminal; anywhere, let a password manager generate 40 letters and digits |

4. Click **Deploy** and wait two or three minutes.
5. Open the project in Vercel, go to **Settings → Functions**, and set the **Function Region**
   next to your Heroku region: **Washington, D.C. (`iad1`)** for the United States, **Dublin
   (`dub1`)** for Europe. Then, on the **Deployments** tab, open the menu (**⋯**) of the newest
   deployment and choose **Redeploy**, so the change takes effect. Every dashboard page asks the
   service several questions, so being close keeps it fast.

> ✅ **Check:** open the dashboard's address (shown on the project's page in Vercel, such as
> `https://tally-dashboard-xyz.vercel.app`). You see a sign-in page. Sign in with your
> **password** (not the hash).

Want the dashboard on your own domain too, such as `stats.example.com`? Add it under **Settings →
Domains** in Vercel and create the DNS record it shows (DNS only on Cloudflare, as in step 3).

### Step 5: Add your website and count your first visitor

1. In the dashboard, choose **Add site**. Enter:
   - a **name** you will recognise,
   - the **domain**, without `https://` and without `www`, such as `example.com`. Subdomains
     such as `blog.example.com` are counted too,
   - the **time zone** your days should start in.
2. The dashboard shows one line, like this. Copy it:

   ```html
   <script defer src="https://a.example.com/s/k3j9x2a0bq.js"></script>
   ```

3. Paste the line into the `<head>` of every page of your site, and publish the change:

   | Your site is built with                   | Where the line goes                                                                       |
   | ----------------------------------------- | ----------------------------------------------------------------------------------------- |
   | Plain HTML files                          | Between `<head>` and `</head>` in every page                                              |
   | WordPress                                 | A plugin for header code, such as WPCode, or your theme's `header.php`                    |
   | Ghost                                     | **Code injection** in the settings, in the **Site header** box                            |
   | Squarespace, Wix, Webflow, Framer, …      | The site-wide _custom code_ or _code injection_ setting, in the **head** (or header) box  |
   | Next.js, React, Vue, Svelte, Astro, Hugo… | Your root layout, `index.html` or base template, once. Page changes are followed for you  |

4. Open your site on your phone, ideally on mobile data rather than your Wi-Fi.

> ✅ **Check:** the dashboard stops "waiting for the first event". Open the site's dashboard: within
> 30 seconds the current-visitor count shows your visit, with your country and a mobile device.

**Don't count yourself.** Open any page of your site once with `?tally=ignore` on the end of the
address, such as `https://example.com/?tally=ignore`. That browser is no longer counted on that
site. Do it in every browser you use; `?tally=track` undoes it.

**That's it.** Add more sites the same way; they all share the same service, database and bill.

### If something doesn't work

| What you see                                                     | What it usually means                                                                                         | What to do                                                                                                                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heroku shows **Application error**                               | The service could not start. Most often, `ADMIN_PASSWORD_HASH` was cut short when it was pasted               | In Heroku, open **More → View logs** to see why. Paste the whole `scrypt$` line again under **Settings → Config Vars**                                         |
| Sign-in says _The tally server could not be reached_             | `API_URL` on Vercel is wrong, a value on Vercel is missing or too short, or the service is down              | Make sure `API_URL` is the address that says `ok` on `/healthz`. After changing a value on Vercel, **Redeploy**                                                |
| Sign-in says _That did not work._                                | `API_SECRET` is not exactly the same on Heroku and Vercel                                                     | Copy it from Heroku again, paste it on Vercel, and redeploy                                                                                                   |
| Sign-in says _That password is not correct._                     | A typo, or the hash was typed instead of the password                                                         | Type the password from step 1. Forgot it? Do step 1 again and replace `ADMIN_PASSWORD_HASH` on Heroku                                                          |
| Sign-in says _Too many attempts_                                 | Five wrong passwords within a minute                                                                          | Wait a minute and try again                                                                                                                                    |
| The dashboard keeps _waiting for the first event_                | The line isn't on the published page yet, an ad blocker stopped it, the page is on `localhost`, or this browser was excluded | Publish the change, open the site on your phone, or open it once with `?tally=track`. More checks are in [the troubleshooting guide](docs/self-hosting.md#troubleshooting) |
| Your own address shows a certificate or "not secure" warning     | DNS hasn't spread yet, or Cloudflare's proxy is on                                                            | Wait up to an hour. On Cloudflare, set the record to **DNS only**                                                                                              |

### Done testing? Delete everything

To stop all charges, delete the Heroku app: open it, then **Settings → Delete app**. That removes the
service and its database, with all the data. In Vercel, open the project's **Settings** and
delete the project at the bottom of the page. On GitHub, you can also delete the repository Vercel
made.

### What next

The **[self-hosting guide](docs/self-hosting.md)** covers everything that comes after the first
visit:

- [Updating](docs/self-hosting.md#running-it) to newer versions of tally, and
  [continuous deployment](docs/self-hosting.md#5-optional-continuous-deployment-from-github), so
  every push to GitHub goes live by itself once the tests pass.
- [Backups](docs/self-hosting.md#running-it), and what to do when the
  [storage meter](docs/self-hosting.md#running-it) fills up.
- Every [setting](docs/self-hosting.md#configuration), such as how long data is kept, or a public
  homepage like [tally.gitanshu.me](https://tally.gitanshu.me) with `LANDING_PAGE=true`.
- Doing the same from the command line, and [hosting somewhere other than Heroku and
  Vercel](docs/self-hosting.md#hosting-elsewhere).

## Features

### Tracking

- **One line per site**, with the site's ID built into the script URL, so the tag needs no
  attributes or configuration.
- **Single-page apps work out of the box**: the script follows `pushState`, `replaceState` and
  `popstate`.
- **Engaged time, not wall-clock time.** Time is counted only while the tab is visible and is
  reported when the page is hidden, left, or replaced by an SPA navigation.
- **Campaigns** from `utm_source`, `utm_medium`, `utm_campaign` and `ref`. Every other query
  parameter and the `#hash` are stripped before anything is sent.
- **Ignores what it should**: `localhost` (unless the site is `localhost`), automated browsers,
  known bots and crawlers, and your own browser after one visit with `?tally=ignore`.
- **Fast pages**: the script is deferred, cached for an hour, and smaller than most favicons. Events
  go out with `sendBeacon` as `text/plain`, one request each, with no CORS preflight.

### Dashboard

- **Six metrics**, each with its change against the previous period: unique visitors, visits,
  pageviews, views per visit, bounce rate and visit duration.
- **A chart of any metric** with the previous period as a dashed line, hourly, daily or monthly.
- **Periods**: today, yesterday, last 7 and 30 days, this month, last month, last 12 months, and a
  custom range. Every number is in the site's own time zone.
- **Four panels** with tabs: sources (source, referrer, UTM source, medium, campaign), pages (top,
  entry, exit, with time on page), countries, and devices (browser, OS, device type). Each has a
  searchable details view.
- **Click to filter.** Any row becomes a filter chip, and filters combine.
- **Current visitors**, refreshed every 30 seconds.
- **Everything is in the URL**, so any view can be bookmarked, and the back button works.
- **Light and dark themes**, and an optional public homepage for your install.

### Sites and operations

- Any number of sites, each with a name, domain (subdomains included) and time zone.
- A live "waiting for the first event" check right after adding a site.
- A storage meter that warns at 80%, because Heroku's Essential databases stop accepting writes when
  they are full.
- Automatic retention (24 months by default) and graceful shutdown that writes every queued event
  before the process exits.

<details>
<summary><b>More screenshots</b></summary>
<br>

| Filtered to one source | Details with search | Sites and storage |
|---|---|---|
| ![The dashboard filtered to visitors from Hacker News, charting pageviews](docs/screenshots/dashboard-filtered.png) | ![All pages in a searchable dialog](docs/screenshots/details.png) | ![The sites list with the storage meter](docs/screenshots/sites.png) |

</details>

### Tag your links

Campaign parameters decide a visit's source before the referrer does, so tagged links are counted
correctly even from apps and email clients that send no referrer:

```text
https://example.com/launch?utm_source=newsletter&utm_medium=email&utm_campaign=november
https://example.com/?ref=producthunt
```

Common spellings are merged, so `utm_source=google`, `google.de` and the Google app are all
"Google", and `t.co`, `x.com` and `twitter.com` are all "X".

## Privacy

tally is built so that it has nothing worth leaking.

- **No cookies** and nothing stored in the visitor's browser.
- **No IP addresses stored**, not even shortened. The address is used to look up the country and to
  compute the visitor ID, and is then dropped.
- **No cross-site or cross-day tracking.** The visitor ID is a hash that changes every day and is
  different for every site:

  ```text
  visitor ID = first 8 bytes of SHA-256( daily salt | site ID | IP address | user agent )
  ```

  The salt is random and lives only in your database, which keeps just today's and yesterday's.
  Once a salt is deleted, no one, including you, can link an ID back to an address.
- **Only what the dashboard shows** is stored: pages, referrer, campaign values, country, browser,
  OS, device type, and engaged time.

The full statement, written so your sites can link to it, is in
[docs/privacy.md](docs/privacy.md).

## FAQ

<details>
<summary><b>Do I need to know how to code?</b></summary>
<br>
No. <a href="#host-your-own-copy">Hosting your own copy</a> means making a few accounts, clicking
two Deploy buttons and copying values between websites. The only command you type is the one that
hashes your password. You do need to be able to add one line to your website's pages, which most
website builders have a box for.
</details>

<details>
<summary><b>What does it cost, exactly?</b></summary>
<br>
tally is free. Hosting it is about $12 a month: $7 for Heroku's Basic dyno and $5 for the
Essential-0 Postgres database, which holds about two million pageviews. Vercel's Hobby plan is free
for personal use. The bill is the same for one site or twenty. Eco dynos are cheaper but go to sleep
after 30 idle minutes, which delays the first visit after a quiet spell.
</details>

<details>
<summary><b>Do sites that use tally need a cookie banner?</b></summary>
<br>
tally sets no cookies, stores nothing in the visitor's browser and keeps no personal data, which
is why sites using it usually do not ask for consent for analytics. Whether your site needs a
banner also depends on everything else it loads. This is not legal advice.
</details>

<details>
<summary><b>Why is "unique visitors" over 30 days higher than the number of people?</b></summary>
<br>
Visitor IDs change every day, by design, so a person who visits on three different days counts
three times over a multi-day period. That is the cost of never being able to follow anyone from
one day to the next. Within a day, a person counts once per browser and network. See
<a href="docs/metrics.md">docs/metrics.md</a>.
</details>

<details>
<summary><b>Will ad blockers block it?</b></summary>
<br>
Some will, mostly when the script is served from a well-known analytics domain. Serving the service
from a subdomain of your own, as in <a href="#step-3-give-the-service-your-own-address-optional">step
3</a>, avoids most of that. tally does not try to evade blockers beyond that: people who block it
have made a choice.
</details>

<details>
<summary><b>Can I run it somewhere other than Heroku and Vercel?</b></summary>
<br>
Yes. The service is a single Go binary that needs Postgres; the dashboard is a standard Next.js
app. <a href="docs/self-hosting.md#hosting-elsewhere">docs/self-hosting.md</a> explains what to set
when running behind your own reverse proxy.
</details>

<details>
<summary><b>How many sites and how much traffic can it handle?</b></summary>
<br>
Any number of sites. One Basic dyno and an Essential-0 database are sized for roughly a million
pageviews a month in total; storage is about two million pageviews per gigabyte, and the dashboard
warns before the database fills up.
</details>

<details>
<summary><b>Can other people see my dashboard?</b></summary>
<br>
No. Every dashboard page needs you to be signed in with your password, and the numbers never reach
a browser that isn't. The optional public homepage (<code>LANDING_PAGE=true</code>) only describes tally; it
shows none of your data.
</details>

<details>
<summary><b>Does it respect Do Not Track?</b></summary>
<br>
It does not read the header: there is no tracking of the kind Do Not Track was meant to stop. No
cookies, no profiles and no cross-site identifiers are created for anyone.
</details>

## For developers

### At a glance

| | |
|---|---|
| **Tracker** | 807 bytes gzipped, hand-written ES2017, no dependencies, no cookies |
| **Service** | One Go binary: serves the tracker, collects events, answers the stats API, runs retention |
| **Storage** | Plain Postgres: one row per visit and one per pageview, no ClickHouse, Redis or queue |
| **Dashboard** | Next.js 16 with server components; one admin password; light and dark themes |
| **Hosting** | Heroku (one Basic dyno, Essential-0 Postgres) and Vercel Hobby: about $12 a month |
| **Scale** | Built for up to roughly a million pageviews a month across all your sites |
| **Privacy** | Daily-rotating, per-site visitor hashes; IP addresses are never written down |
| **License** | MIT |

It is deliberately boring technology: one Go binary, plain Postgres, and a Next.js dashboard.

### Run it on your computer

Run the whole stack locally with fake data in a few minutes, for free.

**You need:** Go 1.27 or newer, Node 24 or newer with pnpm (`corepack enable`), Docker, and
`make`.

```sh
git clone https://github.com/Gitax18/tally.git
cd tally

make db migrate seed          # Postgres on 127.0.0.1:5442, the schema, and a "Demo" site with 90 days of visits
make run                      # the service on http://127.0.0.1:8090
```

In a second terminal:

```sh
cd web && pnpm install && cd ..
make web-dev                  # the dashboard on http://localhost:3010
```

Open <http://localhost:3010> and sign in with the development password `tally-dev-password`.

> [!TIP]
> To watch real events arrive, add a site with the domain `localhost`, serve the example pages with
> `python3 -m http.server 8099 -d examples`, and open
> `http://localhost:8099/demo.html?site=<site id>&api=http://127.0.0.1:8090`. The demo has links
> between pages and buttons that navigate like a single-page app.

### Under the hood

```mermaid
flowchart LR
    subgraph sites["Your sites"]
        snippet["script tag<br/>/s/site-id.js"]
    end
    subgraph heroku["Heroku"]
        svc["Go service<br/>tracker, /e, /v1"]
        db[("Postgres<br/>visits and pageviews")]
    end
    subgraph vercel["Vercel"]
        dash["Next.js dashboard"]
    end
    owner(["You"])

    snippet -- "POST /e" --> svc
    svc --> db
    dash -- "/v1 with Bearer API_SECRET" --> svc
    owner -- "password, then session cookie" --> dash
```

The Go service serves the tracking script itself. That keeps the script and the event endpoint on
one origin, lets the service see the visitor's real address (for the country and the visitor hash,
after which it is dropped), and lets it write the site ID into the script so the tag stays one
line. The dashboard never connects to Postgres; it asks the service, server to server, with a
shared secret that never reaches a browser.

```mermaid
sequenceDiagram
    autonumber
    participant B as Visitor browser
    participant G as Go service
    participant W as Ingest worker
    participant P as Postgres
    B->>G: GET /s/site-id.js
    G-->>B: tracker with the site ID, cached for 1 hour
    B->>G: POST /e with page URL, referrer, screen width
    G->>G: check size, rate, site, hostname, bot
    G->>G: country and visitor hash, IP never stored
    G-->>B: 202 Accepted
    G->>W: buffered queue
    W->>P: start a visit or add a pageview, one round trip
```

A few decisions worth knowing about:

1. **One worker owns all visit state.** Events are answered with `202` immediately and queued; a
   single goroutine resolves visits (30 minutes of inactivity ends one) and writes them, so two
   events from the same visitor can never race. After a restart it picks visits back up from the
   database.
2. **Visit attributes are copied onto every pageview row.** Any breakdown with any filter is then a
   single-table query, with no joins.
3. **Time zones are handled in Postgres and Go together.** Buckets are grouped in the site's zone,
   gaps are filled in Go, and a running period is compared with the same elapsed slice of the
   previous one ("today until 2 pm" against "yesterday until 2 pm").

The exact definition of every number is in [docs/metrics.md](docs/metrics.md).

### Configuration

The [self-hosting guide](docs/self-hosting.md#configuration) explains each setting in full.

#### Service (Heroku)

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | set by the add-on | Postgres connection URL |
| `API_SECRET` | required | Shared secret for `/v1`. At least 32 characters of letters, digits, `-` and `_` |
| `ADMIN_PASSWORD_HASH` | required | Output of `hash-password` |
| `RETENTION_MONTHS` | `24` | Data older than this is deleted daily (1 to 120) |
| `DB_LIMIT_MB` | `1024` | Your database plan's limit, for the storage meter |
| `GEOIP_DOWNLOAD` | `true` | Download DB-IP's free country database at startup |
| `GEOIP_PATH` | | Use this local `.mmdb` file instead |
| `TRUST_PROXY` | `true` on Heroku | Take the client address from the last `X-Forwarded-For` entry |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` or `error` |
| `SHUTDOWN_TIMEOUT` | `25s` | How long to drain queued events on shutdown |

#### Dashboard (Vercel)

| Variable | Description |
|---|---|
| `API_URL` | The service's public URL, for example `https://a.example.com` |
| `API_SECRET` | The same value as the service's |
| `SESSION_SECRET` | 32 or more random characters (`openssl rand -hex 32`); signs the login cookie |
| `TRUST_FORWARDED_FOR` | Only outside Vercel, behind a proxy: use `X-Forwarded-For` for the sign-in rate limit |
| `LANDING_PAGE` | `true` shows a public page about tally at `/`, which search engines may index. Leave it unset to keep the dashboard private: `/` then goes straight to the sites list at `/sites` |

#### Content-Security-Policy on your sites

If a tracked site sends a CSP header, allow the service's origin for the script and for the beacon:

```text
script-src 'self' https://a.example.com; connect-src 'self' https://a.example.com
```

### API

Everything the dashboard shows comes from a small JSON API on the service. Send
`Authorization: Bearer $API_SECRET` with every request.

| Method and path | Returns |
|---|---|
| `GET /v1/sites` | Every site |
| `POST /v1/sites` | A new site, from `name`, `domain` and `timezone` |
| `GET` `PATCH` `DELETE /v1/sites/{id}` | One site |
| `GET /v1/sites/{id}/summary` | The six metrics, the previous period's, and the change |
| `GET /v1/sites/{id}/timeseries` | Every metric per bucket (`interval`: `hour`, `day`, `month`), with the previous period |
| `GET /v1/sites/{id}/breakdown` | Top values of a `dimension`, with `limit` (1 to 1000) and `search` |
| `GET /v1/sites/{id}/realtime` | Visitors in the last 5 minutes |
| `GET /v1/usage` | Database size against `DB_LIMIT_MB`, and ingest counters |
| `GET /v1/timezones` | The time zones a site can use |

The stats endpoints take a `period` (`today`, `yesterday`, `7d`, `30d`, `month`, `last_month`,
`12mo`, or `custom` with `from` and `to` as `YYYY-MM-DD`) and optional `filters` such as
`source:Google,country:IN`, with each value URL-encoded. Filterable dimensions are `source`,
`referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `page`, `entry_page`, `exit_page`,
`country`, `browser`, `os`, `device` and `hostname`.

```sh
curl -s -H "Authorization: Bearer $API_SECRET" \
  "https://a.example.com/v1/sites/k3j9x2a0bq/summary?period=30d"
```

```json
{
  "period": { "name": "30d", "from": "2026-10-28T00:00:00+01:00", "to": "2026-11-27T00:00:00+01:00" },
  "current": {
    "visitors": 3413, "visits": 4001, "pageviews": 8443,
    "views_per_visit": 2.11, "bounce_rate": 46.7, "visit_duration": 70.8
  },
  "change": { "visitors": 35.8, "visits": 35.4, "pageviews": 35.3, "bounce_rate": -1 }
}
```

The response above is shortened. Durations are in seconds, rates in percent, and the bounce rate's
change in percentage points.

### Security considerations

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

#### Known limitations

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

#### Reporting a vulnerability

Please do not open a public issue. Use GitHub's
[private vulnerability reporting](https://github.com/Gitax18/tally/security/advisories/new) instead;
[SECURITY.md](SECURITY.md) has the details.

### Project layout

```text
tally/
├── cmd/
│   ├── server/        the service: tracker, /e, /v1, retention, hash-password
│   └── migrate/       applies migrations (runs in Heroku's release phase)
├── internal/
│   ├── api/           routes, the /v1 handlers, the API_SECRET check
│   ├── auth/          the admin password check and its rate limit
│   ├── clientip/      the visitor's address from the request
│   ├── config/        environment variables, validated at startup
│   ├── filter/        "country:IN,source:GitHub" to safe SQL
│   ├── geo/           DB-IP country lookups
│   ├── ingest/        validation, bot filter, sources, devices, the queue and its worker
│   ├── retention/     daily deletion of old data and salts
│   ├── sites/         sites, with an in-memory copy for the event path
│   ├── stats/         summary, time series, breakdown, realtime
│   ├── visitor/       daily salts and visitor IDs
│   └── ...            db, httpx, ratelimit, testdb
├── migrations/        SQL, embedded in the binary
├── tracker/           t.js, minified with esbuild into t.min.js and embedded
├── web/               the Next.js dashboard (src/app, src/components, src/lib, e2e/)
├── examples/          a multi-page and single-page-app test site for the tracker
├── tools/seed/        fake data for development and screenshots
└── docs/              self-hosting, metrics, privacy, screenshots
```

### Commands

| Command | What it does |
|---|---|
| `make db` / `make db-down` | Start or stop the local Postgres (with a second database for tests) |
| `make migrate` | Apply migrations to the development database |
| `make seed` | Fill a "Demo" site with 90 days of fake visits |
| `make run` | Run the service against the development database |
| `make web-dev` | Run the dashboard in development mode |
| `make tracker` | Rebuild `tracker/t.min.js` after editing `tracker/t.js` |
| `make check` | `go vet`, golangci-lint, and every Go test including the Postgres ones |
| `pnpm lint` `pnpm typecheck` `pnpm test` | Dashboard checks and unit tests (in `web/`) |
| `pnpm build && pnpm test:e2e` | The end-to-end test (in `web/`) |

### Tests

The test suite is layered, and CI runs all of it on every push and pull request.

- **Go unit tests** cover visitor hashing across days, the 30-minute visit boundary, source
  normalisation, client address parsing, filter parsing (including injection attempts), and the
  tracker's size budget, which fails the build above 1 KB gzipped.
- **Go integration tests** run against a real Postgres. They seed known visits and check that every
  stats endpoint returns the exact expected numbers, including time zone bucketing in a zone with a
  half-hour offset.
- **An end-to-end test** starts the whole stack, adds a site through the dashboard, visits the
  example pages in Chromium with a campaign link and SPA navigation, and checks that the dashboard
  shows the visitor, the pageviews, the engaged time, the source and the current visitor.

## Roadmap

Version 1 covers what a personal analytics tool needs. These are the candidates for version 2. The
schema already has room for custom events, so most of them need no migration.

| Feature | What it would add | Status |
|---|---|---|
| Custom events and goals | `tally("signup")` from the page, with goal conversion rates on the dashboard | Planned |
| Outbound links and downloads | Automatic events for clicks to other sites and file downloads | Planned |
| Public share links | A read-only dashboard URL for one site, with an optional password | Planned |
| Weekly email digest | A short summary of last week's numbers for each site | Planned |
| CSV export | Any breakdown or time series as a file | Planned |
| Scoped API keys | Read-only keys for scripts, separate from `API_SECRET` | Planned |
| More than one user | Invite someone with access to some sites | Planned |
| Daily rollup tables | Pre-aggregated data for faster long ranges | Only if queries get slow |
| Docker image | One-command hosting on any server, next to the Heroku route | Under consideration |
| Chart annotations | Mark launches and deploys on the timeline | Under consideration |

Have a use case that is not here? [Open an issue](https://github.com/Gitax18/tally/issues) and
describe it.

## Contributing

Contributions are welcome: bug reports, documentation fixes, and code. Found a step in
[Host your own copy](#host-your-own-copy) confusing? That is a bug too, so please
[open an issue](https://github.com/Gitax18/tally/issues). For anything bigger than a small fix,
open an issue first so we can agree on the approach before you spend time on it.

A few principles every change has to keep:

1. **Privacy is not a setting.** No cookies, no stored IP addresses, no fingerprinting, nothing
   that can identify a person or follow them across sites or days.
2. **The tracker stays under 1 KB gzipped.** The test suite enforces it.
3. **Plain Postgres and one Go process.** New infrastructure needs a very good reason.
4. **Every number is defined.** A change to how something is counted comes with tests and an
   update to [docs/metrics.md](docs/metrics.md).

The usual flow:

```sh
git checkout -b fix/short-description
make check                                         # Go: lint and all tests
cd web && pnpm lint && pnpm typecheck && pnpm test # dashboard
pnpm build && pnpm test:e2e                        # the end-to-end test
```

Commit messages follow the `type: summary` style used in the history (`feat`, `fix`, `docs`,
`test`, `refactor`, `chore`). Pull requests that change the dashboard should include screenshots
in light and dark mode. See [CONTRIBUTING.md](CONTRIBUTING.md) for the details.

## Acknowledgements

tally stands on a lot of good work:

- [Plausible Analytics](https://plausible.io), whose public write-ups showed that daily-salted
  hashes are enough to count visitors without cookies.
- [DB-IP](https://db-ip.com) for the free "IP to Country Lite" database.
- [crawlerdetect](https://github.com/x-way/crawlerdetect) and
  [useragent](https://github.com/mileusna/useragent) for bot and browser detection.
- [chi](https://github.com/go-chi/chi), [pgx](https://github.com/jackc/pgx),
  [goose](https://github.com/pressly/goose) and [esbuild](https://esbuild.github.io) on the Go side.
- [Next.js](https://nextjs.org), [Tailwind CSS](https://tailwindcss.com),
  [Radix UI](https://www.radix-ui.com) and [Recharts](https://recharts.org) for the dashboard.

## License

tally is released under the [MIT License](LICENSE).

Country data: [IP Geolocation by DB-IP](https://db-ip.com), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

<br>

<p align="center">
  <a href="https://tally.gitanshu.me"><b>tally.gitanshu.me</b></a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/footer-dark.png">
    <img alt="tally. Your analytics. Your database. Nobody else's." src="docs/assets/footer-light.png" width="100%">
  </picture>
</p>
