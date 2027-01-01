# Doon Mobile Point

A storefront and review helper for a mobile phone shop. A customer scans a QR code, picks what they came in for, says how it went, gets a draft in English, Hindi or Hinglish, edits it, and posts it on Google themselves.

**Stack:** React 19, TypeScript, Vite, plain CSS, one serverless function. No database, no accounts, no tracking.

## Run it

Needs Node 22 or newer.

```bash
npm install
cp .env.example .env    # add GROQ_API_KEY to turn on the writing assistant
npm run dev             # http://localhost:5173, API included
npm run build           # type check and production build into dist/
npm test                # rules for facts, prompts, checks and the API
npm run test:browser    # every screen in real Chrome, with a stand-in for the AI
```

## Set up the shop: `src/config/business.ts`

| Field | What happens when it is empty |
|---|---|
| `googleReviewUrl` | The site says the Google link is not added yet, and offers copying only |
| `phone`, `whatsapp`, `address`, `mapsUrl`, `hours`, `instagram` | Hidden |
| `photos` | The photo section is hidden. Put files in `public/shop/` and list them here |

Colours are the variables at the top of `src/styles.css`. Wording is in `src/i18n/strings.ts`. Review questions are in `src/features/review/journey.ts`; each option's `fact` is what the AI is told, so keep it literal.

### Google review link

1. Open the shop's Google Business Profile and find the option to ask for or get more reviews.
2. Copy the link. It looks like `https://g.page/r/.../review`.
3. The shop's link is already in `googleReviewUrl`, built from its Place ID. To change it, edit it there or set `VITE_GOOGLE_REVIEW_URL` in the hosting dashboard (leave that unset otherwise: an empty value hides the link).
4. Redeploy. The value is built into the pages, so it does not change until then.

Only https links on Google's own domains are accepted. Anything else is treated as empty.

## Environment variables

| Name | Where | Needed |
|---|---|---|
| `GROQ_API_KEY` | Server only | For AI drafts. Without it the built-in writer makes the draft |
| `AI_MODEL` | Server only | Optional. Default `openai/gpt-oss-120b` |
| `AI_BASE_URL` | Server only | Optional. Another provider with an OpenAI-compatible API and JSON-schema output |
| `VITE_GOOGLE_REVIEW_URL` | Public | Optional, overrides the config file |

`GET /api/review` answers `{"ready":true}` once the key is in place. Set a monthly spend limit on the AI account: the built-in limit (15 drafts per address in 10 minutes) is per server instance and only slows casual abuse.

## Deploy (Vercel)

```bash
npx vercel link                              # first time only
npx vercel env add GROQ_API_KEY production
npx vercel --prod
```

To redeploy after a change, run `npx vercel --prod` again. To undo, roll back to an earlier deployment in the Vercel dashboard. Vercel's free Hobby plan is for non-commercial use, so a client's site needs a paid plan.

Then make the QR code from the live address: `npm run qr -- https://the-live-site`. It checks the page answers before it writes anything to `qr/`. Print at 3 cm or larger and scan it once before printing many.

## How a draft is kept honest

1. The browser sends option ids and the customer's words. The server drops anything it does not know and removes phone numbers and emails.
2. `server/facts.ts` turns them into a short list of facts. Negative answers are listed separately.
3. `server/prompt.ts` tells the model to use those facts only and keep every criticism.
4. `server/check.ts` rejects a draft with invented numbers, advertising phrases, a missing criticism, the wrong script or too many words. It goes back once. If it fails again, the built-in writer makes the draft instead.
5. If there is too little to go on, the site asks for one more detail.

The missing-criticism check relies on the model reporting what it included, and no check can catch every invented detail, so the customer is always asked to read and edit.

Every customer gets the same Google link whatever they say. Do not offer rewards for reviews or steer unhappy customers elsewhere: Google's policy forbids both.

## Screens

- `/` home, with the review pop-up (`src/features/home/Ask.tsx`): once per visit, never on `/review`.
- `/review` three steps: what for, which one, draft. The draft screen has regenerate, length, language, how it went (optional) and own words (optional). Everyone gets the same Google link whatever they choose. Keep it that way: Google does not allow steering only happy customers to reviews.
- If the AI has no key, fails or takes over 12 seconds, `src/features/review/compose.ts` writes the draft from the same answers. It adds no opinion the customer did not give.
- `/next` the coming-soon modules, `/shop` shop details, `/privacy`.
- The QR code opens `/review` directly, past the opening scene and the pop-up.

## Adding the next modules

The seven "Coming soon" cards come from `src/config/modules.ts` and have no logic behind them. To build one:

1. Create `src/features/<name>/` for its screens. Do not import from `features/review`.
2. Add its route in `src/App.tsx`, and set `href` on its entry in `modules.ts`. Make the card in `src/features/pages/Next.tsx` a link when `href` is set.
3. Put its server code in `api/<name>.ts`.

Suggested order: device list and Find My Fit, then the catalogue (both can start as plain data files), then repair tracking. Repair tracking is the first that needs a database and staff sign-in; the purchase pass, WhatsApp messages (with recorded consent) and loyalty points can then share its customer record.

## Motion

The opening scene (`src/features/home/Intro.tsx`) lasts about two seconds, plays once per visit on the home page, and can be skipped. A QR scan goes to `/review` and never sees it. All other motion is in the Motion part of `src/styles.css`. It switches off for people who have reduced motion turned on. The first paint is a skeleton in `index.html`, shown before any script loads.

If the site moves to another address, update the `og:image` link in `index.html`; it is the picture WhatsApp shows with the link.

## Folders

```
api/review.ts            the only endpoint
server/                  facts, prompt, checks, AI provider
src/config/              shop details, coming-soon modules
src/features/home/       storefront
src/features/review/     review journey
src/i18n/                three languages
scripts/                 browser tests, QR maker
```
