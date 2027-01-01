# Automation - sources, access policy, failure handling

## Source registry

| Source | What it feeds | Access method | Policy notes |
|---|---|---|---|
| There's An AI For That (primary) | tools | public `/new/` listing page, read as a normal visitor; `/api/` paths never touched (robots.txt Disallow) | descriptions quoted verbatim, attributed; source's claims labelled as claims. If a bot challenge blocks the read, the run logs it and waits - no bypass, ever. No official public API exists today; if one is offered, the reader switches to it. |
| Hugging Face | models | official public API, no key | recent model activity |
| arXiv | research | official Atom API | cs.AI/cs.CL/cs.LG latest submissions |
| Remotive | jobs | official public API | attribution retained on every row |
| RemoteOK | jobs | official public feed | attribution retained |
| GitHub Search API | automation / MCP repos | public, unauthenticated, rate-limited | 1 call per run |
| OpenAI / Anthropic / Google DeepMind / Hugging Face blogs | industry | official RSS | classified official-announcement (company claims about itself) |
| TechCrunch / Ars Technica | industry | public RSS | classified press-report; headlines and links only |

## Failure handling
Every source runs in its own try/catch with a timeout. A failure never
corrupts the database: the run log in `logs/` records the error, the DB keeps
its previous state, and the next cycle retries automatically. Consecutive
failures for one source are visible in the run history. Blocked reads are
recorded as exactly that: blocked.

## Rate limits
One fetch per source per cycle; 2-hour cadence; GitHub search limited to one
query per run. Well inside every provider's published limits.

## What is NOT automated
Internships and courses have no permitted free public API we could verify, so
they are editorial databases updated by review, each entry carrying its
original source URL. Nothing is scraped where terms forbid it.

## Scheduler facts

The production scheduler is GitHub Actions cron, running in UTC ("17 */2 * * *" for
discovery; "30 1 * * *" for the daily digest, which lands 07:00 IST). Runs take a
concurrency lock so two runs cannot overlap. A run that finds nothing new makes no
commit (NO_CHANGE) and says so in its log. Every run writes an honest report to
`logs/` with start time, per-source outcome, and duration; `scripts/source-health.mjs`
folds the newest results into the public source registry (`data/sources.json`).
Code changes go through a branch and pull request; routine data refreshes update
the data store directly.
