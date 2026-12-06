# CPForm by IRS

CPForm by IRS: open-source conversational form builder.

One question on the screen. A progress bar. A shareable link. A thank-you page you can rewrite. Every answer stored, summarized, and ready to export.

![Form list](docs/screenshots/home.png)

## Features

- **Builder.** Add, edit, reorder, and delete questions. Types: welcome statement, short text, long text, email, phone, number, date, multiple choice, checkboxes, dropdown, yes/no, rating (1–5), and opinion scale (0–10). Each question can be required and can carry a description.
- **One question at a time.** Smooth transitions, a progress bar, Enter to continue, and letter keys for choices (A/B/C, Y/N or S/N, 1–5, 0–9). Mobile-first and keyboard accessible.
- **Thank-you page.** Custom title, message, and an optional button with a link.
- **Logic.** If an answer equals a value, jump to another question or to the end. The server recomputes the path when the response is saved, so a crafted request cannot skip a required question.
- **Theme.** Accent, background, text, font, and an optional logo on each form.
- **Responses.** A table of submissions, per-question summaries, a single response view, and CSV export.
- **Webhook.** Optional URL that receives a JSON POST after a response is saved. A failed webhook does not lose the response.
- **Languages.** The respondent UI is in English, Spanish, or Portuguese. Question text stays as you wrote it.
- **Grok.** With an `XAI_API_KEY`, generate a draft from a prompt or summarize responses. Without the key, those controls stay hidden and everything else works.

![Builder](docs/screenshots/builder.png)

![Respondent](docs/screenshots/respondent-choice.png)

![Thank you](docs/screenshots/respondent-thanks.png)

![Responses](docs/screenshots/responses.png)

![Spanish, on a phone](docs/screenshots/respondent-es-mobile.png)

## Quick start

Requires Node.js 20.9 or newer.

```bash
git clone https://github.com/isanrase/cpform.git
cd cpform
npm install
npm run setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run setup` creates `.env` from `.env.example` when needed, applies the SQLite migrations, and loads two published demos:

- [Certification interest](http://localhost:3000/f/certification-interest) — English, with sample responses and a logic jump
- [Satisfacción del evento](http://localhost:3000/f/satisfaccion-del-evento) — Spanish respondent UI

Running setup again replaces those two demos. Forms you create with other links are left alone.

## Environment variables

Copy `.env.example` to `.env`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | SQLite file for local development. Default: `file:./dev.db` (resolved inside `prisma/`). |
| `CPFORM_ADMIN_PASSWORD` | no | When set, the editor, responses, and CSV export ask for this password. Public forms stay open. Leave empty for local use. |
| `XAI_API_KEY` | no | Enables Grok assist. The app is fully usable without it. |
| `XAI_MODEL` | no | Model id for the xAI API. Default: `grok-4.20`. |
| `XAI_BASE_URL` | no | Default: `https://api.x.ai/v1`. |

Never commit `.env` or a real API key.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app. |
| `npm run setup` | Migrate and seed the local database. |
| `npm test` | Unit tests for the flow, validation, CSV, and parsers. |
| `npm run lint` | ESLint. |
| `npm run typecheck` | Generate route types and run `tsc`. |
| `npm run build` | Production build. |

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/isanrase/cpform&env=DATABASE_URL,CPFORM_ADMIN_PASSWORD,XAI_API_KEY&envDescription=DATABASE_URL%20is%20required.%20The%20password%20and%20xAI%20key%20are%20optional.)

SQLite is the zero-config database for local development. Vercel’s serverless filesystem does not keep a SQLite file between requests, so a Vercel deploy of this repo is a good way to review the app, not a durable place to collect responses. For a persistent deployment, run CPForm on a Node host with a disk (the same `DATABASE_URL=file:./dev.db` setup) and set `CPFORM_ADMIN_PASSWORD` before the editor is reachable on the network.

Set the production build to `npm run build`. It generates the Prisma client and builds Next.js.

## Project layout

- `app/` — routes. Public forms live at `/f/[slug]`. The editor is `/forms/[id]`.
- `components/respondent/` — the one-question flow.
- `components/editor/` — the form studio.
- `lib/flow.ts`, `lib/validation.ts` — the path and the checks, shared by the browser and the server.
- `prisma/` — schema, migration, and demo seed.

## Roadmap

- Accounts and shared workspaces
- File uploads and partial saves
- More logic (contains, numeric comparisons) and webhook signing with retries
- A hosted database adapter so a Vercel deploy keeps responses
- Translations for the editor itself

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © Ismael Ramírez
