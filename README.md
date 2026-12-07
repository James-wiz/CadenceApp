# Cadence — Daily Standup & 1:1 Manager Workbench

A local-first, zero-database web platform built with pure HTML, CSS, and Vanilla JavaScript.

## What It Does

1. **Daily Standup Scratchpad**: Quickly capture blockers, announcements, questions, and flags for today's standup—or schedule topics for a specific future standup day. Pin urgent items, check them off live, wrap up & archive raised items while rolling open items forward, copy a Markdown brief, or promote any standup item directly into a 1:1 follow-up or team agenda item.
2. **1:1 Agenda & Cadence (Weekly / Biweekly / Upcoming Activities)**: Prepopulate standard check-ins (like weekly KPI metrics), biweekly coaching themes (with this-week / next-week rotation preview), and upcoming trainings or team activities. Toggle whether any item applies to the **Whole Team** or **Specific Reports**, and track completion across every direct report with one-click coverage chips.
3. **Per-Individual Report 1:1 Workspaces & Gemini Summary Importer**: Each direct report has a dedicated 1:1 workspace that surfaces carried-over action items from prior weeks, auto-assembles this week's applicable agenda items, and archives past 1:1s. Paste Google Meet **“Notes by Gemini”** or **“Suggested next steps”** to automatically parse individual follow-ups, infer owners (`Me` / `Report` / `Shared`) and due hints, review/edit, and track them across subsequent weeks.
4. **Personal Reminders**: Track ad-hoc work tasks, approvals, and prep items not tied to daily standup or 1:1 cadences, with optional due dates, priorities, categories, and inline notes.
5. **Manager & Skip-Level**: Log topics, decisions needed, escalations, team wins, and strategic questions for your own 1:1s with your manager and skip-levels with your director, complete with custom names/cadences, one-click audience switching, agenda copy, and discussed history.
6. **Light & Dark Mode + No Traditional Database**: Supports Light, Dark, and System themes, auto-saves in `localStorage`, supports one-click **Local JSON File Auto-Sync** via the File System Access API (e.g., save into a Google Drive folder), plus instant JSON export/import backups.

## Running Locally

### Option 1: Local Server (Recommended — enables Local JSON File Auto-Sync)
```bash
cd /Users/jameslopes/projects/cadence
./start.sh
```
Then open [http://localhost:8765](http://localhost:8765).

### Option 2: Direct File Open
Double-click `index.html` to open directly in any browser (uses `localStorage` + JSON Export/Import).

## Keyboard Shortcuts
- `1` — Daily Standup
- `2` — 1:1 Agenda & Cadence
- `3` — Follow-ups Radar
- `4` — Personal Reminders
- `5` — Manager & Skip-Level
- `G` — Open Import Gemini 1:1 Notes modal
- `⌘Z` / `Ctrl+Z` — Undo mass or destructive actions (Wrap Up, Log Discussed, Clear Completed, deletes)
- `Esc` — Close modal
