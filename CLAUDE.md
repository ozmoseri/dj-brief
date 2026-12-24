# סגרנו אירוע

Hebrew, RTL, mobile-first web app for event DJs. The DJ sends each client one link. The client signs a contract, fills in event details, music and a shared timeline, and the DJ gets a run sheet for the laptop at the event.

Slogan: "פחות וואטסאפ. יותר רחבה." Always answer the owner in Hebrew. Never use an em dash in any output.

**This repo is public.** Never write here: the admin key or any `#k=` link, service keys, names of real DJs, clients or partners, business plans, or pricing that is not already on the landing page. Business notes live outside the repo.

## Live

- Site: https://ozmoseri.github.io/dj-brief/ (GitHub Pages, deploys from `main`, about a minute after a push)
- The Supabase anon key in `index.html` is public by design.

## Routes (one page, `index.html`)

- `?l` landing, `?try` DJ-side demo (in-memory sample data, no server calls, no storage), `?x` DJ directory, `?d=<slug>` public DJ profile
- `?e=<token>` client form, `?r=<token>` review, `?c=<contract_token>` contract signing
- `#k=<key>` admin. The key is kept in localStorage `djkey` and removed from the address.
- `&demo` on `?x`, `?d`, `?l` shows clearly labelled sample content. Never insert invented reviews into real data.
- `?tour` landing with the 3D tour open. `tour/` is its share link.
- Entry pages `dj/`, `event/`, `contract/`, `review/`, `p/` carry the right WhatsApp preview (Open Graph) and forward to the routes above. The app generates these links. The older root links (`?e=` and so on) must keep working forever.

## Code

- `index.html`: the whole app, vanilla JS, no build step. One `S` state object, `render()` redraws from state, events are delegated from `#app` through `data-act`.
- Saving: `touch()` marks dirty and writes the unsaved copy to localStorage (`pend_c_<token>`, `pend_a_<event id>`), `flush()` sends it, `saveNow()` resolves to true only when the server has it. `drain()` sends DJ edits that were left behind offline. Never tell the user something was sent before `saveNow()` returned true.
- Merging: `merge3(base, local, remote)`. Lists are merged per item, special moments per key, timeline rows by `id`, long notes by joining. Do not go back to whole-field merging.
- `ctDraft()`: the contract being prepared, kept in localStorage `ctd_<event id>`. Unedited text follows the event details, edited text is never overwritten without asking.
- `attention()`: the "דורש תשומת לב" list. WhatsApp buttons open a prefilled chat and a human presses send.
- Booth: `renderBooth()` draws once and `tick()` updates in place. Songs marked as played are kept on the device (`played_<event id>`).
- Motion and sound: `initStage()` (landing stage: chat bubbles turn into a dance floor, pads and a beat made with WebAudio, sound only after a tap), `party()` (confetti), `openStudio()` (story image, or a short mp4 where the browser can record one, drawn by `drawStory`), `tonightHTML()` (tonight card with countdown). Everything decorative checks `calm()` (reduced motion). Celebrations fire once, after the action really succeeded.
- 3D tour: `tour.js` (all scenes, sound, live tour, booth flight and the film edit) and `three.min.js` (a trimmed Three.js bundle, MIT). Nothing loads them until `goTour()` or `warmBooth()`. `createWorld().frame(stage, t, T)` draws any moment, so the tour and the film share one scene. `tour/0..5.jpg` are the stills for reduced motion and for devices without WebGL. All its CSS classes start with `tr-`.
- `flyBooth()` plays the short flight into the booth once per event, after `render()` has already drawn the booth, and only when the file is loaded. On a real account it never plays on the day of the event or the day after, because building the 3D world blocks the page for a moment.
- `attentionHTML()` keeps chores and good news (`NEWS`) in separate boxes with separate counters.
- "גל הרחבה": `waveHTML` (editable) and `waveSVG` (read only), stored as `events.data.energy`, five numbers 0 to 100. `norm()` drops anything else. It is saved only after the client touches it.
- Accounts: `dj_get` returns `account` (`plan`: founder, trial, paid, paused; `trial_ends_at`, `days_left`, `can_create`, `is_owner`, `google`). `acct()` treats a missing account as unlimited, so the page also works with an older server. Only opening a NEW event depends on the plan. Existing events, client links, contracts and the booth never do.
- Signup: the browser makes the private key (`newKey()`, kept as `newkey` until an answer comes), `dj_signup` opens the account with it, and sending the same key again returns the same account. `openAccount()` stores it and enters the admin. One account per phone. When the places are taken it falls back to `join_request` (waiting list). Seats on the landing page come from `signup_status`, never from a written number.
- Google (`goGoogle`, `fromGoogle`): only another way to the same private key, through `dj_session` and `dj_link_google`. The button shows only when the provider is on in Supabase Auth and outside in-app browsers. The return is accepted only with the mark this browser made (`?g=`), so a token from anywhere else is ignored. `dj_link_google` never replaces another Google, and `dj_rotate_key` disconnects it. An email user of Supabase Auth opens nothing.
- Owner screen (`renderOwner`, `owner_*`): for accounts with `is_owner`. It shows who joined and how much they use it, never keys, clients or event contents.
- `sandbox()`: the in-memory server behind `?try`. A new `dj_*` RPC needs a case there too.
- `sw.js`: only the app page is cached as `index`. Other pages must never replace it.

