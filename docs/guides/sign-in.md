# Sign-in and the demo account

- **Google is the only way in.** `apps/api/src/google.ts` owns it: this server asks `SIGN_IN_SITE` (`wrangler.jsonc`), a site that already signs people in with Google, who the person is, then opens a session of its own. The result travels in a ten-minute, one-use cookie that the app's `/google` page trades for tokens (`POST /auth/google/finish`).
- **An account is known by its Google id**, never by its address. An address can change hands.
- `REGISTRATION` is `first-user` (the first account closes the door), `open` or `closed`, and it is told to the app as `registration_open` on `/api/v1/info`. It is checked again inside the transaction that adds the account.
- Deleting an account asks Google again first (`apps/app/src/lib/useGoogleConfirm`). A session alone doesn't delete data.
- **On your own computer** there is no Google: `DEV_SIGN_IN=true` in `apps/api/.dev.vars` makes the button sign in to `demo@liftjack.local`, whose training is seeded at start. It works on `localhost` only, and the tests sign in as anyone with `?as=<email>` (`apps/app/e2e/signIn.ts`). Never set it on a server.
- Web only: the native apps have no way to sign in yet, as the result comes back in a cookie.
