<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Protected: Google site-verification tag (DO NOT REMOVE)

`src/app/layout.tsx` exports `metadata.verification.google = "vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U"`, which renders
`<meta name="google-site-verification" content="vbT2fdG4X9GeREaXb4viZPYrd5k2bLxdJB7Yvo-ff6U" />` in `<head>`.

- Never remove, rename, or change this tag, and never override `verification` in any page/layout `metadata`.
- Keep it in the root layout so it renders on the home page. Removing it breaks Google Search Console ownership verification.
