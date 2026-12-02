# HireATech — Backend

Express 5 + PostgreSQL backend for the HireATech college prototype.

## Documentation

All project documentation is grouped in [`context/`](./context/):

| File | Purpose |
|---|---|
| [`context/README.md`](./context/README.md) | setup, scripts, structure, decisions |
| [`context/HANDOFF.md`](./context/HANDOFF.md) | full project journal, decisions, tests, current state |
| [`context/API.md`](./context/API.md) | endpoint contract |

Additional database docs:

- [`context/ERD.md`](./context/ERD.md) — ER diagram
- [`context/DBMS_NOTES.md`](./context/DBMS_NOTES.md) — viva / DBMS notes

## Quick start

```bash
npm install
cp .env.example .env      # set DB_PASSWORD + the four EMAILJS_* values
npm run db:setup
npm run dev
npm run test:api
```

Registration now sends a 6-digit verification code through **EmailJS**; the
EmailJS account must allow server-side API access. The same mechanism powers
forgot/reset password, with uniform responses so neither endpoint can be used
to discover which addresses are registered. See
[`context/README.md`](./context/README.md#emailjs-setup-registration-codes) for
the full setup and the list of features that are intentionally left for later.

Scope: [`HireATech_College_Project_Scope.md`](./HireATech_College_Project_Scope.md)
