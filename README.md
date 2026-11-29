# Tab Wise: launch site

The marketing site for [Tab Wise](https://github.com/Sid-1819/tab-wise), a local-first Chrome side-panel tab manager. It lives at <https://tabwise.visionly.dev>.

This repo is the website only. The extension itself is in the [`tab-wise`](https://github.com/Sid-1819/tab-wise) repo.

## What's on the site

| Route        | Purpose                                                                          |
| ------------ | -------------------------------------------------------------------------------- |
| `/`          | Home: hero, features, how it works, "What's new" with a live preview, trust, FAQ |
| `/features`  | Feature overview                                                                 |
| `/compare`   | Tab Wise vs OneTab, Toby and Workona                                             |
| `/faq`       | Frequently asked questions                                                       |
| `/changelog` | What's new in the current version (accepts `?from=&to=`)                         |
| `/welcome`   | Page the extension opens after install                                           |
| `/privacy`   | Privacy policy                                                                   |

It also generates `robots.txt`, `sitemap.xml` and an Open Graph image (`src/app/robots.ts`, `sitemap.ts`, `opengraph-image.tsx`).

The extension opens `/welcome` on a fresh install and `/changelog?from=X&to=Y` after a major update, so keep those routes stable.

## Stack

- [Next.js](https://nextjs.org) (App Router) and React 19
- Tailwind CSS 4, with [shadcn/ui](https://ui.shadcn.com) components on Radix UI in `src/components/ui`
- `next-themes` for light/dark/system, plus [lucide-react](https://lucide.dev) icons
- [Encatch](https://www.npmjs.com/package/@encatch/web-sdk) for the optional feedback form
- TypeScript, ESLint and Prettier; `pnpm` as the package manager

> **Heads up:** this project uses a version of Next.js whose APIs may differ from what you remember. See `AGENTS.md`, and read the guides in `node_modules/next/dist/docs/` before changing framework-level code.

## Getting started

You need Node.js and [pnpm](https://pnpm.io) (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev
```

Then open <http://localhost:3000>.

### Scripts

| Command       | What it does                  |
| ------------- | ----------------------------- |
| `pnpm dev`    | Start the dev server          |
| `pnpm build`  | Production build              |
| `pnpm start`  | Serve the production build    |
| `pnpm lint`   | Run ESLint                    |
| `pnpm format` | Format the repo with Prettier |

### Environment variables

Both are optional. Without them the site works normally, but the "Feedback & Support" button does nothing (it logs a warning to the console).

```bash
# .env
NEXT_PUBLIC_ENCATCH_API_KEY=
NEXT_PUBLIC_ENCATCH_FORM_ID=
```

Never commit real keys. `.env` is for local use.

## Project structure

```
src/
├── app/                  # Routes (pages, robots, sitemap, OG image)
├── components/
│   ├── site/             # Page sections: hero, features, whats-new, footer…
│   ├── ui/               # shadcn/ui primitives
│   └── …                 # Providers: theme, Encatch, JSON-LD
├── hooks/                # use-reveal (scroll reveal), use-mobile
├── lib/
│   ├── constants.ts      # Product name, version, links, logo paths
│   ├── whats-new.ts      # Changelog notes and lede
│   ├── faq-data.ts       # FAQ questions and answers
│   ├── seo.ts            # SITE_URL, page metadata and JSON-LD helpers
│   └── encatch.ts        # Feedback SDK setup
└── styles.css            # Tailwind and theme tokens
public/                   # Logos, icons and release media
```

## Shipping a new extension version

When a new version of the extension goes out, update the site to match:

1. **Version:** set `PRODUCT_VERSION` in `src/lib/constants.ts`. It appears in the hero, `/welcome` and `/changelog`.
2. **Changelog:** replace the notes in `WHATS_NEW_NOTES` and the `CHANGELOG_LEDE` and `CHANGELOG_UPDATED` strings in `src/lib/whats-new.ts`. The home page and `/changelog` both read from there.
3. **Page copy:** refresh anything the release changes in `src/components/site/features.tsx`, `how-it-works.tsx`, `trust.tsx` (permissions), `side-panel-mockup.tsx`, `src/app/compare/page.tsx`, `src/lib/faq-data.ts` and `src/app/welcome/page.tsx`.
4. **Preview:** the "Try version X" panel in `src/components/site/whats-new.tsx` is an interactive demo. Update it so it shows the new release, not the old one.
5. **Privacy:** if the release changes what is stored or which permissions are requested, update `src/app/privacy/page.tsx` and its "Last updated" date.
6. **Media:** put any release video or poster in `public/`.
7. Run `pnpm lint` and `pnpm build` before deploying.

Deploy the site after the new extension version is live on the Chrome Web Store, so the changelog never describes something users cannot install yet.

## Contributing

Issues and pull requests are welcome in the main repo: [issues](https://github.com/Sid-1819/tab-wise/issues) and [contributing guide](https://github.com/Sid-1819/tab-wise/blob/main/CONTRIBUTING.md).