## Backend

Supabase project ref `vtuyhvbgcwlzwtjlnydb` (free plan).

- Migrations are in `supabase/migrations/`, the way back is in `supabase/rollback/`. The shared DJ page (`directory`) lists full accounts only, and a frozen account has no public page.
- Every `update` and `delete` inside a function needs a `where` (Supabase refuses the others over the API).
- Tables `djs`, `events`, `join_requests`, `app_config` (signup switch, cap, trial days), `signup_log` (hashed addresses, two days). RLS on, no policies. All access goes through `security definer` RPCs gated by a secret: `dj_*` take the admin key, `client_*` the event token, `contract_*` the contract token.
- Saves send `p_base` (the `updated_at` last seen). A mismatch returns `{conflict:true,...}`.
- Event content is in `events.data` (jsonb): `names, pron, type, date, start, end, venue, city, guests, contact_name, contact_phone, genres[], vibe, moments{}, playlist, must[], nice[], no[], timeline[{id,time,title,note}], energy[5], notes, submitted, submitted_at`.
- Contracts: `djs.contract_template`, `events.contract` (`text, price, deposit, sent_at, signed{name,sig,at,agreed}`), `events.contract_token`. Signed contracts are immutable in SQL. Lists and `dj_get_event` come without the contract text and the signature image, `contract_get` returns both.
- `contract_get.event` may be live event data, so the signed view shows only what is frozen in the contract itself.
- Locking: `locked`, or automatic `lock_days` before `data.date`, enforced in `client_save`.
- `keepalive.yml` pings `rpc/directory` daily so the free project is not paused.

## Rules

- Every user-facing string is Hebrew. Isolate Latin text, phones and links with `dir="ltr"` or `.ltr`.
- Escape everything that comes from data with `esc()`. Render a link only when `okUrl()` passes, and song art only when `okArt()` passes.
- Bottom tab bar, no hamburger. Touch targets at least 44px, smallest text 13px, text contrast at least 4.5:1 (`setAccent` deepens the DJ's colour for buttons). The client form has no tab bar on purpose.
- Check in a browser before calling a change done: admin, client on a phone-sized viewport, booth, contract, one save, and one save while offline.
- Release: run a node syntax check on the script, and bump BOTH `APP_VER` in `index.html` and `djb-v<N>` in `sw.js` to the same number. Open tabs compare the two and reload themselves.
- Schema changes go through migrations, and new RPCs need `revoke ... from public, anon, authenticated` followed by an explicit `grant`.
- No automatic outbound messages.

## Update 2026-12-24 (v32, Google sign-in without a secret)

- `goGoogle()` sends the person to Google with `response_type=id_token` and a hashed nonce, and `fromGoogle()` exchanges the id_token at `/auth/v1/token?grant_type=id_token`. No client secret is used or stored anywhere.
- The Google Cloud project is `sagarnu-irua` (business account, published, basic scopes only, no logo so no review). Redirect: `https://ozmoseri.github.io/dj-brief/`. A new domain needs a new origin and redirect there.
- The button shows only when Supabase Auth reports Google as enabled: Authentication, Providers, Google, with the id from `GCID` under Client IDs. The app never uses a secret. Live and checked end to end on 2026-12-24: new person, returning person on a clean browser, disconnect and connect from settings. The Email provider can be turned off there, nothing uses it.
- With an empty `GCID` the button is hidden everywhere.

## Open work

- Billing. Today the owner marks an account as paid by hand.
- Lead form with date check on the public profile, quote and deposit in the contract link, freezing event details with the signature.
- Custom domain.

## Update 2026-12-24 (v37)

- Every alert at the top of the events page has a close button. A closed alert is remembered as `off_<kind>_<event id>` with what it was about (date, contract sent time, review time), so a new date or a new contract brings it back. Settings has a button that restores closed alerts.
- The "in X days" wording is off by default (`days_on`, switch in settings). Always print it through `soon(n)`, not `inDays(n)`, on DJ screens. Today and tomorrow always show.
- Both live in `djs.ui` (jsonb) and follow the account between devices. `dj_get` returns `ui`, and `dj_ui_set(p_key, p_set)` merges choices (null removes one, unknown names and other DJs' events are ignored). In the app change them only through `uiPut()`: it saves on the device first and sends to the account when there is a connection.
