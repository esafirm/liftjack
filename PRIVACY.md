# Privacy

Liftjack is run by whoever set up the server you sign in to. That person can read what is stored on it.

**What is stored:** your name, email address and settings, the id Google has for you, and the workouts, food, body weight and photos you add. It is kept in one database on the server's Cloudflare account.

**What leaves the server:** when you search for a food or scan a barcode, the server sends the words or the number to [Open Food Facts](https://world.openfoodfacts.org), without your name or account. Your browser loads the product pictures from there, so Open Food Facts sees your IP address. When you open an exercise's video with "Watch video", YouTube's player loads from youtube-nocookie.com, so YouTube sees your IP address and that you came from this site. Nothing is loaded from YouTube before that. The barcode reader is loaded from [jsDelivr](https://www.jsdelivr.com) the first time you scan.

When you sign in, menolakngantor.fyi asks Google who you are and keeps a cookie for its apps for 30 days. Liftjack stores only the id and email address from it. No Google code runs in the app.

**What is not there:** no ads, no analytics and no trackers in the app. Cloudflare keeps short-lived logs of requests to the server.

**Your data is yours:** Settings exports all of it, and deletes your account with everything in it.
