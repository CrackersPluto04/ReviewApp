# ReviewApp

A full-stack platform for rating and reviewing movies, series and music. Users write scored reviews, discuss them in reply threads, organize titles into collections, follow each other, earn achievements and get in-app notifications. An optional monthly Premium subscription (Stripe, test mode) sits on top. It ships with a web client and a native Android client, both backed by the same ASP.NET Core API, and all three parts have automated test suites that run in CI.

Movie and series data comes from [TMDb](https://www.themoviedb.org/), music data from [Spotify](https://developer.spotify.com/).

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
  - [1. Backend](#1-backend-reviewappapi)
  - [2. Web frontend](#2-web-frontend-review-app)
  - [3. Android app](#3-android-app-review-app-android)
- [Configuration reference](#configuration-reference)
- [Testing](#testing)
- [Building for production](#building-for-production)
- [Security overview](#security-overview)
- [Known limitations and roadmap](#known-limitations-and-roadmap)
- [License](#license)

## Features

### Media and reviews

- **Home**: rows of popular movies, series and music above a feed of the newest public reviews. Each block loads, fails and retries independently.
- **Discovery**: search and browse movies, series and music as poster grids, with a discover page for each media type and its filters (genre, year, runtime, market, sort).
- **Media pages**: a hero with the poster, the community score and a "Rate & review" action, above the title's reviews.
- **Reviews**: a 1–10 score (one decimal place) plus optional text, pros and cons. You can edit or delete your reviews, each title shows its aggregate score, and every review has its own visibility (`Private` / `FollowersOnly` / `Public`).
- **Review replies**: threads up to three levels deep (review → reply → reply to reply), with "load more" paging. Replies follow the visibility of their review, and private reviews can't be replied to. A deleted reply stays as a placeholder while other replies still answer it.
- **Review pages**: every review has its own page (`/review/:id`). With `?reply=` the page opens the thread, scrolls to that reply and highlights it.

### Collections

- Create named collections, add or remove titles, and reorder them by drag and drop. Collections have the same visibility levels as reviews.
- Every account has a permanent **Favourites** collection, which can't be renamed or deleted.

### Social

- Public profiles with bio, avatar and tabs for the user's reviews, collections and achievements.
- Profiles open on an **Overview** tab: review, collection and achievement counts, the average score and score distribution, the media type mix, the top achievements, the highest-scored titles, the newest reviews and the first Favourites. Each number leads to its tab.
- Follow and unfollow users, see follower and following lists, remove followers, and search for users.

### Achievements

- Tiered achievements (bronze / silver / gold) for reviews per media type, total reviews, replies, low-score reviews and collections created.
- Filter achievements by status and category and sort them on the profile's Achievements tab. Each card flips to show its details.
- Unlocking a tier shows a toast (web) or banner (Android) right away and also creates a notification. Progress keeps the highest count reached, so deleting content never takes an achievement away.

### Notifications

- In-app notifications for replies to your reviews and replies, new followers, achievement unlocks and account/security events.
- An unseen-count badge in the header, refreshed every 45 seconds and right after your own actions.
- Seen/unseen filters, sorting, mark seen or unseen, mark all as seen, delete, and delete all seen. "Take me there" opens the related review, reply, profile or achievement.

### Account and security

- Registration and login with JWT sessions in an httpOnly cookie.
- **Email verification**: a verification link is sent at sign-up, with a banner and a resend option until the address is verified.
- **Two-factor authentication** with emailed one-time codes. Turning it on or off takes your password and then a code.
- **Account settings**: change your username, email (confirmed through a link sent to the new address, with a notice to the old one) and password, and log out of all devices.
- Changing your password, confirming a new email or logging out everywhere ends every other active session.
- Transactional emails (HTML + plain text) are sent over SMTP in the background.

### Premium subscription

- One monthly **Premium** plan, paid through [Stripe](https://stripe.com/) (test mode only). The Premium page shows Free vs Premium, the Subscribe button (Stripe Checkout), and for subscribers the status, dates, cancel / resume and "Manage payment details" (the Stripe customer portal).
- Cancelling stops renewal and keeps access until the end of the paid period. A failed payment gets a 5 day grace period. Subscribers get a gold badge and avatar ring, notifications for started, failed, cancelled and ended subscriptions, and emails for the same events.
- The local subscription state only ever changes from what Stripe reports: webhooks are just triggers to fetch the current subscription, so they are idempotent and order-independent. A background job re-checks lapsed subscriptions.
- Features are locked by key on the server (`[RequiresFeature]`); without access the API answers **402**, and both clients turn that into a "This is a Premium feature" dialog. Premium includes **offline mode** in the Android app (see below) and **camera recognition**: take or pick a photo of a figure, poster, album cover or other collectible, an AI vision model (Google Gemini) describes it, and the app lists the related movies, series and music (resolved through TMDb / Spotify, closest relation first, 10 at a time plus "Show more"), with a daily allowance per user. Photos are processed in memory only and never stored.
- In Development a **Fake** provider activates a subscription without any payment (see [Subscriptions in development](#subscriptions-in-development)).

### Offline mode (Android, Premium)

- The Android app keeps working with no connection, e.g. on a flight or in the subway. Your own reviews, collections, profile, follow lists, notifications and achievements are kept on the phone, together with what you opened (media details, cover art, other users' pages) within an adjustable cache budget. "Make my library available offline" (Wi-Fi only by default) loads the details and covers of everything in your reviews and collections before a trip.
- Offline you can write, edit and delete reviews, create, rename, delete and reorder collections, add and remove titles (the hearts too), edit your bio and picture, follow and unfollow, and mark or delete notifications. Every change shows at once with a "Waiting to sync" marker; a list of waiting changes in plain language lets you discard one. Review text you were typing survives the app being closed.
- When the connection returns, the app syncs by itself (and a background job sends the changes even if the app is closed). Each change is applied exactly once, in the order you made it, through a batch endpoint that answers per change. Several edits of one thing are combined, things created offline can be used right away (their temporary IDs become the real ones), and a 429 just pauses the sync. Achievements earned by the sync are shown together with a summary ("Synced 7 changes. You unlocked 1 achievement.").
- Conflicts are never resolved silently: changes to different fields are merged automatically, and the rest goes to "Sync issues", where you choose (keep mine, use the other version or edit a combination of both texts, recreate something deleted elsewhere, rename or merge a collection whose name is taken). The web app keeps "last write wins".
- The app opens logged in without a connection for up to 7 days after the backend last confirmed your session and Premium; after that the data stays readable but editing waits for a connection. Changes you made stay yours: they are still sent after Premium ends, and logging out with unsent changes warns first.
- The data on the phone is encrypted (SQLCipher, one database per account, key wrapped by the Android Keystore) and excluded from backups. Replies, searches of new titles, camera recognition and account changes need a connection.

### Design and usability

- **One design language on both clients**: a warm cream light theme and a warm charcoal dark theme, a terracotta accent, sage secondary and Premium gold, Plus Jakarta Sans for text and Fraunces for headings. The palette is defined once in `review-app/src/theme/palette.ts` and mirrored on Android, and tests keep the two in step and check WCAG AA contrast in both themes.
- **Theme**: System, Light or Dark, saved across sessions.
- **Responsive web UI** with three layouts: phones get a compact top bar and bottom navigation, tablets a one-row header, desktops the full header with side columns for filters.
- Dates, times and prices are shown in English in the viewer's time zone, whatever the device language.

### Android app

The native Android client covers the web app's features: auth with 2FA, home feed, search and discover, media details, reviews and reply threads, profiles and follow lists, collections with drag-to-reorder, Favourites and add-to-collection shortcuts on every media card, achievements, notifications, account settings and the Premium subscription (payment pages open in the browser and return to the app through a `reviewapp://subscription/{result}` deep link). Sessions persist across restarts in an encrypted cookie store. Review pages also open from `reviewapp://review/{reviewId}?replyId={replyId}` deep links. Premium users also get camera recognition (CameraX or the photo picker) and offline mode (above).

The UI is Material 3 themed with the shared palette and bundled fonts: edge-to-edge screens with bottom navigation (each tab keeps its own back stack), a splash screen and adaptive launcher icon, skeleton loading, pull to refresh, filters in bottom sheets, haptic feedback, animated screen transitions with predictive back, and layouts checked at 200 % font size and with animations turned off.

## Tech stack

| Layer | Technology |
|-------|------------|
| Backend | ASP.NET Core 8 Web API (C#), Entity Framework Core 8, Swagger (Swashbuckle) |
| Database | SQL Server (a few invariants are enforced by triggers created in migrations) |
| Web frontend | [Preact](https://preactjs.com/) (via `preact/compat`) + TypeScript, [Vite](https://vitejs.dev/), [MUI 7](https://mui.com/), React Router 7, [dnd-kit](https://dndkit.com/), self-hosted fonts via [Fontsource](https://fontsource.org/) |
| Android | Kotlin, Jetpack Compose + Material 3, Navigation Compose (type-safe routes), Retrofit + OkHttp + kotlinx.serialization, Coil, DataStore, [Reorderable](https://github.com/Calvin-LL/Reorderable), CameraX, Room (KSP) on [SQLCipher](https://www.zetetic.net/sqlcipher/), WorkManager, Core SplashScreen, bundled variable fonts. Min SDK 26, target SDK 37 |
| Design | [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Fraunces](https://fonts.google.com/specimen/Fraunces) (SIL Open Font License), one shared palette for both clients |
| Auth | JWT (HS256) in an httpOnly `__Host-` cookie, server-side revocation, BCrypt password hashing, email-based 2FA |
| Email | MailKit over SMTP, sent by a background queue |
| Payments | Stripe (Stripe.net, test mode), plus a Development-only Fake provider |
| External APIs | TMDb (movies/series), Spotify Web API (music) |
| Tests | Backend: xUnit, Shouldly, NSubstitute, `WebApplicationFactory`, real SQL Server. Web: Vitest, jsdom, Testing Library, MSW. Android: JUnit, plus AndroidX instrumented tests on an emulator. All three run in GitHub Actions (the Android instrumented tests locally) |

## Project structure

```
ReviewApp/
├── ReviewApp.Api/              # ASP.NET Core Web API
│   ├── Controllers/            # Auth, Security, User, Media, Review, ReviewReply,
│   │                           # Collection, Follower, Achievement, Notification,
│   │                           # Subscription, Recognition, Sync
│   ├── Services/               # Business logic, TMDb/Spotify clients, email queue
│   │                           # and sender, achievement and notification logic,
│   │                           # subscriptions and entitlements, camera recognition,
│   │                           # offline sync (Sync/), background jobs
│   ├── DAL/                    # AppDbContext, entities, achievement seed data
│   ├── DTOs/                   # Request/response contracts
│   ├── Enums/                  # Shared enums (visibility, media type, tiers, ...)
│   └── Migrations/             # EF Core migrations (including SQL triggers)
├── ReviewApp.Api.Tests/        # Backend tests: Unit/, Integration/ (real SQL Server), Http/
│                               # (whole pipeline), Support/ (test host, fakes, builders)
├── review-app/                 # Preact + TypeScript web frontend
│   ├── public/achievements/    # Achievement icons (SVG)
│   ├── tests/                  # Vitest suite, mirrors src/ (+ support/ helpers)
│   └── src/
│       ├── components/         # Reusable UI components and dialogs
│       ├── pages/              # Route-level pages
│       ├── services/           # API clients, one per backend controller
│       ├── context/            # Auth, notification, achievement-toast and Premium upsell providers
│       ├── hooks/              # Shared hooks (e.g. paged lists, reply list paging)
│       ├── theme/              # Palette, MUI theme, theme mode and screen classes
│       ├── utils/              # Validation, formatting, achievement and notification helpers
│       └── types/              # Shared TypeScript types
└── review-app-android/         # Native Android client (Kotlin + Compose)
    └── app/src/
        ├── main/java/com/reviewapp/android/
        │   ├── di/             # Manual dependency container
        │   ├── data/           # Retrofit APIs, DTOs, repositories, encrypted session store,
        │   │                   # offline database (local/offline/) and sync (sync/)
        │   ├── domain/         # Domain models
        │   ├── ui/             # Screens + ViewModels per feature, shared components,
        │   │                   # navigation, theme (palette, type, shapes, motion)
        │   └── util/           # Validation, formatting, filters (mirroring the web app)
        ├── main/res/font/      # Bundled Plus Jakarta Sans and Fraunces (licenses in assets/licenses/)
        ├── debug/              # Debug-only network config that trusts the local dev certificate
        ├── test/               # JVM unit tests
        └── androidTest/        # Instrumented tests (encrypted database, sync scenarios)
```

The CI workflows of the three test suites are in `.github/workflows/`.

## Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0) and the EF Core CLI: `dotnet tool install --global dotnet-ef --version 8.*`
- [Node.js](https://nodejs.org/) 22.22+ or 24.15+ and npm (Node 24 is pinned in `review-app/.nvmrc`; Vite 7, Vitest 5 and MSW need a recent Node)
- SQL Server (e.g. LocalDB, which ships with Visual Studio). It is also all the backend tests need: no Docker, no settings file, no network
- API credentials for [TMDb](https://www.themoviedb.org/settings/api) and [Spotify](https://developer.spotify.com/dashboard) (client ID and secret)
- A [Google AI Studio](https://aistudio.google.com/apikey) API key for camera recognition (Gemini). Optional: without one, switch recognition to the Fake provider (see [Camera recognition in development](#camera-recognition-in-development))
- A local SMTP catcher for development emails, e.g. [Mailpit](https://mailpit.axllent.org/) (optional, but you need it to complete verification, email-change and 2FA flows)
- Optional, only to try real payments: a [Stripe](https://stripe.com/) account in test mode and the [Stripe CLI](https://docs.stripe.com/stripe-cli). Development works without it through the Fake provider
- For the Android app: [Android Studio](https://developer.android.com/studio) with Android SDK 37, JDK 17+ (Android Studio's bundled JBR works) and an emulator or device running Android 8.0 (API 26) or newer

## Getting started

### 1. Backend (`ReviewApp.Api/`)

Create `ReviewApp.Api/appsettings.Development.json`. It is gitignored, so each developer keeps their own copy:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=ReviewAppDb;Trusted_Connection=True;MultipleActiveResultSets=true"
  },
  "Jwt": {
    "Key": "<a long random secret, at least 32 bytes>",
    "Issuer": "ReviewApp.Api",
    "Audience": "review-app"
  },
  "Tmdb": {
    "BaseUrl": "https://api.themoviedb.org/3/",
    "ApiKey": "<your TMDb API key>"
  },
  "Spotify": {
    "ClientId": "<your Spotify client ID>",
    "ClientSecret": "<your Spotify client secret>"
  },
  "Gemini": {
    "ApiKey": "<your Google AI Studio API key>"
  }
}
```

The API refuses to start without `Gemini:ApiKey` while camera recognition is enabled with the Gemini provider; to run without a key, see [Camera recognition in development](#camera-recognition-in-development).

Then, from `ReviewApp.Api/`:

```bash
dotnet restore
dotnet ef database update            # create/update the local database
dotnet run --launch-profile https
```

The API listens on `https://localhost:7140` (and `http://localhost:5062`). Swagger UI is at `https://localhost:7140/swagger` in Development. If this is the first time you use the ASP.NET Core dev certificate on this machine, trust it with `dotnet dev-certs https --trust`.

**Emails in development.** The committed settings send mail to an SMTP server on `localhost:1025` with no authentication. The easiest option is Mailpit, either its [downloadable binary](https://mailpit.axllent.org/docs/install/) or Docker:

```bash
docker run -d --name mailpit -p 1025:1025 -p 8025:8025 axllent/mailpit
```

Open `http://localhost:8025` to read the verification links and 2FA codes. If no SMTP server is running, sending fails in the background (and is logged), and the rest of the API keeps working. To send real emails, override the `Email` section in `appsettings.Development.json` (see [Configuration reference](#configuration-reference)).

#### Subscriptions in development

The committed `Subscription:Provider` is `Fake`: there is no payment and no account, "checkout" activates a 30 day subscription at once. It is only allowed in Development (the API refuses to start with it elsewhere). `POST /api/Subscription/dev/simulate` (Development only) plays `PaymentFailed`, `Renewed`, `Ended` or `Lapsed` against your fake subscription, so you can see the notifications, emails and expiry handling.

To try Stripe in test mode, add this to `appsettings.Development.json` (the API refuses to start with `Stripe` and a missing key):

```json
{
  "Subscription": { "Provider": "Stripe" },
  "Stripe": {
    "SecretKey": "<sk_test_...>",
    "WebhookSecret": "<whsec_...>",
    "PriceId": "<a monthly EUR price>"
  }
}
```

Forward webhooks with the Stripe CLI (its `whsec_...` is printed by `stripe listen --print-secret`) and pay with the test card `4242 4242 4242 4242`:

```bash
stripe listen --all-snapshot --forward-to https://localhost:7140/api/Subscription/webhook --skip-verify
```

The displayed price (`Subscription:PriceAmount` / `Currency`) must match the Stripe price. Without the CLI the checkout return page still picks the subscription up through `sync`.

#### Camera recognition in development

The committed `Recognition` settings use Google Gemini (model `gemini-3.8-flash`, falling back to `gemini-3.5-flash` and then `gemini-3.5-flash-lite` when a model is overloaded or times out) and need `Gemini:ApiKey`. The free tier of Google AI Studio may use the submitted photos to improve Google's products, so only send your own test photos with it; a real deployment needs a key of a billing-enabled project.

Without a key, use the Fake provider (Development only). It answers every photo with a canned "Iron Man statue" instead of calling the AI, and still looks the results up on TMDb and Spotify:

```json
{
  "Recognition": { "Provider": "Fake" }
}
```

Setting `Recognition:Enabled` to `false` switches the feature off instead (the endpoints answer 503).

### 2. Web frontend (`review-app/`)

From `review-app/`:

```bash
npm install
npm start
```

The Vite dev server always serves HTTPS on `https://localhost:5173` (via `@vitejs/plugin-basic-ssl`) and opens the browser. It expects the API at `https://localhost:7140`, so run the backend with the `https` profile. The CORS policy allows the origin configured in `App:FrontendBaseUrl`. Other scripts: `npm run build`, `npm run preview`, `npm run typecheck`, `npm test` (see [Testing](#testing)).

### 3. Android app (`review-app-android/`)

The app calls `https://localhost:7140/api/` and reaches the API on your machine through `adb reverse`, so the hostname matches the ASP.NET dev certificate. This works on both emulators and USB-connected devices.

1. **Export the dev certificate once.** Debug builds trust `app/src/debug/res/raw/aspnet_dev_cert.pem`, which is per developer and gitignored. The export also writes the certificate's **private key**, so export it outside the project and copy only the `.pem` file (everything in `res/raw` gets packaged into the APK):

   ```bat
   dotnet dev-certs https --export-path %TEMP%\aspnet_dev_cert.pem --format Pem --no-password
   mkdir app\src\debug\res\raw
   copy %TEMP%\aspnet_dev_cert.pem app\src\debug\res\raw\
   del %TEMP%\aspnet_dev_cert.pem %TEMP%\aspnet_dev_cert.key
   ```

   Without this file the debug build (and so `testDebugUnitTest` too) fails with `resource raw/aspnet_dev_cert not found`.

2. **Start the API** with the `https` profile (see step 1).

3. **Forward the port.** Repeat this after every emulator or device boot:

   ```bash
   adb reverse tcp:7140 tcp:7140
   adb reverse tcp:5062 tcp:5062   # only to pay for Premium: the checkout return page (plain HTTP)
   ```

4. **Build and install** from `review-app-android/` (on Windows, use `gradlew.bat`):

   ```bash
   ./gradlew installDebug
   ```

   You can also open `review-app-android/` in Android Studio and run the `app` configuration. Release builds trust only the system CAs.

5. **Trying offline mode** (optional). It needs a Premium account: with the Fake subscription provider (the committed setting, or `Subscription__Provider=Fake` if your local settings use Stripe), subscribing on the Premium screen activates Premium without payment. Turn airplane mode on, and because `adb reverse` tunnels through adb (the API would still answer), also cut the tunnel; restore it to come back online:

   ```bash
   adb shell cmd connectivity airplane-mode enable
   adb reverse --remove tcp:7140
   # ... use the app offline ...
   adb reverse tcp:7140 tcp:7140
   adb shell cmd connectivity airplane-mode disable
   ```

## Configuration reference

All backend settings live in `ReviewApp.Api/appsettings*.json` or environment variables (e.g. `Jwt__Key`).

| Key | Required | Description |
|-----|----------|-------------|
| `ConnectionStrings:DefaultConnection` | Yes | SQL Server connection string |
| `Jwt:Key` | Yes | HMAC signing key. The API won't start if it's missing or shorter than 32 bytes. |
| `Jwt:Issuer`, `Jwt:Audience` | Yes | Token issuer and audience |
| `App:FrontendBaseUrl` | Yes | Web frontend origin, used for CORS and for links in emails. Defaults to `https://localhost:5173`; the API won't start without it. |
| `Tmdb:BaseUrl`, `Tmdb:ApiKey` | Yes | TMDb API access |
| `Spotify:ClientId`, `Spotify:ClientSecret` | Yes | Spotify client-credentials access |
| `Email:Host`, `Email:Port` | Yes | SMTP server (default `localhost:1025`) |
| `Email:Security` | No | `None`, `StartTls` or `SslOnConnect` |
| `Email:Username`, `Email:Password` | No | SMTP credentials (leave empty for no auth) |
| `Email:FromAddress`, `Email:FromName` | Yes | Sender of the account emails |
| `Subscription:Provider` | Yes | `Fake` (Development only, no payment) or `Stripe`. Committed as `Fake`; the API refuses to start with `Fake` outside Development. |
| `Subscription:PriceAmount`, `Currency`, `Interval` | No | The price shown on the Premium page. Must match the Stripe price (default 4.99 EUR / month). |
| `Subscription:MobileReturnBaseUrl` | No | Where the checkout return page for the Android app lives (default `http://localhost:5062`). Deployed, set it to the public HTTPS API URL. |
| `Stripe:SecretKey`, `Stripe:WebhookSecret`, `Stripe:PriceId` | With `Stripe` | Stripe test-mode keys and the monthly price ID. The API won't start without them when the provider is `Stripe`. |
| `Recognition:Enabled` | No | Camera recognition on or off (default on). Off, its endpoints answer 503. |
| `Recognition:Provider` | No | `Gemini` (committed) or `Fake` (Development only, a canned answer without an AI call). |
| `Recognition:Model`, `FallbackModels`, `DailyLimitPerUser` | No | The Gemini model, the models tried next when it is overloaded, and the recognitions a user gets per day (default 20). |
| `Gemini:ApiKey` | With `Gemini` | Google AI Studio API key. The API won't start without it while recognition is enabled with the Gemini provider. |
| `RateLimiting:PermitMultiplier` | No | Multiplies every rate limit (default 1). The backend tests raise it so they don't hit the limits. |

For a real deployment, generate the JWT key randomly (e.g. `openssl rand -base64 64`) and pass it and the other secrets through environment variables or a secret store, not a committed file.

## Testing

Every part has its own suite and its own GitHub Actions workflow (`.github/workflows/`). The workflows run on pull requests and on pushes to `main` that touch that part, or by hand from the Actions tab (`workflow_dispatch`). Feature branches are tested through their pull request. None of them needs secrets, and each uploads its results as an artifact.

- **Backend** (`ReviewApp.Api.Tests/`, xUnit + Shouldly + NSubstitute). Needs only the .NET SDK and SQL Server LocalDB; it creates a throwaway database from the real migrations (so the triggers and seeds exist) and drops it afterwards, and never touches `ReviewAppDb`. Three layers: `Unit/` (pure logic), `Integration/` (the real services against the real database, with TMDb, Spotify, Stripe and email faked) and `Http/` (requests through the whole pipeline: auth cookie, rate limits, status codes, the paywall).

  ```bash
  cd ReviewApp.Api
  dotnet test ReviewApp.Api.sln                                                   # everything
  dotnet test ReviewApp.Api.sln --filter "FullyQualifiedName~Tests.Integration"   # one layer
  dotnet test ReviewApp.Api.sln --settings ../ReviewApp.Api.Tests/coverage.runsettings --collect "XPlat Code Coverage"
  ```

  In CI (`backend-tests.yml`) it runs on Ubuntu against a SQL Server service container.

- **Web frontend** (`review-app/tests/`, Vitest + jsdom + Testing Library + MSW). Needs only Node: the whole network is faked, so no backend, browser or internet is required, and any request without a handler fails the test. Locale and time zone are pinned so the results are the same everywhere. The tests mirror `src/` with one `Foo.test.tsx` per source file.

  ```bash
  cd review-app
  npm test                  # everything
  npm run test:coverage     # + coverage report (coverage/index.html)
  npm run typecheck         # tsc over src/ and tests/
  ```

  A palette test checks WCAG AA contrast of the theme's text and accent pairs.

  In CI (`frontend-tests.yml`): type check, tests with coverage and a production build.

- **Android** (`review-app-android/app/src/test/`, JUnit): JVM unit tests for validation, formatting, API JSON parsing, achievement filtering/sorting, the profile overview's numbers, reply-thread and notification-list state, collection membership caching, the account-settings forms, the subscription card rules, the offline mode rules (grace period, connectivity, the changes feed, combining and ordering queued changes, retries, conflict resolution, the texts) and the theme (the palette matches the web's value for value and meets WCAG AA in both themes). Instrumented tests (`app/src/androidTest/`) run on an emulator or device: the encrypted offline database and the sync's failure scenarios (lost answers, drops between batches, 401, 429, conflicts, the app killed mid-sync, every conflict resolution) against a scripted backend.

  ```bash
  cd review-app-android
  ./gradlew testDebugUnitTest
  ./gradlew connectedDebugAndroidTest -Pandroid.injected.androidTest.leaveApksInstalledAfterRun=true
  ```

  Without that property Gradle uninstalls the app after the instrumented run, which also logs it out and deletes its offline data.

  In CI (`android-tests.yml`): JDK 25, then the unit tests and a debug build (no emulator, so the instrumented tests run locally). The workflow creates a throwaway self-signed `aspnet_dev_cert.pem`, because the real one is gitignored and the debug resources need the file.

## Building for production

```bash
# Backend
cd ReviewApp.Api
dotnet publish -c Release

# Web frontend
cd review-app
npm run build          # outputs to review-app/dist

# Android
cd review-app-android
./gradlew assembleRelease
```

The frontend and the Android app currently have the API address hardcoded to `https://localhost:7140` (`src/services/*` and `BuildConfig.API_BASE_URL` in `app/build.gradle.kts`). Update them before deploying anywhere else. You also need to set up release signing for the Android APK.

## Security overview

- **Sessions**: the JWT is stored only in an httpOnly, `Secure`, `SameSite=Strict`, `__Host-` prefixed cookie (8 h lifetime), never in JavaScript-readable storage. On Android it is encrypted at rest with an Android Keystore AES-GCM key.
- **Revocation**: each token carries a per-user version that is checked on every request. Bumping the version (password change, confirmed email change, "log out of all devices") ends every session, including pending 2FA logins.
- **Security tokens**: email-verification links, email-change links and 2FA codes are stored only as SHA-256 hashes. Each one is single-use and expires. Codes burn after 5 wrong attempts, and resends have a 60 s cooldown. Links are confirmed by a POST from the frontend, so mail scanners that prefetch links can't use them up.
- **Rate limiting**: a global limit of 300 requests per minute, plus stricter policies for login/registration/2FA (10 per 10 min per IP), credential changes (5 per 10 min), email links, email sending, subscription actions that call the payment provider (15 per 10 min per user) and the TMDb/Spotify-backed media endpoints (60 per minute). Rejected requests get `429` with a JSON error body.
- **Offline data**: the Android offline copy is a SQLCipher database per account, its random key wrapped by an Android Keystore key, kept in `noBackupFilesDir` and excluded from backups and device transfers. Changes are only ever sent by the account that made them (the server checks the user too), and the sync endpoints have their own rate limit (a burst of 20, then one request every 6 s).
- **Payments**: card details never touch this app, payment pages are Stripe's. Webhooks are signature-verified, and the stored subscription changes only from what Stripe reports. Premium access is read from the database on every request, never from the JWT, so changes apply on the next request.
- **Other measures**: logins for unknown emails take as long as real ones (checked against a dummy BCrypt hash), so response times don't reveal which emails are registered. Passwords are capped so they stay within BCrypt's 72-byte limit, HSTS is on outside Development, and email bodies are never logged.

## Known limitations and roadmap

- 2FA uses emailed codes only. **TOTP** (authenticator apps) and **recovery codes** are planned.
- Notifications are in-app only. There are no browser push or Android system notifications yet.
- Email links (verification, email change) open the web frontend, and the Android app doesn't handle them.
- Rate-limit counters and the outgoing email queue are kept in memory, so restarting the API resets them. Every email flow has a resend option.
- Premium is a single monthly plan in Stripe **test mode**. Cancelling a subscription is not yet tied to account deletion, which doesn't exist.
- Offline mode: replies can't be written offline, and a review saved offline is always sent (there are no device-only drafts). A session revoked elsewhere (password change, "log out of all devices") only reaches a phone in offline mode when it is back online, at most 7 days later; this is by design.
- The Android splash screen follows the device's light / dark setting rather than the app's theme choice; the first app frame already uses the app's theme.

## License

This project is licensed under the [MIT License](LICENSE).
