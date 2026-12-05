# Getting started

This guide puts your own copy of tally online, one step at a time. It is written for people who
have never hosted anything before; the [self-hosting guide](self-hosting.md) is the shorter
reference for those who have.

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

## What you need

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

## Step 1: Turn your password into a hash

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

## Step 2: Put the service online with Heroku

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

## Step 3: Give the service your own address (optional)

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

## Step 4: Put the dashboard online with Vercel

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

## Step 5: Add your website and count your first visitor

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

## If something doesn't work

| What you see                                                     | What it usually means                                                                                         | What to do                                                                                                                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heroku shows **Application error**                               | The service could not start. Most often, `ADMIN_PASSWORD_HASH` was cut short when it was pasted               | In Heroku, open **More → View logs** to see why. Paste the whole `scrypt$` line again under **Settings → Config Vars**                                         |
| Sign-in says _The tally server could not be reached_             | `API_URL` on Vercel is wrong, a value on Vercel is missing or too short, or the service is down              | Make sure `API_URL` is the address that says `ok` on `/healthz`. After changing a value on Vercel, **Redeploy**                                                |
| Sign-in says _That did not work._                                | `API_SECRET` is not exactly the same on Heroku and Vercel                                                     | Copy it from Heroku again, paste it on Vercel, and redeploy                                                                                                   |
| Sign-in says _That password is not correct._                     | A typo, or the hash was typed instead of the password                                                         | Type the password from step 1. Forgot it? Do step 1 again and replace `ADMIN_PASSWORD_HASH` on Heroku                                                          |
| Sign-in says _Too many attempts_                                 | Five wrong passwords within a minute                                                                          | Wait a minute and try again                                                                                                                                    |
| The dashboard keeps _waiting for the first event_                | The line isn't on the published page yet, an ad blocker stopped it, the page is on `localhost`, or this browser was excluded | Publish the change, open the site on your phone, or open it once with `?tally=track`. More checks are in [the troubleshooting guide](self-hosting.md#troubleshooting) |
| Your own address shows a certificate or "not secure" warning     | DNS hasn't spread yet, or Cloudflare's proxy is on                                                            | Wait up to an hour. On Cloudflare, set the record to **DNS only**                                                                                              |

## Done testing? Delete everything

To stop all charges, delete the Heroku app: open it, then **Settings → Delete app**. That removes the
service and its database, with all the data. In Vercel, open the project's **Settings** and
delete the project at the bottom of the page. On GitHub, you can also delete the repository Vercel
made.

## What next

The **[self-hosting guide](self-hosting.md)** covers everything that comes after the first
visit:

- [Updating](self-hosting.md#running-it) to newer versions of tally, and
  [continuous deployment](self-hosting.md#5-optional-continuous-deployment-from-github), so
  every push to GitHub goes live by itself once the tests pass.
- [Backups](self-hosting.md#running-it), and what to do when the
  [storage meter](self-hosting.md#running-it) fills up.
- Every [setting](self-hosting.md#configuration), such as how long data is kept, or a public
  homepage like [tally.gitanshu.me](https://tally.gitanshu.me) with `LANDING_PAGE=true`.
- Doing the same from the command line, and [hosting somewhere other than Heroku and
  Vercel](self-hosting.md#hosting-elsewhere).
