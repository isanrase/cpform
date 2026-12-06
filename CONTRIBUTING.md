# Contributing to CPForm

Thanks for helping improve CPForm by IRS, an open-source conversational form builder.

## Setup

```bash
npm install
npm run setup
npm run dev
```

Node.js 20.9 or newer. `npm run setup` creates `.env` if you do not have one, applies migrations, and loads the demo forms.

## Checks

Before a pull request:

```bash
npm run lint
npm run typecheck
npm test
```

GitHub Actions runs those three, plus `npm run build`, on every pull request.

Add or update a unit test when you change the flow, validation, CSV export, or the model-output parser. Those modules live in `lib/` and are covered from `tests/`.

## What to keep in mind

- The respondent flow and the stored responses are the core. A change that makes a question harder to answer, or a response easier to lose, needs a test.
- The server recomputes which questions were on the path. Do not trust a list of answers sent by the browser without `evaluatePath`.
- Question text is written by the form author. English, Spanish, and Portuguese strings in `lib/i18n.ts` are only for the respondent chrome (buttons, errors, hints).
- Do not commit `.env`, database files, or API keys. `.env.example` documents every variable.
- Create new forms as drafts. Do not delete a person’s responses as part of a refactor.

## Pull requests

Open the PR against `main`. Describe what changed and how you checked it. Screenshots help when the respondent flow or the editor layout moved.

## License

By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).
