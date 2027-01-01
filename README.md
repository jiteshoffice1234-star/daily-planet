# DAILY PLANET NEWS

An independent, open-built digital news publication focused on the artificial
intelligence industry: models, tools, jobs, internships, courses, business
opportunities, automation and industry coverage. Published to GitHub Pages
from this repository.

**Live site:** https://jiteshoffice1234-star.github.io/daily-planet/
**Status:** Launch build. Editorial direction is still being set; stories
marked *Sample* are layout placeholders, not reporting.

## What runs automatically

| Pipeline | Cadence | Sources (official/public only) | Output |
|---|---|---|---|
| Discovery engine | every 2 hours | There's An AI For That (public listing pages, primary), Hugging Face models API, arXiv Atom API, Remotive + RemoteOK public job feeds, GitHub Search API, official company blogs + tech press RSS | `data/*.json`, run logs in `logs/`, drafts in `drafts/` |
| Daily digest | daily 07:00 IST | the same database | `drafts/daily-digest-*.md`, monthly snapshots in `archives/` |

Nothing a pipeline discovers is published automatically. Every discovery
enters the editorial queue (`data/pipeline.json`) as `DISCOVERED` and moves
through DISCOVERED → RESEARCHING → VERIFICATION → DRAFT → EDITORIAL REVIEW →
PUBLISHED by human decision. See `docs/`.

## Editorial rules

- Original reporting and analysis; sources attributed on every borrowed fact.
- Never invent features, release dates, announcements, quotes or numbers.
- Respect robots.txt, terms of service and access restrictions of every
  source; official APIs and public feeds preferred; blocked reads are
  recorded honestly and never bypassed.
- Third-party sources are sources of information, never the identity of
  Daily Planet.
- Historical records are never deleted; closed opportunities and vanished
  tools are marked, not erased.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Secrets

None are stored in this repository, and none belong here. The pipeline uses
only public, unauthenticated endpoints. Any future API key lives in GitHub
Actions secrets, never in code, frontend or data files.
