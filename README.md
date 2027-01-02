# Liftjack

A workout, food and body weight tracker. One thing per screen, black and white, made for a phone in a gym.

![Today, a set, rest and progress](docs/screens.png)

- **Today** shows the next workout and the muscles it trains.
- **A set** is one big number and one button. The video, the muscles and the steps are one tap away.
- **Food** counts calories and macros, with search and barcodes from Open Food Facts.
- **Progress** has your lifts, your sets per muscle, your weeks and your body weight.

English and Spanish, kilograms or pounds, dark or light. Your data exports as JSON or CSV, and workouts import from CSV.

## Run it

It runs on Cloudflare as one Worker, with all data in one SQLite database. The free plan is enough for a person or a family.

```bash
npm ci
npm run web -w @liftjack/api     # builds the web app
npm run dev -w @liftjack/api     # http://localhost:8787
```

To sign in on your own computer, put `DEV_SIGN_IN=true` and a `JWT_SECRET` in `apps/api/.dev.vars`. The settings, the deploy and the limits are in [apps/api](apps/api/README.md). What it stores is in [PRIVACY.md](PRIVACY.md).

## Where it comes from

Liftjack is a fork of [Lyftr](https://github.com/Cawlumm/lyftr) by cwlumm, from commit `5a4a0059`, the last one under the MIT license. Lyftr's later versions are under the AGPL, and none of their code is here.

- `apps/app` and `packages/shared` are Lyftr's app with a new design, without its native release setup.
- `apps/api` is new: the server, written for Cloudflare Workers. Lyftr's Go server and everything to host it are gone; the git history has them.

**Don't merge from Lyftr.** Anything after `5a4a0059` would bring the AGPL with it. The `main` branch here is GitHub's copy of Lyftr and isn't part of Liftjack.

## License

The code is under the [MIT license](LICENSE). The filmed exercise videos are not: they come from [wger](https://wger.de), filmed by Goulart, and from [Wikimedia Commons](https://commons.wikimedia.org), and are under Creative Commons licenses. The drawn ones are under the MIT license too, or in the public domain (CC0). [CREDITS.md](apps/app/public/clips/CREDITS.md) says which is which.
