# Cadence

A lightweight, local-first **workplace productivity and meeting-management tool** for people managers. Organize daily team standups, recurring 1:1 agendas, ongoing action-item follow-ups, personal work reminders, and upward 1:1 prep—all in a single zero-database browser application.

![Cadence — Daily Standup](docs/screenshots/daily-standup.png)

---

## Features

### Daily Standup
- **Title + Multi-Line Context**: Capture a concise topic title alongside an optional multi-line context area for talking points, ticket numbers, and links (`⌘+Enter` / `Ctrl+Enter` to submit from context).
- **Day-Targeted Scheduling**: Queue topics for **Today**, **Tomorrow**, or any specific future calendar date. Future items live in **Scheduled for Upcoming Standups** and automatically roll into **To Flag Today** on the scheduled morning; missed items carry forward automatically with a `Carried from …` badge.
- **Smart Shortened Hyperlinks**: URLs pasted into context or notes render as clickable inline link chips opening in a new tab—with smart shortening for Google Docs/Sheets/Slides/Drive, Zendesk, Jira, Buganizer, Linear, GitHub PRs/Issues, Slack threads, Markdown `[Label](url)` links, and long URLs (hover to inspect the full URL).
- **Live Call Workflow**: Tag items (`Flag`, `Blocker`, `Announcement`, `Question`), assign to a specific report or the whole team, pin urgent callouts, check items off live, copy a formatted Markdown brief (`Copy Brief`), archive raised items while rolling open items forward (`Wrap Up`), or **Promote (`↗`)** any topic straight into a 1:1 follow-up or Whole Team agenda item.

