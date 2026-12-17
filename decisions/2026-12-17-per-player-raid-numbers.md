---
title: Per-player numbers in raid reports
status: decided
date: 2026-12-17
decided_by: officers
source: this pull request
supersedes:
affects: [publishing.md, AGENTS.md]
---

## Question

May a raid report made for the guild show numbers per player, or only for the
group?

## Decision

- A raid report page made from a public Warcraft Logs report may show facts
  per player, by character name: consumables, deaths, casts, damage, healing,
  parses.
- It shows them as the log has them. We add no grades, scores or rankings of
  our own.
- The written report in `raids/` stays a group-level summary and links to the
  page.

## Why

Proposed by Brightmir on 17 Dec 2026. Our raid logs on Warcraft Logs are
public, so every number such a page shows can already be looked up there by
anyone. One page per raid night saves raiders and class leads the clicking,
and it gives the log reviews from `2026-11-08-class-leads-and-logs.md`
something to read.

## What changes

`publishing.md` allows per-player facts from public logs and rules out our own
grades. The raid report recipe in `AGENTS.md` says the written report stays at
group level and where the per-player numbers go.
