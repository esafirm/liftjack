# API on Cloudflare

The whole server: a Worker that serves the web export of `apps/app` and answers `/api/v1`, with all data in one SQLite database inside one Durable Object.
It is a port of the Go server in `backend/`, with the same routes and answers.

## Run it

```bash
npm ci                                # once, in the repo root
npm run web -w @lyftr/api             # builds the web app into apps/app/dist
npm run dev -w @lyftr/api             # http://localhost:8787
```

`apps/api/.dev.vars` (not in git) holds the local settings:

```
JWT_SECRET=any-text-of-at-least-32-characters
REGISTRATION=open
DEMO_MODE=true
```

With `DEMO_MODE=true` there is a demo account with 12 weeks of training, rebuilt at the first start of each day. Leave it off for a real server.

## Deploy it

```bash
npx wrangler login
npm run web -w @lyftr/api
cd apps/api
npx wrangler deploy
openssl rand -base64 48 | npx wrangler secret put JWT_SECRET
```

Until `JWT_SECRET` is set, every API call fails on purpose. `REGISTRATION` in `wrangler.jsonc` is `first-user`: the first account made is the admin and closes the door
behind it, so make yours right after the deploy. `open` and `closed` are the other choices.

## Sign in with Google

Off until both settings are there:

1. In [Google Cloud Console](https://console.cloud.google.com/auth/clients), create an OAuth client of type Web application. Its authorized redirect URI is `https://<your domain>/api/v1/auth/google/callback`.
2. On the consent screen, `openid` and `email` are the only scopes. Publish the app, or only its test users get in.
3. Run `npx wrangler secret put GOOGLE_CLIENT_ID` and `npx wrangler secret put GOOGLE_CLIENT_SECRET`.

`REGISTRATION` and `INVITE_CODE` hold for new accounts made this way too. An account that already has the Google address is connected once its
password is given. To try it locally, add `http://localhost:8787/api/v1/auth/google/callback` to the client and both settings to `.dev.vars`, and
start with `npx wrangler dev --host localhost:8787`, as it goes by the domain in `wrangler.jsonc` otherwise.

## Limits of the free plan

- 100,000 requests and 100,000 written rows a day. Importing about 1,600 workouts of 20 sets uses a day's rows. What was stored stays, and sending the file again the next day adds the rest.
- A row holds 2 MB, so an exercise photo is at most 1.9 MB. The app makes photos smaller than that before it sends them.
- All users share one database object, which answers about 1,000 requests a second. That suits a person, a family or a club, not a public service.

## Checks

`npm test -w @lyftr/api` runs the API in Node over `node:sqlite`. `npm run type-check -w @lyftr/api` checks the types.