### 1:1 Agenda & Cadence
- **Prepopulated 1:1 Playbook**: Maintain standard check-ins (such as weekly KPI/SLA metrics), biweekly coaching themes (with a **This Week / Next Week** rotation preview), and upcoming trainings or team activities with target dates.
- **Whole Team vs. Specific Reports**: Toggle any item to apply to the **Whole Team** (auto-populating into every active direct report's 1:1 workspace) or target specific individuals.
- **Interactive Team Coverage Tracker**: Clickable per-report coverage chips (`2/4 covered`) let you see at a glance who you have already covered an upcoming training or standing check-in with.

### Per-Report 1:1 Workspaces & Gemini Summary Importer
- **Dedicated 1:1 Workspace per Direct Report**: Manage your team roster in the sidebar with weekly/biweekly cadences and open follow-up badges. Each report's workspace surfaces **Follow-ups from Prior Weeks** at the top, auto-assembles **This Week's 1:1 Agenda**, and preserves a chronological **Past 1:1 Notes & Gemini Archive**.
- **Export 1:1 Doc (with Past Check-ins)**: Preview and export any direct report's (or upward Manager/Skip-Level) 1:1 doc—including current agenda items, open/completed follow-ups, past check-ins, and optional raw Gemini notes—by copying formatted rich text straight into Google Docs, downloading `.md` or `.doc` (Word/Google Docs), or printing / saving as PDF.
- **Smart Gemini Summary Importer (`G`)**: Paste Google Meet *"Notes by Gemini"* or bulleted *"Suggested next steps"*—the client-side parser extracts action items, strips timestamps, detects meeting dates and due hints, infers ownership (`Me` / `Report` / `Shared`), and lets you review/edit before saving to the report's carry-over queue and archive.
- **Follow-ups Radar**: Cross-team bird's-eye view of every open prior-week commitment, filterable by **Prior Weeks**, **My Commitments**, **Waiting on Report**, **Priority**, **Completed**, or person.

### Personal Reminders
- **Non-Cadence Work Queue**: Track ad-hoc approvals, docs, reviews, and manager tasks not tied to daily standups or 1:1s.
- **Flexible Organization**: Optional deadlines (`No Date`, `Today`, `Next Wk`, or custom date), priority levels (`High`, `Normal`, `Low`), categories (`General`, `Admin / Ops`, `People / HR`, `Project`, `Review / Prep`), inline notes, Markdown export (`Copy Open List`), and automatic overdue/due-today sorting.

### Manager & Skip-Level (Upward 1:1s)
- **Dedicated Upward Prep**: Track topics for both your own **Manager 1:1** and **Skip-Level** meetings with your director, with customizable names and cadences.
- **Upward Topic Categories**: Classify items as `Decision / Ask`, `Blocker / Escalation`, `Team Win / Update`, `Strategy / Alignment`, `Career / Feedback`, or `Discussion`, swap topics between Manager 1:1 and Skip-Level in one click (`⇄`), export a full 1:1 doc including past check-ins, and log discussed topics to history.

### Reliability, Themes & Zero-Database Persistence
- **Local-First Storage & Auto-Sync**: Saves immediately to browser `localStorage`, supports one-click **Local JSON File Auto-Sync** via the browser File System Access API (ideal for saving into a Google Drive or iCloud folder), plus portable JSON backup/restore.
- **Multi-Step Undo (`⌘Z` / `Ctrl+Z`)**: Instant undo for mass and destructive actions (`Wrap Up`, `Log Discussed`, `Clear Completed`, workspace resets, and item deletes) via an inline toast **Undo** button, a persistent sidebar undo button, and keyboard shortcut.
- **Pinned-Tab Friendly**: Uses live browser timestamps on submit, automatically refreshes dates/headers/scheduled items across midnight or wake-from-sleep while preserving unsaved input drafts, and includes a high-contrast custom favicon for pinned browser tabs.
- **Light, Dark & System Modes**: Warm paper Light Mode and warm obsidian Dark Mode with instant toggle and zero flash on reload.

---

## Screenshots

### 1:1 Agenda & Cadence (Whole-Team Coverage)
![Cadence — 1:1 Agenda & Cadence](docs/screenshots/cadence-agenda.png)

### Direct Report 1:1 Workspace
![Cadence — Direct Report 1:1 Workspace](docs/screenshots/direct-report-1on1.png)

### Smart Gemini 1:1 Summary Importer
![Cadence — Import Gemini 1:1 Summary](docs/screenshots/gemini-importer.png)

### Manager & Skip-Level (Dark Mode)
![Cadence — Manager & Skip-Level in Dark Mode](docs/screenshots/manager-skip-dark.png)

### Personal Reminders (Dark Mode)
![Cadence — Personal Reminders in Dark Mode](docs/screenshots/personal-reminders-dark.png)

---

## Running Locally

Cadence requires **no build step, no Node/npm install, and no database**.

### Option 1: Local Server (Recommended — enables Local JSON File Auto-Sync)
```bash
git clone git@github.com:James-wiz/CadenceApp.git
cd CadenceApp/
bash start.sh &
```
Opens [http://localhost:8765](http://localhost:8765) in your browser and automatically pulls the latest updates from GitHub (`main`) before starting when your working tree is clean. If Cadence is already running on port `8765`, `start.sh` still pulls updates and opens the existing session without error.
- Restart server: `bash start.sh --restart`
- Skip auto-update: `bash start.sh --no-update`
- Custom port: `bash start.sh 8766`

### Option 2: Direct File Open
Double-click `index.html` to open directly in any browser (`localStorage` persistence and JSON Export/Import work out of the box).

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `1` | Daily Standup |
| `2` | 1:1 Agenda & Cadence |
| `3` | Follow-ups Radar |
| `4` | Personal Reminders |
| `5` | Manager & Skip-Level |
| `G` | Open Import Gemini 1:1 Notes modal |
| `[` | Collapse / expand left sidebar |
| `⌘+Enter` / `Ctrl+Enter` | Submit standup topic from Context field |
| `⌘Z` / `Ctrl+Z` | Undo last mass or destructive action |
| `Esc` | Close active modal |

---

## Tech Stack
- Pure **HTML5**, **Vanilla CSS** (custom design tokens for Light & Dark themes), and **Vanilla JavaScript**
- Zero runtime dependencies, zero build tooling, works offline or hosted on any static host
