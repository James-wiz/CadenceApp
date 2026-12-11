(function () {
  window.Cadence = window.Cadence || {};

  const ICONS = {
    check: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
    arrowUpRight: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    flag: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`,
    spark: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>`,
    copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    plus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    chevron: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    note: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    users: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    calendar: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    swap: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
    fileText: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
    download: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    printer: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`
  };

  const STANDUP_TAGS = {
    flag: { label: 'Flag', cls: 'tag' },
    blocker: { label: 'Blocker', cls: 'tag tag-danger' },
    announcement: { label: 'Announcement', cls: 'tag tag-primary' },
    question: { label: 'Question', cls: 'tag tag-amber' }
  };

  const CATEGORY_META = {
    metrics: { label: 'Metrics', cls: 'tag tag-slate' },
    training: { label: 'Training', cls: 'tag tag-amber' },
    activity: { label: 'Activity', cls: 'tag tag-amber' },
    checkin: { label: 'Check-in', cls: 'tag' },
    goal: { label: 'Growth / Goal', cls: 'tag tag-primary' }
  };

  const REMINDER_CATEGORIES = {
    general: { label: 'General', cls: 'tag' },
    admin: { label: 'Admin / Ops', cls: 'tag tag-slate' },
    people: { label: 'People / HR', cls: 'tag tag-primary' },
    project: { label: 'Project', cls: 'tag tag-amber' },
    review: { label: 'Review / Prep', cls: 'tag tag-outline' }
  };

  const UPWARD_CATEGORIES = {
    decision: { label: 'Decision / Ask', cls: 'tag tag-amber' },
    blocker: { label: 'Blocker / Escalation', cls: 'tag tag-danger' },
    win: { label: 'Team Win / Update', cls: 'tag tag-primary' },
    strategy: { label: 'Strategy / Alignment', cls: 'tag tag-slate' },
    career: { label: 'Career / Feedback', cls: 'tag tag-primary' },
    discussion: { label: 'Discussion', cls: 'tag' }
  };

  function avatarHtml(report, sizeClass) {
    const Utils = window.Cadence.Utils;
    const toneIdx = Math.abs(Number(report.colorIndex) || 0) % Utils.AVATAR_PALETTES.length;
    return `<span class="avatar ${sizeClass || 'avatar-sm'} avatar-tone-${toneIdx}">${Utils.escapeHtml(
      Utils.initials(report.name)
    )}</span>`;
  }

  function renderDemoBanner(state) {
    if (!state.isDemo) return '';
    return `
      <div class="demo-banner" role="region" aria-label="Sample workspace notice">
        <div>
          <strong>Sample Workspace</strong> — Explore standup flags, whole-team 1:1 check-ins, and Gemini follow-ups. Clear demo data whenever you’re ready for your real team.
        </div>
        <div class="demo-banner-actions">
          <button type="button" class="btn btn-xs btn-secondary" data-action="start-fresh-keep-templates">Start Fresh (Keep Templates)</button>
          <button type="button" class="btn btn-xs btn-ghost" data-action="dismiss-demo-banner">Keep Editing</button>
        </div>
      </div>
    `;
  }

  function renderSidebar(state, ui) {
    const Utils = window.Cadence.Utils;
    const wk = Utils.getISOWeekInfo(new Date());
    const monthYear = new Date().toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    const weekLabelEl = document.getElementById('sidebar-week-label');
    if (weekLabelEl) {
      weekLabelEl.textContent = `Week ${wk.week} · ${monthYear}`;
    }

    const todayISO = Utils.toISODate(new Date());
    const activeReportIds = new Set(state.reports.filter((r) => !r.archived).map((r) => r.id));
    const openStandupToday = state.standup.items.filter(
      (i) => !i.done && (!i.targetDate || i.targetDate <= todayISO)
    ).length;
    const upcomingStandupCount = state.standup.items.filter(
      (i) => !i.done && i.targetDate && i.targetDate > todayISO
    ).length;
    const activeCadence = state.cadenceItems.filter((i) => i.active && !i.archived).length;
    const openFollowUps = state.followUps.filter((f) => !f.done && activeReportIds.has(f.reportId)).length;
    const priorWeekFollowUps = state.followUps.filter(
      (f) => !f.done && activeReportIds.has(f.reportId) && Utils.isFromPriorWeek(f.originDate)
    ).length;
    const remindersList = Array.isArray(state.reminders) ? state.reminders : [];
    const openReminders = remindersList.filter((r) => !r.done).length;
    const urgentReminders = remindersList.filter(
      (r) => !r.done && r.dueDate && r.dueDate <= todayISO
    ).length;
    const upwardItems = state.upward && Array.isArray(state.upward.items) ? state.upward.items : [];
    const openUpward = upwardItems.filter((i) => !i.done).length;
    const priorityUpward = upwardItems.filter((i) => !i.done && i.priority).length;

    updateBadge('badge-standup', openStandupToday, false);
    const standupBadgeEl = document.getElementById('badge-standup');
    if (standupBadgeEl) {
      standupBadgeEl.title =
        upcomingStandupCount > 0
          ? `${openStandupToday} for today · ${upcomingStandupCount} scheduled upcoming`
          : `${openStandupToday} for today`;
    }
    updateBadge('badge-cadence', activeCadence, false);
    updateBadge('badge-followups', openFollowUps, priorWeekFollowUps > 0);
    updateBadge('badge-reminders', openReminders, urgentReminders > 0);
    updateBadge('badge-upward', openUpward, priorityUpward > 0);

    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', ui.view === btn.dataset.view);
    });

    const reportsList = document.getElementById('sidebar-reports-list');
    if (reportsList) {
      const activeReports = state.reports.filter((r) => !r.archived);
      if (activeReports.length === 0) {
        reportsList.innerHTML = `<div class="reports-empty-hint" style="padding: 8px 10px; font-size: 12.5px; color: var(--ink-muted);">No direct reports yet. Click + to add your team.</div>`;
      } else {
        reportsList.innerHTML = activeReports
          .map((report) => {
            const openCount = state.followUps.filter((f) => f.reportId === report.id && !f.done).length;
            const hasCarryOver = state.followUps.some(
              (f) => f.reportId === report.id && !f.done && Utils.isFromPriorWeek(f.originDate)
            );
            const isActive = ui.view === 'report' && ui.reportId === report.id;
            const cadenceShort = report.cadence === 'biweekly' ? 'Biweekly' : 'Weekly';
            const dayShort = report.meetingDay ? ` · ${report.meetingDay.slice(0, 3)}` : '';
            const tooltip = `${report.name} · ${cadenceShort}${dayShort}${openCount > 0 ? ` (${openCount} open)` : ''}`;
            return `
              <button type="button" class="nav-item report-nav-item ${isActive ? 'is-active' : ''}" data-action="open-report" data-report-id="${Utils.escapeHtml(report.id)}" title="${Utils.escapeHtml(tooltip)}">
                <span class="nav-item-left">
                  ${avatarHtml(report, 'avatar-sm')}
                  <span class="report-nav-meta">
                    <span class="report-nav-name">${Utils.escapeHtml(report.name)}</span>
                    <span class="report-nav-cadence">${cadenceShort}${Utils.escapeHtml(dayShort)}</span>
                  </span>
                </span>
                ${
                  openCount > 0
                    ? `<span class="nav-badge ${hasCarryOver ? 'is-alert' : ''}" title="${openCount} open follow-up${openCount > 1 ? 's' : ''}">${openCount}</span>`
                    : ''
                }
              </button>
            `;
          })
          .join('');
      }
    }

    renderSyncFooter();
  }

  function updateBadge(id, count, isAlert) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(count);
    el.classList.toggle('is-zero', count === 0);
    el.classList.toggle('is-alert', Boolean(isAlert && count > 0));
  }

  function renderSyncFooter() {
    const status = window.Cadence.Storage.getSyncStatus();
    const dot = document.getElementById('sync-dot');
    const title = document.getElementById('sync-status-title');
    const sub = document.getElementById('sync-status-sub');
    const btn = document.getElementById('open-sync-btn');
    if (dot) {
      dot.className = 'sync-dot' + (status.mode === 'file' ? ' is-file' : status.mode === 'warn' ? ' is-warn' : '');
    }
    if (title) title.textContent = status.title;
    if (sub) sub.textContent = status.sub;
    if (btn) btn.title = `${status.title} — ${status.sub}`;
  }

  // =========================================================================
  // VIEW 1: DAILY STANDUP
  // =========================================================================

  function renderStandupView(state, ui) {
    const Utils = window.Cadence.Utils;
    const today = new Date();
    const todayISO = Utils.toISODate(today);
    const tomorrowISO = Utils.toISODate(Utils.addDays(today, 1));
    const wk = Utils.getISOWeekInfo(today);
    const activeReports = state.reports.filter((r) => !r.archived);
    const reportsById = new Map(state.reports.map((r) => [r.id, r]));

    const todayOpenItems = state.standup.items
      .filter((i) => !i.done && (!i.targetDate || i.targetDate <= todayISO))
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        const aOverdue = a.targetDate && a.targetDate < todayISO ? 1 : 0;
        const bOverdue = b.targetDate && b.targetDate < todayISO ? 1 : 0;
        if (aOverdue !== bOverdue) return bOverdue - aOverdue;
        return (a.targetDate || todayISO).localeCompare(b.targetDate || todayISO);
      });

    const upcomingItems = state.standup.items
      .filter((i) => !i.done && i.targetDate && i.targetDate > todayISO)
      .sort((a, b) => {
        const cmp = (a.targetDate || '').localeCompare(b.targetDate || '');
        if (cmp !== 0) return cmp;
        return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      });

    const doneItems = state.standup.items.filter((i) => i.done);

    const selectedTag = ui.standupDraftTag || 'flag';
    const selectedReport = ui.standupDraftReport || '';
    const selectedDate = ui.standupDraftDate || todayISO;
    const isTodaySelected = selectedDate === todayISO;
    const isTomorrowSelected = selectedDate === tomorrowISO;
    const isCustomDateSelected = !isTodaySelected && !isTomorrowSelected;

    const submitLabel = isTodaySelected
      ? 'Add Flag'
      : isTomorrowSelected
      ? 'Schedule · Tomorrow'
      : `Schedule · ${Utils.formatDayShort(selectedDate)}`;
    const composerPlaceholder = isTodaySelected
      ? 'Topic title for today’s standup…'
      : `Topic title for ${Utils.formatStandupDayLabel(selectedDate, todayISO)}’s standup…`;

    const tagButtonsHtml = Object.entries(STANDUP_TAGS)
      .map(
        ([key, meta]) => `
        <button type="button" class="pill-select tone-${key} ${selectedTag === key ? 'is-selected' : ''}" data-action="select-standup-tag" data-tag="${key}">
          ${meta.label}
        </button>`
      )
      .join('');

    const reportOptionsHtml = [
      `<option value="">Whole Team</option>`,
      ...activeReports.map(
        (r) =>
          `<option value="${Utils.escapeHtml(r.id)}" ${selectedReport === r.id ? 'selected' : ''}>${Utils.escapeHtml(
            r.name
          )}</option>`
      )
    ].join('');

    const renderRow = (item, isUpcoming) => {
      const tagMeta = STANDUP_TAGS[item.tag] || STANDUP_TAGS.flag;
      const person = item.reportId ? reportsById.get(item.reportId) : null;
      const isEditing = ui.editingStandupId === item.id;
      const isCarried = !item.done && item.targetDate && item.targetDate < todayISO;
      const wasScheduledForToday =
        !item.done &&
        item.targetDate === todayISO &&
        item.createdAt &&
        Utils.toISODate(item.createdAt) < todayISO;

      let dateBadgeHtml = '';
      if (isUpcoming && item.targetDate) {
        dateBadgeHtml = `<span class="tag tag-slate tag-mono">${ICONS.calendar}<span>${Utils.escapeHtml(
          Utils.formatStandupDayLabel(item.targetDate, todayISO)
        )}</span></span>`;
      } else if (isCarried) {
        dateBadgeHtml = `<span class="tag tag-amber tag-mono">${ICONS.calendar}<span>${Utils.escapeHtml(
          Utils.formatStandupDayLabel(item.targetDate, todayISO)
        )}</span></span>`;
      } else if (wasScheduledForToday) {
        dateBadgeHtml = `<span class="tag tag-primary tag-mono">${ICONS.calendar}<span>Scheduled today</span></span>`;
      } else if (item.done && item.targetDate && item.targetDate !== todayISO) {
        dateBadgeHtml = `<span class="tag tag-mono">${ICONS.calendar}<span>${Utils.escapeHtml(
          Utils.formatDayShort(item.targetDate)
        )}</span></span>`;
      }

      return `
        <div class="list-row ${item.done ? 'is-done' : ''}" data-standup-id="${Utils.escapeHtml(item.id)}">
          <button type="button" class="check-toggle ${item.done ? 'is-checked' : ''}" data-action="toggle-standup-item" data-id="${Utils.escapeHtml(item.id)}" aria-label="${item.done ? 'Mark as unraised' : 'Mark as raised'}">
            ${ICONS.check}
          </button>
          <div class="row-body">
            ${
              isEditing
                ? `<form data-form="edit-standup-inline" data-id="${Utils.escapeHtml(item.id)}" class="stack-sm">
                    <input type="text" class="input" name="text" value="${Utils.escapeHtml(item.text)}" required placeholder="Topic title…" style="padding:6px 9px; font-size:13.5px;" autofocus />
                    <textarea class="textarea" name="context" rows="3" placeholder="Optional context, talking points, ticket numbers, or links…" style="min-height:68px; padding:7px 9px; font-size:13px;">${Utils.escapeHtml(
                      item.context || ''
                    )}</textarea>
                    <div class="row-gap-sm">
                      <input type="date" class="input inline-date-input" name="targetDate" value="${Utils.escapeHtml(item.targetDate || todayISO)}" aria-label="Standup date" />
                      <button type="submit" class="btn btn-xs btn-primary">Save</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-standup">Cancel</button>
                    </div>
                  </form>`
                : `<div class="row-title-line">
                    <span class="row-title">${Utils.escapeHtml(item.text)}</span>
                  </div>
                  ${item.context ? `<p class="row-context">${Utils.linkifyText(item.context)}</p>` : ''}`
            }
            <div class="row-meta">
              ${dateBadgeHtml}
              <span class="${tagMeta.cls}">${tagMeta.label}</span>
              ${
                person
                  ? `<button type="button" class="tag tag-outline" style="cursor:pointer;" data-action="open-report" data-report-id="${Utils.escapeHtml(person.id)}">${Utils.escapeHtml(person.name)}</button>`
                  : `<span class="tag tag-outline">Whole Team</span>`
              }
              ${item.pinned && !item.done ? `<span class="tag tag-amber">Pinned</span>` : ''}
            </div>
          </div>
          <div class="row-actions">
            ${
              isUpcoming
                ? `<button type="button" class="btn btn-xs btn-secondary" data-action="move-standup-today" data-id="${Utils.escapeHtml(item.id)}" title="Bring up on today’s standup">Today</button>`
                : ''
            }
            ${
              !item.done
                ? `<button type="button" class="icon-btn ${item.pinned ? 'is-active' : ''}" data-action="pin-standup-item" data-id="${Utils.escapeHtml(item.id)}" title="${item.pinned ? 'Unpin' : 'Pin to top'}">${ICONS.pin}</button>`
                : ''
            }
            <button type="button" class="icon-btn" data-action="promote-standup-item" data-id="${Utils.escapeHtml(item.id)}" title="Promote to 1:1 follow-up or team agenda">${ICONS.arrowUpRight}</button>
            <button type="button" class="icon-btn" data-action="edit-standup-item" data-id="${Utils.escapeHtml(item.id)}" title="Edit text or date">${ICONS.edit}</button>
            <button type="button" class="icon-btn is-danger" data-action="delete-standup-item" data-id="${Utils.escapeHtml(item.id)}" title="Delete">${ICONS.trash}</button>
          </div>
        </div>
      `;
    };

    const historyHtml =
      state.standup.history.length > 0
        ? `
          <section class="section-block">
            <div class="section-header">
              <div class="section-title-group">
                <h2 class="section-title">Recent Standup History</h2>
                <span class="section-count">${state.standup.history.length}</span>
              </div>
              <button type="button" class="btn btn-xs btn-ghost" data-action="toggle-standup-history">
                ${ui.showStandupHistory ? 'Hide History' : 'Show History'}
              </button>
            </div>
            ${
              ui.showStandupHistory
                ? `<div class="archive-list">
                    ${state.standup.history
                      .slice(0, 10)
                      .map(
                        (entry) => `
                        <div class="archive-card">
                          <div style="padding: 12px 16px;">
                            <div class="row-gap-sm" style="justify-content:space-between;">
                              <strong style="font-size:13.5px;">${Utils.escapeHtml(Utils.formatFullDate(entry.date))}</strong>
                              <span class="tag tag-mono">${entry.items.length} raised</span>
                            </div>
                            <ul class="archive-mini-list">
                              ${entry.items
                                .map(
                                  (it) =>
                                    `<li><strong>[${Utils.escapeHtml((STANDUP_TAGS[it.tag] || STANDUP_TAGS.flag).label)}]</strong> ${Utils.escapeHtml(
                                      it.text
                                    )} <span class="muted">— ${Utils.escapeHtml(it.reportName || 'Whole Team')}</span>${
                                      it.context
                                        ? `<div class="muted" style="font-size:12px; margin-top:2px; white-space:pre-wrap;">${Utils.linkifyText(
                                            it.context
                                          )}</div>`
                                        : ''
                                    }</li>`
                                )
                                .join('')}
                            </ul>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </section>
        `
        : '';

    return `
      ${renderDemoBanner(state)}
      <header class="page-header">
        <div>
          <div class="page-eyebrow">${Utils.escapeHtml(Utils.formatFullDate(today))} · W${wk.week}</div>
          <h1 class="page-title">Daily Standup</h1>
          <p class="page-subtitle">Jot down blockers, announcements, and key callouts for today’s call—or schedule topics for a specific future standup day.</p>
        </div>
        <div class="page-actions">
          <button id="standup-copy-btn" type="button" class="btn btn-secondary" data-action="copy-standup-brief">
            ${ICONS.copy}
            <span>Copy Brief</span>
          </button>
          <button id="standup-wrap-btn" type="button" class="btn btn-primary" data-action="wrap-standup" ${doneItems.length === 0 ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            <span>Wrap Up (${doneItems.length})</span>
          </button>
        </div>
      </header>

      <form id="standup-composer-form" class="composer-card" data-form="add-standup" data-rendered-date="${todayISO}">
        <div class="composer-input-row">
          <input id="standup-quick-input" type="text" name="text" class="composer-input" placeholder="${Utils.escapeHtml(composerPlaceholder)}" autocomplete="off" />
          <button id="standup-add-btn" type="submit" class="btn btn-primary btn-sm">${Utils.escapeHtml(submitLabel)}</button>
        </div>
        <textarea id="standup-context-input" name="context" class="composer-context-input" rows="2" placeholder="Optional context, talking points, ticket numbers, or links… (⌘+Enter to add)"></textarea>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Item type">
            ${tagButtonsHtml}
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Target standup day">
              <button type="button" class="date-preset-btn ${isTodaySelected ? 'is-active' : ''}" data-action="select-standup-date" data-preset="today">Today</button>
              <button type="button" class="date-preset-btn ${isTomorrowSelected ? 'is-active' : ''}" data-action="select-standup-date" data-preset="tomorrow">Tomorrow</button>
              <input id="standup-date-input" type="date" name="targetDate" class="compact-date-input ${isCustomDateSelected ? 'is-custom' : ''}" value="${Utils.escapeHtml(selectedDate)}" data-action="change-standup-date" aria-label="Pick a specific standup day" title="Pick any specific standup day" />
            </div>
            <label for="standup-report-select" class="sr-only">Relates to</label>
            <select id="standup-report-select" name="reportId" class="compact-select" data-action="change-standup-report">
              ${reportOptionsHtml}
            </select>
          </div>
        </div>
      </form>

      <section class="section-block">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">To Flag Today</h2>
            <span class="section-count">${todayOpenItems.length}</span>
          </div>
          ${
            todayOpenItems.length > 0
              ? `<span class="muted" style="font-size:12px;">Click ${ICONS.arrowUpRight} on any item to promote it to a 1:1 follow-up</span>`
              : ''
          }
        </div>
        ${
          todayOpenItems.length > 0
            ? `<div class="item-list">${todayOpenItems.map((it) => renderRow(it, false)).join('')}</div>`
            : `<div class="empty-state">
                <h3>Today’s standup queue is clear</h3>
                <p>Jot down something for today or pick a future date above to queue a topic for a specific day’s call.</p>
              </div>`
        }
      </section>

      ${
        upcomingItems.length > 0
          ? `<section class="section-block">
              <div class="section-header">
                <div class="section-title-group">
                  <h2 class="section-title">Scheduled for Upcoming Standups</h2>
                  <span class="section-count">${upcomingItems.length}</span>
                </div>
                <span class="muted" style="font-size:12px;">Automatically moves into Today on the scheduled morning</span>
              </div>
              <div class="item-list">${upcomingItems.map((it) => renderRow(it, true)).join('')}</div>
            </section>`
          : ''
      }

      ${
        doneItems.length > 0
          ? `<section class="section-block">
              <div class="section-header">
                <div class="section-title-group">
                  <h2 class="section-title">Raised on Call</h2>
                  <span class="section-count">${doneItems.length}</span>
                </div>
                <button type="button" class="btn btn-xs btn-ghost" data-action="wrap-standup">Archive raised &amp; keep open</button>
              </div>
              <div class="item-list">${doneItems.map((it) => renderRow(it, false)).join('')}</div>
            </section>`
          : ''
      }

      ${historyHtml}
    `;
  }

  // =========================================================================
  // VIEW 2: 1:1 AGENDA & CADENCE (WEEKLY / BIWEEKLY / UPCOMING)
  // =========================================================================

  function renderCadenceView(state, ui) {
    const Utils = window.Cadence.Utils;
    const baseDate = ui.cadenceWeekOffset ? Utils.addDays(new Date(), ui.cadenceWeekOffset * 7) : new Date();
    const wk = Utils.getISOWeekInfo(baseDate);
    const activeReports = state.reports.filter((r) => !r.archived);
    const filter = ui.cadenceFilter || 'all';

    const items = state.cadenceItems.filter((item) => {
      if (filter === 'archived') return item.archived || !item.active;
      if (item.archived || !item.active) return false;
      if (filter === 'weekly') return item.cadence === 'weekly';
      if (filter === 'biweekly') return item.cadence === 'biweekly';
      if (filter === 'once') return item.cadence === 'once';
      if (filter === 'team') return item.scope === 'team';
      return true;
    });

    const filterButtons = [
      { id: 'all', label: 'All Active' },
      { id: 'weekly', label: 'Weekly' },
      { id: 'biweekly', label: 'Biweekly' },
      { id: 'once', label: 'Trainings & Activities' },
      { id: 'team', label: 'Whole Team' },
      { id: 'archived', label: 'Paused / Archived' }
    ];

    const renderCadenceCard = (item) => {
      const targets = Utils.getTargetReports(item, state.reports);
      const isDue = Utils.isCadenceDueInWeek(item, wk);
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META.checkin;

      let coveredCount = 0;
      const chipsHtml = targets
        .map((rep) => {
          const key = Utils.completionKey(item, rep.id, wk.key);
          const done = Boolean(state.cadenceCompletions[key]);
          if (done) coveredCount++;
          return `
            <button type="button" class="report-coverage-chip ${done ? 'is-covered' : ''}" data-action="toggle-cadence-completion" data-item-id="${Utils.escapeHtml(item.id)}" data-report-id="${Utils.escapeHtml(rep.id)}" data-week-key="${wk.key}" title="Toggle covered for ${Utils.escapeHtml(rep.name)}">
              <span class="chip-check">${done ? '✓' : ''}</span>
              <span>${Utils.escapeHtml(rep.name.split(/\s+/)[0])}</span>
            </button>
          `;
        })
        .join('');

      const allCovered = targets.length > 0 && coveredCount === targets.length;
      const cadenceLabel =
        item.cadence === 'weekly'
          ? 'Weekly'
          : item.cadence === 'biweekly'
          ? isDue
            ? `Biweekly · Due W${wk.week}`
            : `Biweekly · Off-week`
          : 'One-off Activity';

      return `
        <div class="list-row" style="flex-direction:column; gap:0;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; width:100%;">
            <div class="row-body">
              <div class="row-title-line">
                <span class="row-title">${Utils.escapeHtml(item.title)}</span>
              </div>
              ${item.notes ? `<p class="row-note">${Utils.linkifyText(item.notes)}</p>` : ''}
              <div class="row-meta">
                <span class="tag ${item.cadence === 'biweekly' && !isDue ? 'tag-outline' : 'tag-primary'} tag-mono">${cadenceLabel}</span>
                <span class="${catMeta.cls}">${catMeta.label}</span>
                <button type="button" class="tag ${item.scope === 'team' ? 'tag-primary' : 'tag-slate'}" style="cursor:pointer; border:none;" data-action="quick-toggle-scope" data-id="${Utils.escapeHtml(item.id)}" title="Click to toggle Whole Team vs Selected Reports">
                  ${ICONS.users}
                  <span>${item.scope === 'team' ? 'Whole Team' : `${targets.length} Report${targets.length === 1 ? '' : 's'}`}</span>
                </button>
                ${item.dueDate ? `<span class="tag tag-amber tag-mono">Target ${Utils.formatShortDate(item.dueDate)}</span>` : ''}
                ${!item.active || item.archived ? `<span class="tag tag-outline">Paused</span>` : ''}
              </div>
            </div>
            <div class="row-actions" style="opacity:1;">
              ${
                allCovered && item.cadence === 'once' && !item.archived
                  ? `<button type="button" class="btn btn-xs btn-secondary" data-action="archive-cadence-item" data-id="${Utils.escapeHtml(item.id)}">Archive</button>`
                  : ''
              }
              <button type="button" class="icon-btn" data-action="edit-cadence-item" data-id="${Utils.escapeHtml(item.id)}" title="Edit item">${ICONS.edit}</button>
              <button type="button" class="icon-btn is-danger" data-action="delete-cadence-item" data-id="${Utils.escapeHtml(item.id)}" title="Delete item">${ICONS.trash}</button>
            </div>
          </div>

          ${
            !item.archived && item.active
              ? `<div class="coverage-row" style="width:100%;">
                  <div class="coverage-chips">
                    ${
                      targets.length > 0
                        ? chipsHtml
                        : `<span class="muted" style="font-size:12px;">Add direct reports in the sidebar to track coverage.</span>`
                    }
                  </div>
                  <span class="coverage-summary">${coveredCount}/${targets.length} covered${item.cadence === 'once' ? '' : ` · W${wk.week}`}</span>
                </div>`
              : ''
          }
        </div>
      `;
    };

    return `
      ${renderDemoBanner(state)}
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Prepopulated 1:1 Playbook · W${wk.week}</div>
          <h1 class="page-title">1:1 Agenda &amp; Cadence</h1>
          <p class="page-subtitle">Maintain standard check-ins like metrics, biweekly themes, and upcoming trainings. Anything toggled for the whole team auto-populates into every direct report’s 1:1.</p>
        </div>
        <div class="page-actions">
          <button id="cadence-add-btn" type="button" class="btn btn-primary" data-action="open-cadence-modal">
            ${ICONS.plus}
            <span>New Agenda Item</span>
          </button>
        </div>
      </header>

      <div class="filter-bar">
        <div class="segmented" role="tablist" aria-label="Filter cadence items">
          ${filterButtons
            .map(
              (fb) => `
              <button type="button" class="segmented-btn ${filter === fb.id ? 'is-active' : ''}" data-action="set-cadence-filter" data-filter="${fb.id}">
                ${fb.label}
              </button>`
            )
            .join('')}
        </div>

        <div class="segmented" aria-label="Week preview">
          <button type="button" class="segmented-btn ${!ui.cadenceWeekOffset ? 'is-active' : ''}" data-action="set-cadence-week" data-offset="0">This Week</button>
          <button type="button" class="segmented-btn ${ui.cadenceWeekOffset === 1 ? 'is-active' : ''}" data-action="set-cadence-week" data-offset="1">Next Week</button>
        </div>
      </div>

      ${
        items.length > 0
          ? `<div class="item-list">${items.map(renderCadenceCard).join('')}</div>`
          : `<div class="empty-state">
              <h3>No check-in items in this view</h3>
              <p>Prepopulate recurring metrics check-ins, biweekly coaching prompts, or upcoming trainings and toggle whether they apply to the whole team.</p>
              <button type="button" class="btn btn-primary btn-sm" data-action="open-cadence-modal">Add Agenda Item</button>
            </div>`
      }
    `;
  }

  // =========================================================================
  // VIEW 3: FOLLOW-UPS RADAR (CROSS-TEAM GEMINI & PRIOR-WEEK FOLLOW-UPS)
  // =========================================================================

  function renderFollowUpRow(fu, report, ui, showReportName) {
    const Utils = window.Cadence.Utils;
    const ageWeeks = Utils.getAgeWeeks(fu.originDate);
    const priorWeek = Utils.isFromPriorWeek(fu.originDate);
    const reportFirst = report ? report.name.split(/\s+/)[0] : 'Report';
    const ownerLabel = fu.owner === 'me' ? 'Owner: Me' : fu.owner === 'both' ? 'Shared' : `Owner: ${reportFirst}`;
    const ownerCls = fu.owner === 'me' ? 'tag-slate' : fu.owner === 'both' ? 'tag-primary' : 'tag-outline';
    const isEditingNote = ui.editingFollowUpNoteId === fu.id;

    return `
      <div class="list-row ${fu.done ? 'is-done' : ''}" data-followup-id="${Utils.escapeHtml(fu.id)}">
        <button type="button" class="check-toggle ${fu.done ? 'is-checked' : ''}" data-action="toggle-followup" data-id="${Utils.escapeHtml(fu.id)}" aria-label="${fu.done ? 'Reopen follow-up' : 'Complete follow-up'}">
          ${ICONS.check}
        </button>
        <div class="row-body">
          <div class="row-title-line">
            <span class="row-title">${Utils.escapeHtml(fu.text)}</span>
          </div>
          ${
            fu.note && !isEditingNote
              ? `<p class="row-note">${Utils.linkifyText(fu.note)}</p>`
              : ''
          }
          ${
            isEditingNote
              ? `<form data-form="save-followup-note" data-id="${Utils.escapeHtml(fu.id)}" class="stack-sm" style="margin-top:6px;">
                  <input type="text" class="input" name="text" value="${Utils.escapeHtml(fu.text)}" placeholder="Follow-up action item…" style="padding:6px 9px; font-size:13px;" autofocus />
                  <div class="row-gap-sm">
                    <input type="text" class="input" name="note" value="${Utils.escapeHtml(fu.note || '')}" placeholder="Optional status note or context…" style="flex:1; padding:6px 9px; font-size:12.5px;" />
                    <button type="submit" class="btn btn-xs btn-primary">Save</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-followup-note">Cancel</button>
                  </div>
                </form>`
              : ''
          }
          <div class="row-meta">
            ${
              showReportName && report
                ? `<button type="button" class="tag tag-outline" style="cursor:pointer;" data-action="open-report" data-report-id="${Utils.escapeHtml(report.id)}">${Utils.escapeHtml(report.name)}</button>`
                : ''
            }
            <button type="button" class="tag ${ownerCls}" style="cursor:pointer; border:none;" data-action="cycle-followup-owner" data-id="${Utils.escapeHtml(fu.id)}" title="Click to switch owner (Me / Report / Shared)">
              ${Utils.escapeHtml(ownerLabel)}
            </button>
            <span class="tag ${priorWeek && !fu.done ? (ageWeeks >= 2 ? 'tag-danger' : 'tag-amber') : ''} tag-mono">
              From ${Utils.formatShortDate(fu.originDate)} · ${Utils.weeksAgoLabel(fu.originDate)}
            </span>
            ${
              fu.source === 'gemini'
                ? `<span class="tag tag-primary">${ICONS.spark}<span>Gemini</span></span>`
                : fu.source === 'standup'
                ? `<span class="tag">From Standup</span>`
                : ''
            }
            ${fu.dueHint ? `<span class="tag tag-outline">${Utils.escapeHtml(fu.dueHint)}</span>` : ''}
            ${fu.flagged && !fu.done ? `<span class="tag tag-danger">Priority</span>` : ''}
          </div>
        </div>
        <div class="row-actions">
          ${
            !fu.done
              ? `<button type="button" class="icon-btn ${fu.flagged ? 'is-active' : ''}" data-action="flag-followup" data-id="${Utils.escapeHtml(fu.id)}" title="${fu.flagged ? 'Remove priority flag' : 'Flag priority'}">${ICONS.flag}</button>`
              : ''
          }
          <button type="button" class="icon-btn" data-action="edit-followup-note" data-id="${Utils.escapeHtml(fu.id)}" title="Add or edit status note">${ICONS.note}</button>
          <button type="button" class="icon-btn is-danger" data-action="delete-followup" data-id="${Utils.escapeHtml(fu.id)}" title="Delete follow-up">${ICONS.trash}</button>
        </div>
      </div>
    `;
  }

  function renderFollowUpsView(state, ui) {
    const Utils = window.Cadence.Utils;
    const filter = ui.followUpFilter || 'open';
    const personFilter = ui.followUpReportFilter || 'all';
    const reportsById = new Map(state.reports.map((r) => [r.id, r]));
    const activeReports = state.reports.filter((r) => !r.archived);
    const activeReportIds = new Set(activeReports.map((r) => r.id));

    const filtered = state.followUps
      .filter((fu) => {
        if (!activeReportIds.has(fu.reportId)) return false;
        if (personFilter !== 'all' && fu.reportId !== personFilter) return false;
        if (filter === 'done') return fu.done;
        if (fu.done) return false;
        if (filter === 'prior') return Utils.isFromPriorWeek(fu.originDate);
        if (filter === 'me') return fu.owner === 'me' || fu.owner === 'both';
        if (filter === 'report') return fu.owner === 'report' || fu.owner === 'both';
        if (filter === 'flagged') return fu.flagged;
        return true;
      })
      .sort((a, b) => {
        if (a.flagged !== b.flagged) return Number(b.flagged) - Number(a.flagged);
        return (a.originDate || '').localeCompare(b.originDate || '');
      });

    // Group by direct report
    const grouped = new Map();
    for (const fu of filtered) {
      if (!grouped.has(fu.reportId)) grouped.set(fu.reportId, []);
      grouped.get(fu.reportId).push(fu);
    }

    const tabs = [
      { id: 'open', label: 'All Open' },
      { id: 'prior', label: 'Prior Weeks' },
      { id: 'me', label: 'My Commitments' },
      { id: 'report', label: 'Waiting on Report' },
      { id: 'flagged', label: 'Priority' },
      { id: 'done', label: 'Completed' }
    ];

    const groupsHtml = Array.from(grouped.entries())
      .map(([reportId, list]) => {
        const rep = reportsById.get(reportId);
        return `
          <section class="section-block">
            <div class="section-header">
              <div class="section-title-group">
                ${rep ? avatarHtml(rep, 'avatar-sm') : ''}
                <h2 class="section-title">${Utils.escapeHtml(rep ? rep.name : 'Unassigned')}</h2>
                <span class="section-count">${list.length}</span>
              </div>
              ${
                rep
                  ? `<button type="button" class="btn btn-xs btn-ghost" data-action="open-report" data-report-id="${Utils.escapeHtml(rep.id)}">Open 1:1 Workspace →</button>`
                  : ''
              }
            </div>
            <div class="item-list">
              ${list.map((fu) => renderFollowUpRow(fu, rep, ui, false)).join('')}
            </div>
          </section>
        `;
      })
      .join('');

    return `
      ${renderDemoBanner(state)}
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Cross-Team Accountability</div>
          <h1 class="page-title">Follow-ups Radar</h1>
          <p class="page-subtitle">Track open commitments from prior weeks’ Gemini 1:1 summaries across your entire team so nothing slips between meetings.</p>
        </div>
        <div class="page-actions">
          <button id="radar-import-gemini-btn" type="button" class="btn btn-primary" data-action="open-gemini-modal">
            ${ICONS.spark}
            <span>Import Gemini Summary</span>
          </button>
        </div>
      </header>

      <div class="filter-bar">
        <div class="segmented" role="tablist">
          ${tabs
            .map(
              (t) => `
              <button type="button" class="segmented-btn ${filter === t.id ? 'is-active' : ''}" data-action="set-followup-filter" data-filter="${t.id}">
                ${t.label}
              </button>`
            )
            .join('')}
        </div>

        <select class="compact-select" data-action="set-followup-report-filter" aria-label="Filter by direct report">
          <option value="all" ${personFilter === 'all' ? 'selected' : ''}>All Direct Reports</option>
          ${activeReports
            .map(
              (r) =>
                `<option value="${Utils.escapeHtml(r.id)}" ${personFilter === r.id ? 'selected' : ''}>${Utils.escapeHtml(
                  r.name
                )}</option>`
            )
            .join('')}
        </select>
      </div>

      ${
        filtered.length > 0
          ? groupsHtml
          : `<div class="empty-state">
              <h3>No follow-ups match this filter</h3>
              <p>Paste a Gemini post-meeting summary after your next 1:1 to automatically populate checkable follow-ups here.</p>
              <button type="button" class="btn btn-primary btn-sm" data-action="open-gemini-modal">Import Gemini 1:1 Notes</button>
            </div>`
      }
    `;
  }

  // =========================================================================
  // VIEW 4: INDIVIDUAL DIRECT REPORT 1:1 WORKSPACE
  // =========================================================================

  function renderReportView(state, ui) {
    const Utils = window.Cadence.Utils;
    const report = state.reports.find((r) => r.id === ui.reportId);
    if (!report) {
      return `
        <div class="empty-state">
          <h3>Select a direct report</h3>
          <p>Choose someone from the Direct Reports list or add a new team member to open their 1:1 workspace.</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="open-report-modal">Add Direct Report</button>
        </div>
      `;
    }

    const wk = Utils.getISOWeekInfo(new Date());
    const reportFirst = report.name.split(/\s+/)[0];

    // Follow-ups for this report
    const allFollowUps = state.followUps.filter((f) => f.reportId === report.id);
    const openFollowUps = allFollowUps
      .filter((f) => !f.done)
      .sort((a, b) => {
        const aPrior = Utils.isFromPriorWeek(a.originDate) ? 1 : 0;
        const bPrior = Utils.isFromPriorWeek(b.originDate) ? 1 : 0;
        if (aPrior !== bPrior) return bPrior - aPrior;
        if (a.flagged !== b.flagged) return Number(b.flagged) - Number(a.flagged);
        return (a.originDate || '').localeCompare(b.originDate || '');
      });
    const priorWeekCount = openFollowUps.filter((f) => Utils.isFromPriorWeek(f.originDate)).length;
    const doneFollowUps = allFollowUps.filter((f) => f.done).slice(0, 10);

    // Cadence items applicable to this report
    const applicableCadence = state.cadenceItems.filter((item) => {
      if (item.archived || !item.active) return false;
      if (item.scope === 'team') return true;
      return (item.targetReportIds || []).includes(report.id);
    });
    const dueNowCadence = applicableCadence.filter((item) => Utils.isCadenceDueInWeek(item, wk));
    const offCycleCadence = applicableCadence.filter((item) => !Utils.isCadenceDueInWeek(item, wk));

    // Past 1:1 meetings archive
    const meetings = state.meetings
      .filter((m) => m.reportId === report.id)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const draftOwner = ui.quickFollowUpOwner || 'report';

    const renderCadenceCheckRow = (item, isOffCycle) => {
      const key = Utils.completionKey(item, report.id, wk.key);
      const checked = Boolean(state.cadenceCompletions[key]);
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META.checkin;
      const cadenceBadge =
        item.cadence === 'weekly'
          ? 'Weekly'
          : item.cadence === 'biweekly'
          ? isOffCycle
            ? 'Biweekly · Next Week'
            : 'Biweekly'
          : 'Upcoming Activity';

      return `
        <div class="list-row ${checked ? 'is-done' : ''}">
          <button type="button" class="check-toggle ${checked ? 'is-checked' : ''}" data-action="toggle-cadence-completion" data-item-id="${Utils.escapeHtml(item.id)}" data-report-id="${Utils.escapeHtml(report.id)}" data-week-key="${wk.key}" aria-label="Toggle agenda item">
            ${ICONS.check}
          </button>
          <div class="row-body">
            <div class="row-title-line">
              <span class="row-title">${Utils.escapeHtml(item.title)}</span>
            </div>
            ${item.notes ? `<p class="row-note">${Utils.linkifyText(item.notes)}</p>` : ''}
            <div class="row-meta">
              <span class="tag ${isOffCycle ? 'tag-outline' : 'tag-primary'} tag-mono">${cadenceBadge}</span>
              <span class="${catMeta.cls}">${catMeta.label}</span>
              <span class="tag tag-outline">${item.scope === 'team' ? 'Whole Team' : 'Individual'}</span>
              ${item.dueDate ? `<span class="tag tag-amber tag-mono">Due ${Utils.formatShortDate(item.dueDate)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    };

    const renderMeetingArchiveCard = (mtg) => {
      const expanded = ui.expandedMeetingIds && ui.expandedMeetingIds.has(mtg.id);
      const linkedItems = (mtg.createdFollowUpIds || [])
        .map((fid) => state.followUps.find((f) => f.id === fid))
        .filter(Boolean);

      return `
        <div class="archive-card">
          <button type="button" class="archive-summary-toggle" data-action="toggle-meeting-expand" data-id="${Utils.escapeHtml(mtg.id)}" aria-expanded="${Boolean(expanded)}">
            <div>
              <div class="row-gap-sm">
                <strong style="font-size:14px;">${Utils.escapeHtml(Utils.formatFullDate(mtg.date))}</strong>
                ${
                  mtg.source === 'gemini'
                    ? `<span class="tag tag-primary">${ICONS.spark}<span>Gemini Summary</span></span>`
                    : `<span class="tag">1:1 Snapshot</span>`
                }
                <span class="tag tag-mono">${linkedItems.length} action${linkedItems.length === 1 ? '' : 's'}</span>
              </div>
              ${
                mtg.summary
                  ? `<p class="row-note" style="margin-top:4px;">${Utils.escapeHtml(
                      mtg.summary.length > 140 && !expanded ? mtg.summary.slice(0, 140) + '…' : mtg.summary
                    )}</p>`
                  : ''
              }
            </div>
            <span style="transform:${expanded ? 'rotate(180deg)' : 'none'}; transition:transform 160ms ease; color:var(--ink-muted);">
              ${ICONS.chevron}
            </span>
          </button>

          ${
            expanded
              ? `<div class="archive-body">
                  ${
                    mtg.coveredCadenceTitles && mtg.coveredCadenceTitles.length > 0
                      ? `<div style="margin-top:12px;">
                          <div style="font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-muted); margin-bottom:6px;">Agenda Items Covered</div>
                          <div class="row-gap-sm">
                            ${mtg.coveredCadenceTitles
                              .map((t) => `<span class="tag tag-primary">✓ ${Utils.escapeHtml(t)}</span>`)
                              .join('')}
                          </div>
                        </div>`
                      : ''
                  }
                  ${
                    linkedItems.length > 0
                      ? `<div style="margin-top:12px;">
                          <div style="font-size:11.5px; font-weight:600; text-transform:uppercase; letter-spacing:0.05em; color:var(--ink-muted); margin-bottom:4px;">Action Items Created</div>
                          <ul class="archive-mini-list">
                            ${linkedItems
                              .map(
                                (it) =>
                                  `<li style="${it.done ? 'text-decoration:line-through; opacity:0.65;' : ''}">
                                    <strong>${it.done ? '✓' : '○'}</strong> ${Utils.escapeHtml(it.text)}
                                  </li>`
                              )
                              .join('')}
                          </ul>
                        </div>`
                      : ''
                  }
                  ${
                    mtg.rawNotes
                      ? `<details style="margin-top:12px;">
                          <summary style="cursor:pointer; font-size:12px; font-weight:500; color:var(--ink-secondary);">View pasted Gemini notes</summary>
                          <div class="archive-text">${Utils.linkifyText(mtg.rawNotes)}</div>
                        </details>`
                      : ''
                  }
                  <div style="margin-top:12px; display:flex; justify-content:flex-end;">
                    <button type="button" class="btn btn-xs btn-ghost" style="color:var(--accent-danger-ink);" data-action="delete-meeting" data-id="${Utils.escapeHtml(mtg.id)}">Remove Entry</button>
                  </div>
                </div>`
              : ''
          }
        </div>
      `;
    };

    return `
      ${renderDemoBanner(state)}
      <header class="report-hero">
        <div class="report-hero-identity">
          ${avatarHtml(report, 'avatar-lg')}
          <div>
            <h1 class="page-title" style="font-size:22px;">${Utils.escapeHtml(report.name)}</h1>
            <div class="report-hero-meta">
              ${report.role ? `<span>${Utils.escapeHtml(report.role)}</span><span>·</span>` : ''}
              <span class="tag tag-mono">${report.cadence === 'biweekly' ? 'Biweekly 1:1' : 'Weekly 1:1'}${report.meetingDay ? ` · ${Utils.escapeHtml(report.meetingDay)}s` : ''}</span>
              ${report.notes ? `<span class="muted">${Utils.escapeHtml(report.notes)}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="page-actions">
          <button id="report-import-gemini-btn" type="button" class="btn btn-primary" data-action="open-gemini-modal" data-report-id="${Utils.escapeHtml(report.id)}">
            ${ICONS.spark}
            <span>Import Gemini Summary</span>
          </button>
          <button id="report-export-doc-btn" type="button" class="btn btn-secondary" data-action="open-export-doc-modal" data-report-id="${Utils.escapeHtml(report.id)}">
            ${ICONS.fileText}
            <span>Export 1:1 Doc</span>
          </button>
          <button type="button" class="btn btn-secondary" data-action="log-report-session" data-report-id="${Utils.escapeHtml(report.id)}">
            <span>Log 1:1 Snapshot</span>
          </button>
          <button type="button" class="icon-btn" data-action="edit-report-modal" data-report-id="${Utils.escapeHtml(report.id)}" title="Edit direct report">
            ${ICONS.edit}
          </button>
        </div>
      </header>

      <!-- SECTION 1: PRIOR-WEEK FOLLOW-UPS (FROM GEMINI SUMMARIES & MANUAL) -->
      <section class="section-block">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">Follow-ups from Prior Weeks</h2>
            <span class="section-count">${openFollowUps.length}</span>
          </div>
          ${
            doneFollowUps.length > 0
              ? `<button type="button" class="btn btn-xs btn-ghost" data-action="toggle-report-completed">
                  ${ui.showReportCompleted ? 'Hide' : 'Show'} ${doneFollowUps.length} completed
                </button>`
              : ''
          }
        </div>

        ${
          priorWeekCount > 0
            ? `<div class="carryover-banner">
                <div><strong>${priorWeekCount} carried-over item${priorWeekCount === 1 ? '' : 's'}</strong> from previous 1:1 meetings — review at the start of your conversation.</div>
              </div>`
            : ''
        }

        <form class="composer-card" data-form="add-quick-followup" data-report-id="${Utils.escapeHtml(report.id)}" style="margin-bottom:14px; padding:11px 14px;">
          <div class="composer-input-row">
            <input id="quick-followup-input" type="text" name="text" class="composer-input" style="font-size:14px;" placeholder="Add a follow-up item for ${Utils.escapeHtml(reportFirst)}…" autocomplete="off" />
            <div class="composer-controls">
              <button type="button" class="pill-select ${draftOwner === 'report' ? 'is-selected' : ''}" data-action="set-quick-owner" data-owner="report">${Utils.escapeHtml(reportFirst)}</button>
              <button type="button" class="pill-select ${draftOwner === 'me' ? 'is-selected' : ''}" data-action="set-quick-owner" data-owner="me">Me</button>
              <button type="button" class="pill-select ${draftOwner === 'both' ? 'is-selected' : ''}" data-action="set-quick-owner" data-owner="both">Shared</button>
            </div>
            <button type="submit" class="btn btn-secondary btn-sm">Add</button>
          </div>
        </form>

        ${
          openFollowUps.length > 0
            ? `<div class="item-list">${openFollowUps.map((fu) => renderFollowUpRow(fu, report, ui, false)).join('')}</div>`
            : `<div class="empty-state" style="padding:26px 20px;">
                <h3>No open follow-ups for ${Utils.escapeHtml(reportFirst)}</h3>
                <p>After your next 1:1, click “Import Gemini Summary” to automatically parse next steps into this queue.</p>
              </div>`
        }

        ${
          ui.showReportCompleted && doneFollowUps.length > 0
            ? `<div style="margin-top:12px;">
                <div class="item-list">${doneFollowUps.map((fu) => renderFollowUpRow(fu, report, ui, false)).join('')}</div>
              </div>`
            : ''
        }
      </section>

      <!-- SECTION 2: THIS WEEK'S AUTO-ASSEMBLED 1:1 AGENDA -->
      <section class="section-block">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">1:1 Agenda &amp; Standing Check-ins (W${wk.week})</h2>
            <span class="section-count">${dueNowCadence.length}</span>
          </div>
          <button type="button" class="btn btn-xs btn-ghost" data-action="open-cadence-modal" data-report-id="${Utils.escapeHtml(report.id)}">
            ${ICONS.plus}
            <span>Add Check-in / Activity</span>
          </button>
        </div>

        ${
          dueNowCadence.length > 0
            ? `<div class="item-list">${dueNowCadence.map((it) => renderCadenceCheckRow(it, false)).join('')}</div>`
            : `<div class="empty-state" style="padding:24px 20px;">
                <h3>No agenda items due this week</h3>
                <p>Add weekly metrics, biweekly themes, or whole-team trainings in 1:1 Agenda &amp; Cadence.</p>
              </div>`
        }

        ${
          offCycleCadence.length > 0
            ? `<details style="margin-top:10px;">
                <summary style="cursor:pointer; font-size:12.5px; color:var(--ink-muted); padding:4px 2px;">
                  ${offCycleCadence.length} biweekly item${offCycleCadence.length === 1 ? '' : 's'} scheduled for next week (expand to cover early)
                </summary>
                <div class="item-list" style="margin-top:8px;">
                  ${offCycleCadence.map((it) => renderCadenceCheckRow(it, true)).join('')}
                </div>
              </details>`
            : ''
        }
      </section>

      <!-- SECTION 3: PAST 1:1 ARCHIVE & GEMINI SUMMARIES -->
      <section class="section-block">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">Past 1:1 Notes &amp; Gemini Archive</h2>
            <span class="section-count">${meetings.length}</span>
          </div>
        </div>

        ${
          meetings.length > 0
            ? `<div class="archive-list">${meetings.map(renderMeetingArchiveCard).join('')}</div>`
            : `<div class="empty-state" style="padding:24px 20px;">
                <h3>No past 1:1 records yet</h3>
                <p>Import a Gemini summary or click “Log 1:1 Snapshot” to keep a searchable weekly history for ${Utils.escapeHtml(reportFirst)}.</p>
              </div>`
        }
      </section>
    `;
  }

  // =========================================================================
  // VIEW 5: PERSONAL WORK REMINDERS (AD-HOC / NON-CADENCE WORK TASKS)
  // =========================================================================

  function renderRemindersView(state, ui) {
    const Utils = window.Cadence.Utils;
    const today = new Date();
    const todayISO = Utils.toISODate(today);
    const nextWeekISO = Utils.toISODate(Utils.addDays(today, 7));
    const allReminders = Array.isArray(state.reminders) ? state.reminders : [];
    const filter = ui.reminderFilter || 'open';

    const selectedPriority = ui.reminderDraftPriority || 'normal';
    const selectedCategory = ui.reminderDraftCategory || 'general';
    const selectedDue = ui.reminderDraftDue || '';

    const isNoDate = !selectedDue;
    const isTodayDue = selectedDue === todayISO;
    const isNextWeekDue = selectedDue === nextWeekISO;
    const isCustomDue = Boolean(selectedDue) && !isTodayDue && !isNextWeekDue;

    const priorityRank = { high: 0, normal: 1, low: 2 };

    const filtered = allReminders
      .filter((r) => {
        if (filter === 'done') return r.done;
        if (r.done) return false;
        if (filter === 'high') return r.priority === 'high';
        if (filter === 'dated') return Boolean(r.dueDate);
        if (filter === 'undated') return !r.dueDate;
        return true;
      })
      .sort((a, b) => {
        if (filter === 'done') {
          return (b.doneAt || b.createdAt || '').localeCompare(a.doneAt || a.createdAt || '');
        }
        const aOverdue = a.dueDate && a.dueDate < todayISO ? 0 : a.dueDate === todayISO ? 1 : 2;
        const bOverdue = b.dueDate && b.dueDate < todayISO ? 0 : b.dueDate === todayISO ? 1 : 2;
        if (aOverdue !== bOverdue) return aOverdue - bOverdue;
        const pDiff = (priorityRank[a.priority] ?? 1) - (priorityRank[b.priority] ?? 1);
        if (pDiff !== 0) return pDiff;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });

    const completedCount = allReminders.filter((r) => r.done).length;
    const openCount = allReminders.length - completedCount;

    const tabs = [
      { id: 'open', label: 'Open' },
      { id: 'high', label: 'High Priority' },
      { id: 'dated', label: 'With Deadline' },
      { id: 'undated', label: 'Anytime' },
      { id: 'done', label: `Completed (${completedCount})` }
    ];

    const categoryOptionsHtml = Object.entries(REMINDER_CATEGORIES)
      .map(
        ([key, meta]) =>
          `<option value="${key}" ${selectedCategory === key ? 'selected' : ''}>${meta.label}</option>`
      )
      .join('');

    const renderReminderRow = (rem) => {
      const isEditing = ui.editingReminderId === rem.id;
      const catMeta = REMINDER_CATEGORIES[rem.category] || REMINDER_CATEGORIES.general;
      const isOverdue = !rem.done && rem.dueDate && rem.dueDate < todayISO;
      const isDueToday = !rem.done && rem.dueDate && rem.dueDate === todayISO;

      let dueBadgeHtml = '';
      if (rem.dueDate) {
        if (isOverdue) {
          dueBadgeHtml = `<span class="tag tag-danger tag-mono">${ICONS.calendar}<span>Overdue · ${Utils.escapeHtml(
            Utils.formatDayShort(rem.dueDate)
          )}</span></span>`;
        } else if (isDueToday) {
          dueBadgeHtml = `<span class="tag tag-amber tag-mono">${ICONS.calendar}<span>Due Today</span></span>`;
        } else {
          dueBadgeHtml = `<span class="tag tag-slate tag-mono">${ICONS.calendar}<span>Due ${Utils.escapeHtml(
            Utils.formatDayShort(rem.dueDate)
          )}</span></span>`;
        }
      }

      return `
        <div class="list-row ${rem.done ? 'is-done' : ''}" data-reminder-id="${Utils.escapeHtml(rem.id)}">
          <button type="button" class="check-toggle ${rem.done ? 'is-checked' : ''}" data-action="toggle-reminder" data-id="${Utils.escapeHtml(rem.id)}" aria-label="${rem.done ? 'Reopen reminder' : 'Mark reminder complete'}">
            ${ICONS.check}
          </button>
          <div class="row-body">
            ${
              isEditing
                ? `<form data-form="edit-reminder-inline" data-id="${Utils.escapeHtml(rem.id)}" class="stack-sm">
                    <input type="text" class="input" name="text" value="${Utils.escapeHtml(rem.text)}" required placeholder="Reminder title…" style="padding:6px 9px; font-size:13.5px;" autofocus />
                    <input type="text" class="input" name="notes" value="${Utils.escapeHtml(rem.notes || '')}" placeholder="Optional details, links, or context…" style="padding:6px 9px; font-size:12.5px;" />
                    <div class="row-gap-sm">
                      <select name="priority" class="compact-select" aria-label="Priority">
                        <option value="high" ${rem.priority === 'high' ? 'selected' : ''}>High Priority</option>
                        <option value="normal" ${rem.priority !== 'high' && rem.priority !== 'low' ? 'selected' : ''}>Normal</option>
                        <option value="low" ${rem.priority === 'low' ? 'selected' : ''}>Low Priority</option>
                      </select>
                      <select name="category" class="compact-select" aria-label="Category">
                        ${Object.entries(REMINDER_CATEGORIES)
                          .map(
                            ([k, m]) =>
                              `<option value="${k}" ${(rem.category || 'general') === k ? 'selected' : ''}>${m.label}</option>`
                          )
                          .join('')}
                      </select>
                      <input type="date" class="input inline-date-input" name="dueDate" value="${Utils.escapeHtml(rem.dueDate || '')}" aria-label="Optional due date" />
                      <button type="submit" class="btn btn-xs btn-primary">Save</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-reminder">Cancel</button>
                    </div>
                  </form>`
                : `<div class="row-title-line">
                    <span class="row-title">${Utils.escapeHtml(rem.text)}</span>
                  </div>
                  ${rem.notes ? `<p class="row-note">${Utils.linkifyText(rem.notes)}</p>` : ''}`
            }
            <div class="row-meta">
              ${rem.priority === 'high' && !rem.done ? `<span class="tag tag-danger">High Priority</span>` : ''}
              ${rem.priority === 'low' && !rem.done ? `<span class="tag tag-outline">Low</span>` : ''}
              ${dueBadgeHtml}
              <span class="${catMeta.cls}">${catMeta.label}</span>
            </div>
          </div>
          <div class="row-actions">
            ${
              !rem.done
                ? `<button type="button" class="icon-btn ${rem.priority === 'high' ? 'is-active' : ''}" data-action="toggle-reminder-priority" data-id="${Utils.escapeHtml(rem.id)}" title="${rem.priority === 'high' ? 'Set normal priority' : 'Mark high priority'}">${ICONS.flag}</button>`
                : ''
            }
            <button type="button" class="icon-btn" data-action="edit-reminder" data-id="${Utils.escapeHtml(rem.id)}" title="Edit reminder, notes, or due date">${ICONS.edit}</button>
            <button type="button" class="icon-btn is-danger" data-action="delete-reminder" data-id="${Utils.escapeHtml(rem.id)}" title="Delete reminder">${ICONS.trash}</button>
          </div>
        </div>
      `;
    };

    return `
      ${renderDemoBanner(state)}
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Personal Work Queue</div>
          <h1 class="page-title">Personal Reminders</h1>
          <p class="page-subtitle">Capture work tasks, approvals, and prep items that aren’t tied to daily standup or 1:1 cadences.</p>
        </div>
        <div class="page-actions">
          <button id="reminders-copy-btn" type="button" class="btn btn-secondary" data-action="copy-reminders" ${openCount === 0 ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            ${ICONS.copy}
            <span>Copy Open List</span>
          </button>
          ${
            completedCount > 0
              ? `<button type="button" class="btn btn-ghost" data-action="clear-completed-reminders">Clear Completed (${completedCount})</button>`
              : ''
          }
        </div>
      </header>

      <form id="reminder-composer-form" class="composer-card" data-form="add-reminder">
        <div class="composer-input-row">
          <input id="reminder-quick-input" type="text" name="text" class="composer-input" placeholder="Add a personal work reminder (e.g. submit Q4 budget reforecast)…" autocomplete="off" />
          <button id="reminder-add-btn" type="submit" class="btn btn-primary btn-sm">Add Reminder</button>
        </div>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Priority">
            <button type="button" class="pill-select ${selectedPriority === 'normal' ? 'is-selected' : ''}" data-action="select-reminder-priority" data-priority="normal">Normal</button>
            <button type="button" class="pill-select tone-blocker ${selectedPriority === 'high' ? 'is-selected' : ''}" data-action="select-reminder-priority" data-priority="high">High Priority</button>
            <button type="button" class="pill-select ${selectedPriority === 'low' ? 'is-selected' : ''}" data-action="select-reminder-priority" data-priority="low">Low</button>
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Optional due date">
              <button type="button" class="date-preset-btn ${isNoDate ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="none">No Date</button>
              <button type="button" class="date-preset-btn ${isTodayDue ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="today">Today</button>
              <button type="button" class="date-preset-btn ${isNextWeekDue ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="next-week">Next Wk</button>
              <input id="reminder-date-input" type="date" name="dueDate" class="compact-date-input ${isCustomDue ? 'is-custom' : ''}" value="${Utils.escapeHtml(selectedDue)}" data-action="change-reminder-due" aria-label="Optional due date" title="Optional target due date" />
            </div>
            <label for="reminder-category-select" class="sr-only">Category</label>
            <select id="reminder-category-select" name="category" class="compact-select" data-action="change-reminder-category">
              ${categoryOptionsHtml}
            </select>
          </div>
        </div>
      </form>

      <div class="filter-bar">
        <div class="segmented" role="tablist" aria-label="Filter personal reminders">
          ${tabs
            .map(
              (t) => `
              <button type="button" class="segmented-btn ${filter === t.id ? 'is-active' : ''}" data-action="set-reminder-filter" data-filter="${t.id}">
                ${t.label}
              </button>`
            )
            .join('')}
        </div>
      </div>

      ${
        filtered.length > 0
          ? `<div class="item-list">${filtered.map(renderReminderRow).join('')}</div>`
          : `<div class="empty-state">
              <h3>${filter === 'done' ? 'No completed reminders yet' : 'No personal reminders in this view'}</h3>
              <p>${
                filter === 'done'
                  ? 'Check off work reminders as you wrap them up to track your progress here.'
                  : 'Jot down approvals, reviews, docs, or anything else on your plate above—with or without a deadline.'
              }</p>
            </div>`
      }
    `;
  }

  // =========================================================================
  // VIEW 6: MANAGER 1:1 & SKIP-LEVEL (UPWARD TOPICS)
  // =========================================================================

  function renderUpwardView(state, ui) {
    const Utils = window.Cadence.Utils;
    const up = state.upward || {
      managerName: 'My Manager',
      managerCadence: 'Weekly',
      directorName: 'My Director',
      directorCadence: 'Monthly',
      items: [],
      history: []
    };
    const items = Array.isArray(up.items) ? up.items : [];
    const history = Array.isArray(up.history) ? up.history : [];

    const activeTab = ui.upwardTab || 'all'; // 'all' | 'manager' | 'skip'
    const draftAudience =
      activeTab === 'manager' || activeTab === 'skip' ? activeTab : ui.upwardDraftAudience || 'manager';
    const draftCategory = ui.upwardDraftCategory || 'decision';
    const draftPriority = Boolean(ui.upwardDraftPriority);

    const managerLabel = up.managerName || 'My Manager';
    const directorLabel = up.directorName || 'My Director';

    const matchesTab = (it) => activeTab === 'all' || it.audience === activeTab;

    const openItems = items
      .filter((i) => !i.done && matchesTab(i))
      .sort((a, b) => {
        if (Boolean(b.priority) !== Boolean(a.priority)) return Number(Boolean(b.priority)) - Number(Boolean(a.priority));
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });

    const doneItems = items.filter((i) => i.done && matchesTab(i));
    const filteredHistory = history.filter((h) => activeTab === 'all' || h.audience === activeTab);

    const managerOpenCount = items.filter((i) => !i.done && i.audience === 'manager').length;
    const skipOpenCount = items.filter((i) => !i.done && i.audience === 'skip').length;
    const totalOpenCount = managerOpenCount + skipOpenCount;

    const categoryButtonsHtml = Object.entries(UPWARD_CATEGORIES)
      .map(([key, meta]) => {
        const toneCls =
          key === 'blocker'
            ? 'tone-blocker'
            : key === 'decision'
            ? 'tone-question'
            : key === 'win' || key === 'career'
            ? 'tone-announcement'
            : '';
        return `
          <button type="button" class="pill-select ${toneCls} ${draftCategory === key ? 'is-selected' : ''}" data-action="select-upward-category" data-category="${key}">
            ${meta.label}
          </button>`;
      })
      .join('');

    const composerPlaceholder =
      draftAudience === 'skip'
        ? `Jot down a skip-level topic to discuss with ${directorLabel}…`
        : `Jot down a 1:1 topic to discuss with ${managerLabel}…`;

    const renderUpwardRow = (item) => {
      const isEditing = ui.editingUpwardId === item.id;
      const catMeta = UPWARD_CATEGORIES[item.category] || UPWARD_CATEGORIES.discussion;
      const isSkip = item.audience === 'skip';
      const audLabel = isSkip ? `Skip-Level · ${directorLabel}` : `1:1 · ${managerLabel}`;
      const swapTargetLabel = isSkip ? `Move to Manager 1:1 (${managerLabel})` : `Move to Skip-Level (${directorLabel})`;

      return `
        <div class="list-row ${item.done ? 'is-done' : ''}" data-upward-id="${Utils.escapeHtml(item.id)}">
          <button type="button" class="check-toggle ${item.done ? 'is-checked' : ''}" data-action="toggle-upward-item" data-id="${Utils.escapeHtml(item.id)}" aria-label="${item.done ? 'Mark as undiscussed' : 'Mark as discussed'}">
            ${ICONS.check}
          </button>
          <div class="row-body">
            ${
              isEditing
                ? `<form data-form="edit-upward-inline" data-id="${Utils.escapeHtml(item.id)}" class="stack-sm">
                    <input type="text" class="input" name="text" value="${Utils.escapeHtml(item.text)}" required placeholder="Topic to discuss…" style="padding:6px 9px; font-size:13.5px;" autofocus />
                    <input type="text" class="input" name="notes" value="${Utils.escapeHtml(item.notes || '')}" placeholder="Talking points, context, or desired outcome…" style="padding:6px 9px; font-size:12.5px;" />
                    <div class="row-gap-sm">
                      <select name="audience" class="compact-select" aria-label="Audience">
                        <option value="manager" ${!isSkip ? 'selected' : ''}>Manager 1:1 (${Utils.escapeHtml(managerLabel)})</option>
                        <option value="skip" ${isSkip ? 'selected' : ''}>Skip-Level (${Utils.escapeHtml(directorLabel)})</option>
                      </select>
                      <select name="category" class="compact-select" aria-label="Topic category">
                        ${Object.entries(UPWARD_CATEGORIES)
                          .map(
                            ([k, m]) =>
                              `<option value="${k}" ${(item.category || 'discussion') === k ? 'selected' : ''}>${m.label}</option>`
                          )
                          .join('')}
                      </select>
                      <label style="display:inline-flex; align-items:center; gap:5px; font-size:12px; color:var(--ink-secondary); cursor:pointer;">
                        <input type="checkbox" name="priority" ${item.priority ? 'checked' : ''} />
                        <span>Priority</span>
                      </label>
                      <button type="submit" class="btn btn-xs btn-primary">Save</button>
                      <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-upward">Cancel</button>
                    </div>
                  </form>`
                : `<div class="row-title-line">
                    <span class="row-title">${Utils.escapeHtml(item.text)}</span>
                  </div>
                  ${item.notes ? `<p class="row-note">${Utils.linkifyText(item.notes)}</p>` : ''}`
            }
            <div class="row-meta">
              <span class="tag ${isSkip ? 'tag-slate' : 'tag-primary'}">${Utils.escapeHtml(audLabel)}</span>
              <span class="${catMeta.cls}">${catMeta.label}</span>
              ${item.priority && !item.done ? `<span class="tag tag-danger">Priority</span>` : ''}
              ${
                item.createdAt
                  ? `<span class="tag tag-mono">Added ${Utils.formatShortDate(Utils.toISODate(item.createdAt))}</span>`
                  : ''
              }
            </div>
          </div>
          <div class="row-actions">
            ${
              !item.done
                ? `<button type="button" class="icon-btn ${item.priority ? 'is-active' : ''}" data-action="flag-upward-item" data-id="${Utils.escapeHtml(item.id)}" title="${item.priority ? 'Remove priority' : 'Flag priority'}">${ICONS.flag}</button>`
                : ''
            }
            <button type="button" class="icon-btn" data-action="swap-upward-audience" data-id="${Utils.escapeHtml(item.id)}" title="${Utils.escapeHtml(swapTargetLabel)}">${ICONS.swap}</button>
            <button type="button" class="icon-btn" data-action="edit-upward-item" data-id="${Utils.escapeHtml(item.id)}" title="Edit topic or talking points">${ICONS.edit}</button>
            <button type="button" class="icon-btn is-danger" data-action="delete-upward-item" data-id="${Utils.escapeHtml(item.id)}" title="Delete topic">${ICONS.trash}</button>
          </div>
        </div>
      `;
    };

    const historyHtml =
      filteredHistory.length > 0
        ? `
          <section class="section-block">
            <div class="section-header">
              <div class="section-title-group">
                <h2 class="section-title">Past Manager &amp; Skip-Level Notes</h2>
                <span class="section-count">${filteredHistory.length}</span>
              </div>
              <button type="button" class="btn btn-xs btn-ghost" data-action="toggle-upward-history">
                ${ui.showUpwardHistory ? 'Hide History' : 'Show History'}
              </button>
            </div>
            ${
              ui.showUpwardHistory
                ? `<div class="archive-list">
                    ${filteredHistory
                      .slice(0, 12)
                      .map(
                        (entry) => `
                        <div class="archive-card">
                          <div style="padding: 12px 16px;">
                            <div class="row-gap-sm" style="justify-content:space-between;">
                              <div class="row-gap-sm">
                                <strong style="font-size:13.5px;">${Utils.escapeHtml(Utils.formatFullDate(entry.date))}</strong>
                                <span class="tag ${entry.audience === 'skip' ? 'tag-slate' : 'tag-primary'}">
                                  ${entry.audience === 'skip' ? 'Skip-Level' : 'Manager 1:1'} · ${Utils.escapeHtml(entry.audienceLabel || (entry.audience === 'skip' ? directorLabel : managerLabel))}
                                </span>
                              </div>
                              <span class="tag tag-mono">${entry.items.length} discussed</span>
                            </div>
                            <ul class="archive-mini-list">
                              ${entry.items
                                .map(
                                  (it) =>
                                    `<li><strong>[${Utils.escapeHtml((UPWARD_CATEGORIES[it.category] || UPWARD_CATEGORIES.discussion).label)}]</strong> ${Utils.escapeHtml(
                                      it.text
                                    )}${it.notes ? ` <span class="muted">— ${Utils.escapeHtml(it.notes)}</span>` : ''}</li>`
                                )
                                .join('')}
                            </ul>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }
          </section>
        `
        : '';

    return `
      ${renderDemoBanner(state)}
      <header class="page-header">
        <div>
          <div class="page-eyebrow">Upward 1:1 Prep · ${Utils.escapeHtml(managerLabel)} (${Utils.escapeHtml(up.managerCadence || 'Weekly')}) &amp; ${Utils.escapeHtml(directorLabel)} (${Utils.escapeHtml(up.directorCadence || 'Monthly')})</div>
          <h1 class="page-title">Manager &amp; Skip-Level</h1>
          <p class="page-subtitle">Log decisions needed, escalations, team wins, and strategic questions to bring to your own 1:1s with your manager and skip-levels with your director.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-ghost" data-action="open-upward-settings">
            ${ICONS.edit}
            <span>Names &amp; Cadence</span>
          </button>
          <button id="upward-export-doc-btn" type="button" class="btn btn-secondary" data-action="open-export-upward-modal">
            ${ICONS.fileText}
            <span>Export 1:1 Doc</span>
          </button>
          <button id="upward-wrap-btn" type="button" class="btn btn-primary" data-action="wrap-upward" ${doneItems.length === 0 ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>
            <span>Log Discussed (${doneItems.length})</span>
          </button>
        </div>
      </header>

      <div class="filter-bar">
        <div class="segmented" role="tablist" aria-label="Filter upward 1:1 audience">
          <button type="button" class="segmented-btn ${activeTab === 'all' ? 'is-active' : ''}" data-action="set-upward-tab" data-tab="all">
            All Upward (${totalOpenCount})
          </button>
          <button type="button" class="segmented-btn ${activeTab === 'manager' ? 'is-active' : ''}" data-action="set-upward-tab" data-tab="manager">
            Manager 1:1 · ${Utils.escapeHtml(managerLabel)} (${managerOpenCount})
          </button>
          <button type="button" class="segmented-btn ${activeTab === 'skip' ? 'is-active' : ''}" data-action="set-upward-tab" data-tab="skip">
            Skip-Level · ${Utils.escapeHtml(directorLabel)} (${skipOpenCount})
          </button>
        </div>
      </div>

      <form id="upward-composer-form" class="composer-card" data-form="add-upward">
        <div class="composer-input-row">
          <input id="upward-quick-input" type="text" name="text" class="composer-input" placeholder="${Utils.escapeHtml(composerPlaceholder)}" autocomplete="off" />
          <button id="upward-add-btn" type="submit" class="btn btn-primary btn-sm">Add Topic</button>
        </div>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Topic category">
            ${categoryButtonsHtml}
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Meeting audience">
              <button type="button" class="date-preset-btn ${draftAudience === 'manager' ? 'is-active' : ''}" data-action="select-upward-audience" data-audience="manager">Manager 1:1</button>
              <button type="button" class="date-preset-btn ${draftAudience === 'skip' ? 'is-active' : ''}" data-action="select-upward-audience" data-audience="skip">Skip-Level</button>
            </div>
            <button type="button" class="pill-select tone-blocker ${draftPriority ? 'is-selected' : ''}" data-action="toggle-upward-draft-priority">
              ${draftPriority ? '★ Priority' : 'Priority'}
            </button>
          </div>
        </div>
      </form>

      <section class="section-block">
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">${
              activeTab === 'manager'
                ? `To Discuss with ${Utils.escapeHtml(managerLabel)}`
                : activeTab === 'skip'
                ? `To Discuss with ${Utils.escapeHtml(directorLabel)}`
                : 'Topics to Discuss'
            }</h2>
            <span class="section-count">${openItems.length}</span>
          </div>
          ${
            openItems.length > 0
              ? `<span class="muted" style="font-size:12px;">Click ${ICONS.swap} to move a topic between Manager 1:1 and Skip-Level</span>`
              : ''
          }
        </div>
        ${
          openItems.length > 0
            ? `<div class="item-list">${openItems.map(renderUpwardRow).join('')}</div>`
            : `<div class="empty-state">
                <h3>No open topics queued</h3>
                <p>Jot down decisions needed, blockers, team wins, or strategic questions above so you walk into your next upward 1:1 prepared.</p>
              </div>`
        }
      </section>

      ${
        doneItems.length > 0
          ? `<section class="section-block">
              <div class="section-header">
                <div class="section-title-group">
                  <h2 class="section-title">Discussed This Meeting</h2>
                  <span class="section-count">${doneItems.length}</span>
                </div>
                <button type="button" class="btn btn-xs btn-ghost" data-action="wrap-upward">Archive discussed &amp; keep open</button>
              </div>
              <div class="item-list">${doneItems.map(renderUpwardRow).join('')}</div>
            </section>`
          : ''
      }

      ${historyHtml}
    `;
  }

  function renderMain(state, ui) {
    const main = document.getElementById('main-content');
    if (!main) return;
    renderSidebar(state, ui);

    let html = '';
    if (ui.view === 'standup') {
      html = renderStandupView(state, ui);
    } else if (ui.view === 'cadence') {
      html = renderCadenceView(state, ui);
    } else if (ui.view === 'followups') {
      html = renderFollowUpsView(state, ui);
    } else if (ui.view === 'reminders') {
      html = renderRemindersView(state, ui);
    } else if (ui.view === 'upward') {
      html = renderUpwardView(state, ui);
    } else if (ui.view === 'report') {
      html = renderReportView(state, ui);
    }
    main.innerHTML = html;
  }

  window.Cadence.Render = {
    ICONS,
    STANDUP_TAGS,
    CATEGORY_META,
    REMINDER_CATEGORIES,
    UPWARD_CATEGORIES,
    renderMain,
    renderSidebar,
    renderSyncFooter
  };
})();
