# Daily Planet News - architecture

## Stack
Static, dependency-free, build-step-free site on GitHub Pages: semantic HTML,
one stylesheet, one small vanilla JS module, JSON data files. This keeps the
site fast, auditable and cheap to run on free tiers.

```
/                     index, article, section, breaking, archive, search, about, 404
/data/*.json          live databases (tools, models, jobs, research, industry, ...)
/archives/YYYY-MM/    monthly append-only historical snapshots
/logs/                pipeline run logs (rotating, last 200)
/drafts/              editorial drafts, one markdown file per discovery
/scripts/*.mjs        discovery engine, digest, RSS generator
/.github/workflows/   discovery (2-hourly) + daily digest
```

## Data flow
Source → pipeline fetch (official APIs / public feeds / permitted public
pages) → dedupe by URL/name against existing DB → append with first_seen +
last_checked → editorial queue → human review → article JSON → site renders.

## Rendering
Every section page is `section.html?sec=<key>`; the JS loads the section's
JSON and renders cards/rows/charts client-side. Articles are
`article.html?slug=...`. No framework, no CDN dependency, system fonts.

## Jobs status logic
OPEN if last verified within 14 days and no deadline passed; CLOSING SOON
within 5 days of a deadline; UNVERIFIED if not verified in 14+ days;
EXPIRED when a deadline has passed or the source no longer lists it and that
is recorded; CLOSED only on recorded evidence. Expired and closed rows are
hidden by default and never shown as active.

## Security
No credentials in the repo, frontend, or data files. Pipelines use
unauthenticated public endpoints. Future authenticated integrations use
GitHub Actions secrets, and Pages receives only public website data.
