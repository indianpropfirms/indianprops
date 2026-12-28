# IndianProps — Landing Page MVP

**IndianProps** — Discover. Compare. Trade Smarter.

A responsive, frontend-only landing page for India's independent trading firm discovery and review platform. Built with Next.js (App Router), TypeScript, Tailwind CSS v4 and shadcn/ui.

## What's included

- `/` — full landing page (hero with comparison layout preview, six feature cards, Why IndianProps, how it works, illustrative coupons and reviews previews, about, CTA, footer with trading risk disclosure at the very bottom)
- `/risk-disclosure` — static dedicated risk disclosure page
- Placeholder navigation uses a "Coming Soon" dialog; no broken links or buttons
- No database, authentication, backend APIs, forms that submit, or admin UI

Copy and structured content live in `src/lib/content.ts`; reusable section components live in `src/components/sections/`.

## Run locally

Requires Node.js 22+ (Node.js 24 recommended) and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production check:

```bash
npm run lint
npm run build
npm start
```

## Push to GitHub

```bash
git init                       # skip if already a repository
git add .
git commit -m "Initial IndianProps landing page"
git branch -M main
git remote add origin https://github.com/<owner>/<repo>.git
git push -u origin main
```

Create an empty repository on GitHub first (without a README or license) if you don't have one yet.

## Deploy to AWS Amplify

AWS CLI v2 with `aws amplifygen3` is required. Sign in with `aws login`, then verify credentials with `aws sts get-caller-identity`.

From this project folder:

```bash
aws amplifygen3 create --name indianprops --git https://github.com/<owner>/<repo> --git-branch main
aws amplifygen3 deploy
```

- `create` writes `amplify.jsonc` (commit this file; `.amplify/` is already gitignored) and connects the GitHub repository. If GitHub isn't connected to Amplify Gen 3 yet, the CLI prints an AWS Console link — sign in to AWS and GitHub there to install the **AWS Amplify Gen 3** GitHub App, then re-run the command.
- `deploy` publishes to the `preview` environment and prints the `Visit:` URL.
- With Git connected, pushes to `main` deploy to `production` and other branches/PRs to `preview`. Production deployment requires explicit confirmation: `aws amplifygen3 deploy --env production`.

To set the canonical URL for SEO once you have a domain or Amplify URL:

```bash
aws amplifygen3 var set NEXT_PUBLIC_SITE_URL https://<your-amplify-url>
```
