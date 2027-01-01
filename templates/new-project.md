---
# Save as _projects/short-name.md   (becomes /projects/short-name/)
title: Coin Valuation Pipeline
summary: Comparable-sales pipeline with an LLM explanation layer.
stack: [Python, DuckDB, LLM]
status: in-progress     # in-progress | done
repo: https://github.com/YOUR-USERNAME/repo-name
order: 1                # lower number = shown first
mermaid: true
---
## Problem
One or two sentences on what this solves.

## Architecture
```mermaid
flowchart LR
  A[Sales data API] --> B[Ingest: Python] --> C[(DuckDB)] --> D[Valuation model] --> E[LLM explanation]
```

## Design decisions
- **Why X over Y:** ...

## Sample output
| coin | grade | est. value |
|---|---|---|
| ... | ... | ... |

## What I'd do next
- ...
