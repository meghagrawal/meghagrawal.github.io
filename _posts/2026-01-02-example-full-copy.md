---
title: "EXAMPLE: A Medium article copied here in full"
date: 2026-01-02
category: hands-on
tags: [sql, python]
# The original is on Medium, so point canonical there to avoid duplicate-content SEO issues:
canonical_url: https://medium.com/@YOUR-MEDIUM-ID/your-article-slug
also_on:
  - { name: Medium, url: "https://medium.com/@YOUR-MEDIUM-ID/your-article-slug" }
mermaid: true
---
Paste your article's Markdown here. Code blocks get syntax highlighting:

```sql
SELECT region, SUM(sell_in_qty) AS qty
FROM sales
GROUP BY region;
```

Diagrams render from text when `mermaid: true` is set:

```mermaid
flowchart LR
  A[Source files] --> B[Stage] --> C[Snowflake] --> D[Cortex agent]
```
