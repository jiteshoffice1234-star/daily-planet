# Editorial workflow

DISCOVERED → RESEARCHING → VERIFICATION → DRAFT → EDITORIAL REVIEW → PUBLISHED

Plus: REJECTED, UPDATED, CORRECTION ISSUED, ARCHIVED, SCHEDULED.

- The queue lives in `data/pipeline.json`; drafts land as markdown in `drafts/`.
- A discovery never auto-publishes. Directory listings become stories only
  when an editor adds verified, original reporting around them.
- Every published article carries: headline, body, category, desk/author,
  original source links, publication timestamp, last-updated timestamp,
  images, related stories, verification status.
- Corrections are appended in place with a dated note, never silent.
- The historical database (`archives/`) is append-only: nothing is deleted
  when a tool disappears or an opportunity closes; records are marked.
