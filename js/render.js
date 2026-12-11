(function () {
  window.Cadence = window.Cadence || {};

  const svg = (w, inner, sw) =>
    `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

  const ICONS = {
    check: svg(12, '<polyline points="20 6 9 17 4 12"/>', 3),
    pin: svg(14, '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>'),
    arrowUpRight: svg(14, '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>'),
    edit: svg(14, '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>'),
    trash: svg(14, '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'),
    flag: svg(14, '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>'),
    spark: svg(12, '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>', 2.2),
    copy: svg(14, '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    plus: svg(14, '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 2.2),
    chevron: svg(15, '<polyline points="6 9 12 15 18 9"/>'),
    note: svg(14, '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
    users: svg(12, '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    calendar: svg(12, '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'),
    swap: svg(14, '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'),
    fileText: svg(14, '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>'),
    download: svg(14, '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
    printer: svg(14, '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>')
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

  const esc = (s) => window.Cadence.Utils.escapeHtml(s);
  const linkify = (s) => window.Cadence.Utils.linkifyText(s);
  const selectOpts = (pairs, sel) =>
    pairs.map(([v, l]) => `<option value="${esc(v)}" ${sel === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const catOpts = (map, sel) => selectOpts(Object.entries(map).map(([k, m]) => [k, m.label]), sel);

  const sectionHeader = (titleHtml, count, rightHtml) => `
    <div class="section-header">
      <div class="section-title-group">
        ${titleHtml}
        ${count != null ? `<span class="section-count">${count}</span>` : ''}
      </div>
      ${rightHtml || ''}
    </div>`;

  const emptyState = (title, body, ctaHtml, pad) => `
    <div class="empty-state"${pad ? ` style="padding:${pad};"` : ''}>
      <h3>${title}</h3>
      <p>${body}</p>
      ${ctaHtml || ''}
    </div>`;

  const segmentedTabs = (tabs, activeId, action, attr, ariaLabel, role) => `
    <div class="segmented"${role ? ` role="${role}"` : ''}${ariaLabel ? ` aria-label="${esc(ariaLabel)}"` : ''}>
      ${tabs
        .map(
          (t) =>
            `<button type="button" class="segmented-btn ${activeId === t.id ? 'is-active' : ''}" data-action="${action}" data-${attr}="${esc(
              t.id
            )}">${t.label}</button>`
        )
        .join('')}
    </div>`;

  const checkBtn = (checked, action, attrs, label) =>
    `<button type="button" class="check-toggle ${checked ? 'is-checked' : ''}" data-action="${action}" ${attrs} aria-label="${esc(label)}">${ICONS.check}</button>`;

  const iconBtn = (action, id, icon, title, extraCls) =>
    `<button type="button" class="icon-btn${extraCls ? ' ' + extraCls : ''}" data-action="${action}" data-id="${esc(id)}" title="${esc(title)}">${icon}</button>`;

  const pageHeader = (eyebrow, title, subtitle, actionsHtml) => `
    <header class="page-header">
      <div>
        <div class="page-eyebrow">${eyebrow}</div>
        <h1 class="page-title">${title}</h1>
        <p class="page-subtitle">${subtitle}</p>
      </div>
      <div class="page-actions">${actionsHtml || ''}</div>
    </header>`;

  function avatarHtml(report, sizeClass) {
    const Utils = window.Cadence.Utils;
    const toneIdx = Math.abs(Number(report.colorIndex) || 0) % Utils.AVATAR_PALETTES.length;
    return `<span class="avatar ${sizeClass || 'avatar-sm'} avatar-tone-${toneIdx}">${esc(Utils.initials(report.name))}</span>`;
  }

  function renderDemoBanner(state) {
    if (!state.isDemo) return '';
    return `
      <div class="demo-banner" role="region" aria-label="Sample workspace notice">
        <div><strong>Sample Workspace</strong> — Explore standup flags, whole-team 1:1 check-ins, and Gemini follow-ups. Clear demo data whenever you’re ready for your real team.</div>
        <div class="demo-banner-actions">
          <button type="button" class="btn btn-xs btn-secondary" data-action="start-fresh-keep-templates">Start Fresh (Keep Templates)</button>
          <button type="button" class="btn btn-xs btn-ghost" data-action="dismiss-demo-banner">Keep Editing</button>
        </div>
      </div>`;
  }

  function updateBadge(id, count, isAlert, title) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = String(count);
    el.classList.toggle('is-zero', count === 0);
    el.classList.toggle('is-alert', Boolean(isAlert && count > 0));
    if (title != null) el.title = title;
  }

  function renderSyncFooter() {
    const status = window.Cadence.Storage.getSyncStatus();
    const dot = document.getElementById('sync-dot');
    const title = document.getElementById('sync-status-title');
    const sub = document.getElementById('sync-status-sub');
    const btn = document.getElementById('open-sync-btn');
    if (dot) dot.className = 'sync-dot' + (status.mode === 'file' ? ' is-file' : status.mode === 'warn' ? ' is-warn' : '');
    if (title) title.textContent = status.title;
    if (sub) sub.textContent = status.sub;
    if (btn) btn.title = `${status.title} — ${status.sub}`;
  }

  function renderSidebar(state, ui) {
    const Utils = window.Cadence.Utils;
    const now = new Date();
    const wk = Utils.getISOWeekInfo(now);
    const todayISO = Utils.toISODate(now);
    const weekLabelEl = document.getElementById('sidebar-week-label');
    if (weekLabelEl) {
      weekLabelEl.textContent = `Week ${wk.week} · ${now.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`;
    }

    const activeReports = state.reports.filter((r) => !r.archived);
    const activeReportIds = new Set(activeReports.map((r) => r.id));
    const openStandup = state.standup.items.filter((i) => !i.done && (!i.targetDate || i.targetDate <= todayISO)).length;
    const upcomingStandup = state.standup.items.filter((i) => !i.done && i.targetDate && i.targetDate > todayISO).length;
    const activeCadence = state.cadenceItems.filter((i) => i.active && !i.archived).length;
    const openFus = state.followUps.filter((f) => !f.done && activeReportIds.has(f.reportId));
    const openRem = (state.reminders || []).filter((r) => !r.done);
    const openUp = (state.upward?.items || []).filter((i) => !i.done);

    updateBadge(
      'badge-standup',
      openStandup,
      false,
      upcomingStandup > 0 ? `${openStandup} for today · ${upcomingStandup} scheduled upcoming` : `${openStandup} for today`
    );
    updateBadge('badge-cadence', activeCadence, false);
    updateBadge('badge-followups', openFus.length, openFus.some((f) => Utils.isFromPriorWeek(f.originDate)));
    updateBadge('badge-reminders', openRem.length, openRem.some((r) => r.dueDate && r.dueDate <= todayISO));
    updateBadge('badge-upward', openUp.length, openUp.some((i) => i.priority));

    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', ui.view === btn.dataset.view);
    });

    const reportsList = document.getElementById('sidebar-reports-list');
    if (reportsList) {
      reportsList.innerHTML = activeReports.length
        ? activeReports
            .map((report) => {
              const repFus = openFus.filter((f) => f.reportId === report.id);
              const hasCarry = repFus.some((f) => Utils.isFromPriorWeek(f.originDate));
              const cad = report.cadence === 'biweekly' ? 'Biweekly' : 'Weekly';
              const day = report.meetingDay ? ` · ${report.meetingDay.slice(0, 3)}` : '';
              const tip = `${report.name} · ${cad}${day}${repFus.length ? ` (${repFus.length} open)` : ''}`;
              return `
                <button type="button" class="nav-item report-nav-item ${ui.view === 'report' && ui.reportId === report.id ? 'is-active' : ''}" data-action="open-report" data-report-id="${esc(report.id)}" title="${esc(tip)}">
                  <span class="nav-item-left">
                    ${avatarHtml(report, 'avatar-sm')}
                    <span class="report-nav-meta">
                      <span class="report-nav-name">${esc(report.name)}</span>
                      <span class="report-nav-cadence">${cad}${esc(day)}</span>
                    </span>
                  </span>
                  ${repFus.length ? `<span class="nav-badge ${hasCarry ? 'is-alert' : ''}" title="${repFus.length} open follow-up${repFus.length > 1 ? 's' : ''}">${repFus.length}</span>` : ''}
                </button>`;
            })
            .join('')
        : `<div class="reports-empty-hint" style="padding:8px 10px;font-size:12.5px;color:var(--ink-muted);">No direct reports yet. Click + to add your team.</div>`;
    }

    renderSyncFooter();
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

    const todayOpen = state.standup.items
      .filter((i) => !i.done && (!i.targetDate || i.targetDate <= todayISO))
      .sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        const ovDiff = Number(Boolean(b.targetDate && b.targetDate < todayISO)) - Number(Boolean(a.targetDate && a.targetDate < todayISO));
        return ovDiff || (a.targetDate || todayISO).localeCompare(b.targetDate || todayISO);
      });
    const upcoming = state.standup.items
      .filter((i) => !i.done && i.targetDate && i.targetDate > todayISO)
      .sort((a, b) => (a.targetDate || '').localeCompare(b.targetDate || '') || Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
    const done = state.standup.items.filter((i) => i.done);

    const selectedTag = ui.standupDraftTag || 'flag';
    const selectedDate = ui.standupDraftDate || todayISO;
    const isToday = selectedDate === todayISO;
    const isTomorrow = selectedDate === tomorrowISO;
    const submitLabel = isToday ? 'Add Flag' : isTomorrow ? 'Schedule · Tomorrow' : `Schedule · ${Utils.formatDayShort(selectedDate)}`;

    const renderRow = (item, isUpcoming) => {
      const tagMeta = STANDUP_TAGS[item.tag] || STANDUP_TAGS.flag;
      const person = item.reportId ? reportsById.get(item.reportId) : null;
      const isCarried = !item.done && item.targetDate && item.targetDate < todayISO;
      const wasScheduledToday = !item.done && item.targetDate === todayISO && item.createdAt && Utils.toISODate(item.createdAt) < todayISO;

      const dateBadge =
        isUpcoming && item.targetDate
          ? `<span class="tag tag-slate tag-mono">${ICONS.calendar}<span>${esc(Utils.formatStandupDayLabel(item.targetDate, todayISO))}</span></span>`
          : isCarried
          ? `<span class="tag tag-amber tag-mono">${ICONS.calendar}<span>${esc(Utils.formatStandupDayLabel(item.targetDate, todayISO))}</span></span>`
          : wasScheduledToday
          ? `<span class="tag tag-primary tag-mono">${ICONS.calendar}<span>Scheduled today</span></span>`
          : item.done && item.targetDate && item.targetDate !== todayISO
          ? `<span class="tag tag-mono">${ICONS.calendar}<span>${esc(Utils.formatDayShort(item.targetDate))}</span></span>`
          : '';

      const bodyHtml =
        ui.editingStandupId === item.id
          ? `<form data-form="edit-standup-inline" data-id="${esc(item.id)}" class="stack-sm">
              <input type="text" class="input" name="text" value="${esc(item.text)}" required placeholder="Topic title…" style="padding:6px 9px;font-size:13.5px;" autofocus />
              <textarea class="textarea" name="context" rows="3" placeholder="Optional context, talking points, ticket numbers, or links…" style="min-height:68px;padding:7px 9px;font-size:13px;">${esc(item.context || '')}</textarea>
              <div class="row-gap-sm">
                <input type="date" class="input inline-date-input" name="targetDate" value="${esc(item.targetDate || todayISO)}" aria-label="Standup date" />
                <button type="submit" class="btn btn-xs btn-primary">Save</button>
                <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-standup">Cancel</button>
              </div>
            </form>`
          : `<div class="row-title-line"><span class="row-title">${esc(item.text)}</span></div>
             ${item.context ? `<p class="row-context">${linkify(item.context)}</p>` : ''}`;

      return `
        <div class="list-row ${item.done ? 'is-done' : ''}" data-standup-id="${esc(item.id)}">
          ${checkBtn(item.done, 'toggle-standup-item', `data-id="${esc(item.id)}"`, item.done ? 'Mark as unraised' : 'Mark as raised')}
          <div class="row-body">
            ${bodyHtml}
            <div class="row-meta">
              ${dateBadge}
              <span class="${tagMeta.cls}">${tagMeta.label}</span>
              ${person ? `<button type="button" class="tag tag-outline" style="cursor:pointer;" data-action="open-report" data-report-id="${esc(person.id)}">${esc(person.name)}</button>` : '<span class="tag tag-outline">Whole Team</span>'}
              ${item.pinned && !item.done ? '<span class="tag tag-amber">Pinned</span>' : ''}
            </div>
          </div>
          <div class="row-actions">
            ${isUpcoming ? `<button type="button" class="btn btn-xs btn-secondary" data-action="move-standup-today" data-id="${esc(item.id)}" title="Bring up on today’s standup">Today</button>` : ''}
            ${!item.done ? iconBtn('pin-standup-item', item.id, ICONS.pin, item.pinned ? 'Unpin' : 'Pin to top', item.pinned ? 'is-active' : '') : ''}
            ${iconBtn('promote-standup-item', item.id, ICONS.arrowUpRight, 'Promote to 1:1 follow-up or team agenda')}
            ${iconBtn('edit-standup-item', item.id, ICONS.edit, 'Edit text or date')}
            ${iconBtn('delete-standup-item', item.id, ICONS.trash, 'Delete', 'is-danger')}
          </div>
        </div>`;
    };

    const historyHtml = state.standup.history.length
      ? `<section class="section-block">
          ${sectionHeader('<h2 class="section-title">Recent Standup History</h2>', state.standup.history.length, `<button type="button" class="btn btn-xs btn-ghost" data-action="toggle-standup-history">${ui.showStandupHistory ? 'Hide History' : 'Show History'}</button>`)}
          ${
            ui.showStandupHistory
              ? `<div class="archive-list">${state.standup.history
                  .slice(0, 10)
                  .map(
                    (e) => `
                    <div class="archive-card"><div style="padding:12px 16px;">
                      <div class="row-gap-sm" style="justify-content:space-between;">
                        <strong style="font-size:13.5px;">${esc(Utils.formatFullDate(e.date))}</strong>
                        <span class="tag tag-mono">${e.items.length} raised</span>
                      </div>
                      <ul class="archive-mini-list">${e.items
                        .map(
                          (it) =>
                            `<li><strong>[${esc((STANDUP_TAGS[it.tag] || STANDUP_TAGS.flag).label)}]</strong> ${esc(it.text)} <span class="muted">— ${esc(it.reportName || 'Whole Team')}</span>${
                              it.context ? `<div class="muted" style="font-size:12px;margin-top:2px;white-space:pre-wrap;">${linkify(it.context)}</div>` : ''
                            }</li>`
                        )
                        .join('')}</ul>
                    </div></div>`
                  )
                  .join('')}</div>`
              : ''
          }
        </section>`
      : '';

    return `
      ${renderDemoBanner(state)}
      ${pageHeader(
        `${esc(Utils.formatFullDate(today))} · W${wk.week}`,
        'Daily Standup',
        'Jot down blockers, announcements, and key callouts for today’s call—or schedule topics for a specific future standup day.',
        `<button id="standup-copy-btn" type="button" class="btn btn-secondary" data-action="copy-standup-brief">${ICONS.copy}<span>Copy Brief</span></button>
         <button id="standup-wrap-btn" type="button" class="btn btn-primary" data-action="wrap-standup" ${!done.length ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}><span>Wrap Up (${done.length})</span></button>`
      )}

      <form id="standup-composer-form" class="composer-card" data-form="add-standup" data-rendered-date="${todayISO}">
        <div class="composer-input-row">
          <input id="standup-quick-input" type="text" name="text" class="composer-input" placeholder="${esc(isToday ? 'Topic title for today’s standup…' : `Topic title for ${Utils.formatStandupDayLabel(selectedDate, todayISO)}’s standup…`)}" autocomplete="off" />
          <button id="standup-add-btn" type="submit" class="btn btn-primary btn-sm">${esc(submitLabel)}</button>
        </div>
        <textarea id="standup-context-input" name="context" class="composer-context-input" rows="2" placeholder="Optional context, talking points, ticket numbers, or links… (⌘+Enter to add)"></textarea>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Item type">
            ${Object.entries(STANDUP_TAGS)
              .map(([k, m]) => `<button type="button" class="pill-select tone-${k} ${selectedTag === k ? 'is-selected' : ''}" data-action="select-standup-tag" data-tag="${k}">${m.label}</button>`)
              .join('')}
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Target standup day">
              <button type="button" class="date-preset-btn ${isToday ? 'is-active' : ''}" data-action="select-standup-date" data-preset="today">Today</button>
              <button type="button" class="date-preset-btn ${isTomorrow ? 'is-active' : ''}" data-action="select-standup-date" data-preset="tomorrow">Tomorrow</button>
              <input id="standup-date-input" type="date" name="targetDate" class="compact-date-input ${!isToday && !isTomorrow ? 'is-custom' : ''}" value="${esc(selectedDate)}" data-action="change-standup-date" aria-label="Pick a specific standup day" title="Pick any specific standup day" />
            </div>
            <label for="standup-report-select" class="sr-only">Relates to</label>
            <select id="standup-report-select" name="reportId" class="compact-select" data-action="change-standup-report">
              ${selectOpts([['', 'Whole Team'], ...activeReports.map((r) => [r.id, r.name])], ui.standupDraftReport || '')}
            </select>
          </div>
        </div>
      </form>

      <section class="section-block">
        ${sectionHeader('<h2 class="section-title">To Flag Today</h2>', todayOpen.length, todayOpen.length ? `<span class="muted" style="font-size:12px;">Click ${ICONS.arrowUpRight} on any item to promote it to a 1:1 follow-up</span>` : '')}
        ${todayOpen.length ? `<div class="item-list">${todayOpen.map((it) => renderRow(it, false)).join('')}</div>` : emptyState('Today’s standup queue is clear', 'Jot down something for today or pick a future date above to queue a topic for a specific day’s call.')}
      </section>

      ${upcoming.length ? `<section class="section-block">${sectionHeader('<h2 class="section-title">Scheduled for Upcoming Standups</h2>', upcoming.length, '<span class="muted" style="font-size:12px;">Automatically moves into Today on the scheduled morning</span>')}<div class="item-list">${upcoming.map((it) => renderRow(it, true)).join('')}</div></section>` : ''}
      ${done.length ? `<section class="section-block">${sectionHeader('<h2 class="section-title">Raised on Call</h2>', done.length, '<button type="button" class="btn btn-xs btn-ghost" data-action="wrap-standup">Archive raised &amp; keep open</button>')}<div class="item-list">${done.map((it) => renderRow(it, false)).join('')}</div></section>` : ''}
      ${historyHtml}`;
  }

  // =========================================================================
  // VIEW 2: 1:1 AGENDA & CADENCE (WEEKLY / BIWEEKLY / UPCOMING)
  // =========================================================================

  function renderCadenceView(state, ui) {
    const Utils = window.Cadence.Utils;
    const wk = Utils.getISOWeekInfo(ui.cadenceWeekOffset ? Utils.addDays(new Date(), ui.cadenceWeekOffset * 7) : new Date());
    const filter = ui.cadenceFilter || 'all';

    const items = state.cadenceItems.filter((item) => {
      if (filter === 'archived') return item.archived || !item.active;
      if (item.archived || !item.active) return false;
      if (filter === 'team') return item.scope === 'team';
      return filter === 'all' || item.cadence === filter;
    });

    const renderCard = (item) => {
      const targets = Utils.getTargetReports(item, state.reports);
      const isDue = Utils.isCadenceDueInWeek(item, wk);
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META.checkin;
      let coveredCount = 0;
      const chipsHtml = targets
        .map((rep) => {
          const done = Boolean(state.cadenceCompletions[Utils.completionKey(item, rep.id, wk.key)]);
          if (done) coveredCount++;
          return `<button type="button" class="report-coverage-chip ${done ? 'is-covered' : ''}" data-action="toggle-cadence-completion" data-item-id="${esc(item.id)}" data-report-id="${esc(rep.id)}" data-week-key="${wk.key}" title="Toggle covered for ${esc(rep.name)}"><span class="chip-check">${done ? '✓' : ''}</span><span>${esc(rep.name.split(/\s+/)[0])}</span></button>`;
        })
        .join('');

      const cadenceLabel =
        item.cadence === 'weekly' ? 'Weekly' : item.cadence === 'biweekly' ? (isDue ? `Biweekly · Due W${wk.week}` : 'Biweekly · Off-week') : 'One-off Activity';

      return `
        <div class="list-row" style="flex-direction:column;gap:0;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;width:100%;">
            <div class="row-body">
              <div class="row-title-line"><span class="row-title">${esc(item.title)}</span></div>
              ${item.notes ? `<p class="row-note">${linkify(item.notes)}</p>` : ''}
              <div class="row-meta">
                <span class="tag ${item.cadence === 'biweekly' && !isDue ? 'tag-outline' : 'tag-primary'} tag-mono">${cadenceLabel}</span>
                <span class="${catMeta.cls}">${catMeta.label}</span>
                <button type="button" class="tag ${item.scope === 'team' ? 'tag-primary' : 'tag-slate'}" style="cursor:pointer;border:none;" data-action="quick-toggle-scope" data-id="${esc(item.id)}" title="Click to toggle Whole Team vs Selected Reports">${ICONS.users}<span>${item.scope === 'team' ? 'Whole Team' : `${targets.length} Report${targets.length === 1 ? '' : 's'}`}</span></button>
                ${item.dueDate ? `<span class="tag tag-amber tag-mono">Target ${Utils.formatShortDate(item.dueDate)}</span>` : ''}
                ${!item.active || item.archived ? '<span class="tag tag-outline">Paused</span>' : ''}
              </div>
            </div>
            <div class="row-actions" style="opacity:1;">
              ${targets.length && coveredCount === targets.length && item.cadence === 'once' && !item.archived ? `<button type="button" class="btn btn-xs btn-secondary" data-action="archive-cadence-item" data-id="${esc(item.id)}">Archive</button>` : ''}
              ${iconBtn('edit-cadence-item', item.id, ICONS.edit, 'Edit item')}
              ${iconBtn('delete-cadence-item', item.id, ICONS.trash, 'Delete item', 'is-danger')}
            </div>
          </div>
          ${
            !item.archived && item.active
              ? `<div class="coverage-row" style="width:100%;">
                  <div class="coverage-chips">${targets.length ? chipsHtml : '<span class="muted" style="font-size:12px;">Add direct reports in the sidebar to track coverage.</span>'}</div>
                  <span class="coverage-summary">${coveredCount}/${targets.length} covered${item.cadence === 'once' ? '' : ` · W${wk.week}`}</span>
                </div>`
              : ''
          }
        </div>`;
    };

    return `
      ${renderDemoBanner(state)}
      ${pageHeader(
        `Prepopulated 1:1 Playbook · W${wk.week}`,
        '1:1 Agenda &amp; Cadence',
        'Maintain standard check-ins like metrics, biweekly themes, and upcoming trainings. Anything toggled for the whole team auto-populates into every direct report’s 1:1.',
        `<button id="cadence-add-btn" type="button" class="btn btn-primary" data-action="open-cadence-modal">${ICONS.plus}<span>New Agenda Item</span></button>`
      )}
      <div class="filter-bar">
        ${segmentedTabs(
          [
            { id: 'all', label: 'All Active' },
            { id: 'weekly', label: 'Weekly' },
            { id: 'biweekly', label: 'Biweekly' },
            { id: 'once', label: 'Trainings & Activities' },
            { id: 'team', label: 'Whole Team' },
            { id: 'archived', label: 'Paused / Archived' }
          ],
          filter,
          'set-cadence-filter',
          'filter',
          'Filter cadence items',
          'tablist'
        )}
        ${segmentedTabs(
          [{ id: '0', label: 'This Week' }, { id: '1', label: 'Next Week' }],
          String(ui.cadenceWeekOffset || 0),
          'set-cadence-week',
          'offset',
          'Week preview'
        )}
      </div>
      ${items.length ? `<div class="item-list">${items.map(renderCard).join('')}</div>` : emptyState('No check-in items in this view', 'Prepopulate recurring metrics check-ins, biweekly coaching prompts, or upcoming trainings and toggle whether they apply to the whole team.', '<button type="button" class="btn btn-primary btn-sm" data-action="open-cadence-modal">Add Agenda Item</button>')}`;
  }

  // =========================================================================
  // VIEW 3: FOLLOW-UPS RADAR
  // =========================================================================

  function renderFollowUpRow(fu, report, ui, showReportName) {
    const Utils = window.Cadence.Utils;
    const ageWeeks = Utils.getAgeWeeks(fu.originDate);
    const priorWeek = Utils.isFromPriorWeek(fu.originDate);
    const reportFirst = report ? report.name.split(/\s+/)[0] : 'Report';
    const ownerLabel = fu.owner === 'me' ? 'Owner: Me' : fu.owner === 'both' ? 'Shared' : `Owner: ${reportFirst}`;
    const ownerCls = fu.owner === 'me' ? 'tag-slate' : fu.owner === 'both' ? 'tag-primary' : 'tag-outline';
    const isEditing = ui.editingFollowUpNoteId === fu.id;

    return `
      <div class="list-row ${fu.done ? 'is-done' : ''}" data-followup-id="${esc(fu.id)}">
        ${checkBtn(fu.done, 'toggle-followup', `data-id="${esc(fu.id)}"`, fu.done ? 'Reopen follow-up' : 'Complete follow-up')}
        <div class="row-body">
          <div class="row-title-line"><span class="row-title">${esc(fu.text)}</span></div>
          ${fu.note && !isEditing ? `<p class="row-note">${linkify(fu.note)}</p>` : ''}
          ${
            isEditing
              ? `<form data-form="save-followup-note" data-id="${esc(fu.id)}" class="stack-sm" style="margin-top:6px;">
                  <input type="text" class="input" name="text" value="${esc(fu.text)}" placeholder="Follow-up action item…" style="padding:6px 9px;font-size:13px;" autofocus />
                  <div class="row-gap-sm">
                    <input type="text" class="input" name="note" value="${esc(fu.note || '')}" placeholder="Optional status note or context…" style="flex:1;padding:6px 9px;font-size:12.5px;" />
                    <button type="submit" class="btn btn-xs btn-primary">Save</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-followup-note">Cancel</button>
                  </div>
                </form>`
              : ''
          }
          <div class="row-meta">
            ${showReportName && report ? `<button type="button" class="tag tag-outline" style="cursor:pointer;" data-action="open-report" data-report-id="${esc(report.id)}">${esc(report.name)}</button>` : ''}
            <button type="button" class="tag ${ownerCls}" style="cursor:pointer;border:none;" data-action="cycle-followup-owner" data-id="${esc(fu.id)}" title="Click to switch owner (Me / Report / Shared)">${esc(ownerLabel)}</button>
            <span class="tag ${priorWeek && !fu.done ? (ageWeeks >= 2 ? 'tag-danger' : 'tag-amber') : ''} tag-mono">From ${Utils.formatShortDate(fu.originDate)} · ${Utils.weeksAgoLabel(fu.originDate)}</span>
            ${fu.source === 'gemini' ? `<span class="tag tag-primary">${ICONS.spark}<span>Gemini</span></span>` : fu.source === 'standup' ? '<span class="tag">From Standup</span>' : ''}
            ${fu.dueHint ? `<span class="tag tag-outline">${esc(fu.dueHint)}</span>` : ''}
            ${fu.flagged && !fu.done ? '<span class="tag tag-danger">Priority</span>' : ''}
          </div>
        </div>
        <div class="row-actions">
          ${!fu.done ? iconBtn('flag-followup', fu.id, ICONS.flag, fu.flagged ? 'Remove priority flag' : 'Flag priority', fu.flagged ? 'is-active' : '') : ''}
          ${iconBtn('edit-followup-note', fu.id, ICONS.note, 'Add or edit status note')}
          ${iconBtn('delete-followup', fu.id, ICONS.trash, 'Delete follow-up', 'is-danger')}
        </div>
      </div>`;
  }

  function renderFollowUpsView(state, ui) {
    const Utils = window.Cadence.Utils;
    const filter = ui.followUpFilter || 'open';
    const personFilter = ui.followUpReportFilter || 'all';
    const activeReports = state.reports.filter((r) => !r.archived);
    const activeIds = new Set(activeReports.map((r) => r.id));
    const reportsById = new Map(state.reports.map((r) => [r.id, r]));

    const filtered = state.followUps
      .filter((fu) => {
        if (!activeIds.has(fu.reportId)) return false;
        if (personFilter !== 'all' && fu.reportId !== personFilter) return false;
        if (filter === 'done') return fu.done;
        if (fu.done) return false;
        if (filter === 'prior') return Utils.isFromPriorWeek(fu.originDate);
        if (filter === 'me') return fu.owner === 'me' || fu.owner === 'both';
        if (filter === 'report') return fu.owner === 'report' || fu.owner === 'both';
        if (filter === 'flagged') return fu.flagged;
        return true;
      })
      .sort((a, b) => Number(b.flagged) - Number(a.flagged) || (a.originDate || '').localeCompare(b.originDate || ''));

    const grouped = new Map();
    filtered.forEach((fu) => {
      if (!grouped.has(fu.reportId)) grouped.set(fu.reportId, []);
      grouped.get(fu.reportId).push(fu);
    });

    const groupsHtml = Array.from(grouped.entries())
      .map(([rid, list]) => {
        const rep = reportsById.get(rid);
        return `
          <section class="section-block">
            ${sectionHeader(`${rep ? avatarHtml(rep, 'avatar-sm') : ''}<h2 class="section-title">${esc(rep ? rep.name : 'Unassigned')}</h2>`, list.length, rep ? `<button type="button" class="btn btn-xs btn-ghost" data-action="open-report" data-report-id="${esc(rep.id)}">Open 1:1 Workspace →</button>` : '')}
            <div class="item-list">${list.map((fu) => renderFollowUpRow(fu, rep, ui, false)).join('')}</div>
          </section>`;
      })
      .join('');

    return `
      ${renderDemoBanner(state)}
      ${pageHeader(
        'Cross-Team Accountability',
        'Follow-ups Radar',
        'Track open commitments from prior weeks’ Gemini 1:1 summaries across your entire team so nothing slips between meetings.',
        `<button id="radar-import-gemini-btn" type="button" class="btn btn-primary" data-action="open-gemini-modal">${ICONS.spark}<span>Import Gemini Summary</span></button>`
      )}
      <div class="filter-bar">
        ${segmentedTabs(
          [
            { id: 'open', label: 'All Open' },
            { id: 'prior', label: 'Prior Weeks' },
            { id: 'me', label: 'My Commitments' },
            { id: 'report', label: 'Waiting on Report' },
            { id: 'flagged', label: 'Priority' },
            { id: 'done', label: 'Completed' }
          ],
          filter,
          'set-followup-filter',
          'filter',
          null,
          'tablist'
        )}
        <select class="compact-select" data-action="set-followup-report-filter" aria-label="Filter by direct report">
          ${selectOpts([['all', 'All Direct Reports'], ...activeReports.map((r) => [r.id, r.name])], personFilter)}
        </select>
      </div>
      ${filtered.length ? groupsHtml : emptyState('No follow-ups match this filter', 'Paste a Gemini post-meeting summary after your next 1:1 to automatically populate checkable follow-ups here.', '<button type="button" class="btn btn-primary btn-sm" data-action="open-gemini-modal">Import Gemini 1:1 Notes</button>')}`;
  }

  // =========================================================================
  // VIEW 4: INDIVIDUAL DIRECT REPORT 1:1 WORKSPACE
  // =========================================================================

  function renderReportView(state, ui) {
    const Utils = window.Cadence.Utils;
    const report = state.reports.find((r) => r.id === ui.reportId);
    if (!report) {
      return emptyState('Select a direct report', 'Choose someone from the Direct Reports list or add a new team member to open their 1:1 workspace.', '<button type="button" class="btn btn-primary btn-sm" data-action="open-report-modal">Add Direct Report</button>');
    }

    const wk = Utils.getISOWeekInfo(new Date());
    const reportFirst = report.name.split(/\s+/)[0];
    const allFus = state.followUps.filter((f) => f.reportId === report.id);
    const openFus = allFus
      .filter((f) => !f.done)
      .sort((a, b) => {
        const pDiff = Number(Utils.isFromPriorWeek(b.originDate)) - Number(Utils.isFromPriorWeek(a.originDate));
        return pDiff || Number(b.flagged) - Number(a.flagged) || (a.originDate || '').localeCompare(b.originDate || '');
      });
    const priorWeekCount = openFus.filter((f) => Utils.isFromPriorWeek(f.originDate)).length;
    const doneFus = allFus.filter((f) => f.done).slice(0, 10);

    const applicable = state.cadenceItems.filter((item) => !item.archived && item.active && (item.scope === 'team' || (item.targetReportIds || []).includes(report.id)));
    const dueNow = applicable.filter((item) => Utils.isCadenceDueInWeek(item, wk));
    const offCycle = applicable.filter((item) => !Utils.isCadenceDueInWeek(item, wk));
    const meetings = state.meetings.filter((m) => m.reportId === report.id).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const draftOwner = ui.quickFollowUpOwner || 'report';

    const renderCadenceRow = (item, isOff) => {
      const checked = Boolean(state.cadenceCompletions[Utils.completionKey(item, report.id, wk.key)]);
      const catMeta = CATEGORY_META[item.category] || CATEGORY_META.checkin;
      const badge = item.cadence === 'weekly' ? 'Weekly' : item.cadence === 'biweekly' ? (isOff ? 'Biweekly · Next Week' : 'Biweekly') : 'Upcoming Activity';
      return `
        <div class="list-row ${checked ? 'is-done' : ''}">
          ${checkBtn(checked, 'toggle-cadence-completion', `data-item-id="${esc(item.id)}" data-report-id="${esc(report.id)}" data-week-key="${wk.key}"`, 'Toggle agenda item')}
          <div class="row-body">
            <div class="row-title-line"><span class="row-title">${esc(item.title)}</span></div>
            ${item.notes ? `<p class="row-note">${linkify(item.notes)}</p>` : ''}
            <div class="row-meta">
              <span class="tag ${isOff ? 'tag-outline' : 'tag-primary'} tag-mono">${badge}</span>
              <span class="${catMeta.cls}">${catMeta.label}</span>
              <span class="tag tag-outline">${item.scope === 'team' ? 'Whole Team' : 'Individual'}</span>
              ${item.dueDate ? `<span class="tag tag-amber tag-mono">Due ${Utils.formatShortDate(item.dueDate)}</span>` : ''}
            </div>
          </div>
        </div>`;
    };

    const renderMeetingCard = (mtg) => {
      const expanded = Boolean(ui.expandedMeetingIds && ui.expandedMeetingIds.has(mtg.id));
      const linked = (mtg.createdFollowUpIds || []).map((id) => state.followUps.find((f) => f.id === id)).filter(Boolean);
      const subHead = (txt, mb) => `<div style="font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink-muted);margin-bottom:${mb}px;">${txt}</div>`;
      return `
        <div class="archive-card">
          <button type="button" class="archive-summary-toggle" data-action="toggle-meeting-expand" data-id="${esc(mtg.id)}" aria-expanded="${expanded}">
            <div>
              <div class="row-gap-sm">
                <strong style="font-size:14px;">${esc(Utils.formatFullDate(mtg.date))}</strong>
                ${mtg.source === 'gemini' ? `<span class="tag tag-primary">${ICONS.spark}<span>Gemini Summary</span></span>` : '<span class="tag">1:1 Snapshot</span>'}
                <span class="tag tag-mono">${linked.length} action${linked.length === 1 ? '' : 's'}</span>
              </div>
              ${mtg.summary ? `<p class="row-note" style="margin-top:4px;">${esc(mtg.summary.length > 140 && !expanded ? mtg.summary.slice(0, 140) + '…' : mtg.summary)}</p>` : ''}
            </div>
            <span style="transform:${expanded ? 'rotate(180deg)' : 'none'};transition:transform 160ms ease;color:var(--ink-muted);">${ICONS.chevron}</span>
          </button>
          ${
            expanded
              ? `<div class="archive-body">
                  ${mtg.coveredCadenceTitles?.length ? `<div style="margin-top:12px;">${subHead('Agenda Items Covered', 6)}<div class="row-gap-sm">${mtg.coveredCadenceTitles.map((t) => `<span class="tag tag-primary">✓ ${esc(t)}</span>`).join('')}</div></div>` : ''}
                  ${linked.length ? `<div style="margin-top:12px;">${subHead('Action Items Created', 4)}<ul class="archive-mini-list">${linked.map((it) => `<li style="${it.done ? 'text-decoration:line-through;opacity:0.65;' : ''}"><strong>${it.done ? '✓' : '○'}</strong> ${esc(it.text)}</li>`).join('')}</ul></div>` : ''}
                  ${mtg.rawNotes ? `<details style="margin-top:12px;"><summary style="cursor:pointer;font-size:12px;font-weight:500;color:var(--ink-secondary);">View pasted Gemini notes</summary><div class="archive-text">${linkify(mtg.rawNotes)}</div></details>` : ''}
                  <div style="margin-top:12px;display:flex;justify-content:flex-end;"><button type="button" class="btn btn-xs btn-ghost" style="color:var(--accent-danger-ink);" data-action="delete-meeting" data-id="${esc(mtg.id)}">Remove Entry</button></div>
                </div>`
              : ''
          }
        </div>`;
    };

    return `
      ${renderDemoBanner(state)}
      <header class="report-hero">
        <div class="report-hero-identity">
          ${avatarHtml(report, 'avatar-lg')}
          <div>
            <h1 class="page-title" style="font-size:22px;">${esc(report.name)}</h1>
            <div class="report-hero-meta">
              ${report.role ? `<span>${esc(report.role)}</span><span>·</span>` : ''}
              <span class="tag tag-mono">${report.cadence === 'biweekly' ? 'Biweekly 1:1' : 'Weekly 1:1'}${report.meetingDay ? ` · ${esc(report.meetingDay)}s` : ''}</span>
              ${report.notes ? `<span class="muted">${esc(report.notes)}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="page-actions">
          <button id="report-import-gemini-btn" type="button" class="btn btn-primary" data-action="open-gemini-modal" data-report-id="${esc(report.id)}">${ICONS.spark}<span>Import Gemini Summary</span></button>
          <button id="report-export-doc-btn" type="button" class="btn btn-secondary" data-action="open-export-doc-modal" data-report-id="${esc(report.id)}">${ICONS.fileText}<span>Export 1:1 Doc</span></button>
          <button type="button" class="btn btn-secondary" data-action="log-report-session" data-report-id="${esc(report.id)}"><span>Log 1:1 Snapshot</span></button>
          <button type="button" class="icon-btn" data-action="edit-report-modal" data-report-id="${esc(report.id)}" title="Edit direct report">${ICONS.edit}</button>
        </div>
      </header>

      <section class="section-block">
        ${sectionHeader('<h2 class="section-title">Follow-ups from Prior Weeks</h2>', openFus.length, doneFus.length ? `<button type="button" class="btn btn-xs btn-ghost" data-action="toggle-report-completed">${ui.showReportCompleted ? 'Hide' : 'Show'} ${doneFus.length} completed</button>` : '')}
        ${priorWeekCount ? `<div class="carryover-banner"><div><strong>${priorWeekCount} carried-over item${priorWeekCount === 1 ? '' : 's'}</strong> from previous 1:1 meetings — review at the start of your conversation.</div></div>` : ''}
        <form class="composer-card" data-form="add-quick-followup" data-report-id="${esc(report.id)}" style="margin-bottom:14px;padding:11px 14px;">
          <div class="composer-input-row">
            <input id="quick-followup-input" type="text" name="text" class="composer-input" style="font-size:14px;" placeholder="Add a follow-up item for ${esc(reportFirst)}…" autocomplete="off" />
            <div class="composer-controls">
              ${[['report', reportFirst], ['me', 'Me'], ['both', 'Shared']]
                .map(([v, l]) => `<button type="button" class="pill-select ${draftOwner === v ? 'is-selected' : ''}" data-action="set-quick-owner" data-owner="${v}">${esc(l)}</button>`)
                .join('')}
            </div>
            <button type="submit" class="btn btn-secondary btn-sm">Add</button>
          </div>
        </form>
        ${openFus.length ? `<div class="item-list">${openFus.map((fu) => renderFollowUpRow(fu, report, ui, false)).join('')}</div>` : emptyState(`No open follow-ups for ${esc(reportFirst)}`, 'After your next 1:1, click “Import Gemini Summary” to automatically parse next steps into this queue.', null, '26px 20px')}
        ${ui.showReportCompleted && doneFus.length ? `<div style="margin-top:12px;"><div class="item-list">${doneFus.map((fu) => renderFollowUpRow(fu, report, ui, false)).join('')}</div></div>` : ''}
      </section>

      <section class="section-block">
        ${sectionHeader(`<h2 class="section-title">1:1 Agenda &amp; Standing Check-ins (W${wk.week})</h2>`, dueNow.length, `<button type="button" class="btn btn-xs btn-ghost" data-action="open-cadence-modal" data-report-id="${esc(report.id)}">${ICONS.plus}<span>Add Check-in / Activity</span></button>`)}
        ${dueNow.length ? `<div class="item-list">${dueNow.map((it) => renderCadenceRow(it, false)).join('')}</div>` : emptyState('No agenda items due this week', 'Add weekly metrics, biweekly themes, or whole-team trainings in 1:1 Agenda & Cadence.', null, '24px 20px')}
        ${offCycle.length ? `<details style="margin-top:10px;"><summary style="cursor:pointer;font-size:12.5px;color:var(--ink-muted);padding:4px 2px;">${offCycle.length} biweekly item${offCycle.length === 1 ? '' : 's'} scheduled for next week (expand to cover early)</summary><div class="item-list" style="margin-top:8px;">${offCycle.map((it) => renderCadenceRow(it, true)).join('')}</div></details>` : ''}
      </section>

      <section class="section-block">
        ${sectionHeader('<h2 class="section-title">Past 1:1 Notes &amp; Gemini Archive</h2>', meetings.length)}
        ${meetings.length ? `<div class="archive-list">${meetings.map(renderMeetingCard).join('')}</div>` : emptyState('No past 1:1 records yet', `Import a Gemini summary or click “Log 1:1 Snapshot” to keep a searchable weekly history for ${esc(reportFirst)}.`, null, '24px 20px')}
      </section>`;
  }

  // =========================================================================
  // VIEW 5: PERSONAL WORK REMINDERS
  // =========================================================================

  function renderRemindersView(state, ui) {
    const Utils = window.Cadence.Utils;
    const today = new Date();
    const todayISO = Utils.toISODate(today);
    const nextWeekISO = Utils.toISODate(Utils.addDays(today, 7));
    const all = Array.isArray(state.reminders) ? state.reminders : [];
    const filter = ui.reminderFilter || 'open';
    const selPrio = ui.reminderDraftPriority || 'normal';
    const selCat = ui.reminderDraftCategory || 'general';
    const selDue = ui.reminderDraftDue || '';
    const prioRank = { high: 0, normal: 1, low: 2 };

    const filtered = all
      .filter((r) => {
        if (filter === 'done') return r.done;
        if (r.done) return false;
        if (filter === 'high') return r.priority === 'high';
        if (filter === 'dated') return Boolean(r.dueDate);
        if (filter === 'undated') return !r.dueDate;
        return true;
      })
      .sort((a, b) => {
        if (filter === 'done') return (b.doneAt || b.createdAt || '').localeCompare(a.doneAt || a.createdAt || '');
        const rankDue = (r) => (r.dueDate && r.dueDate < todayISO ? 0 : r.dueDate === todayISO ? 1 : 2);
        return (
          rankDue(a) - rankDue(b) ||
          (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1) ||
          (a.dueDate && b.dueDate ? a.dueDate.localeCompare(b.dueDate) : a.dueDate ? -1 : b.dueDate ? 1 : 0) ||
          (b.createdAt || '').localeCompare(a.createdAt || '')
        );
      });

    const completedCount = all.filter((r) => r.done).length;
    const openCount = all.length - completedCount;

    const renderRow = (rem) => {
      const catMeta = REMINDER_CATEGORIES[rem.category] || REMINDER_CATEGORIES.general;
      const dueBadge = !rem.dueDate
        ? ''
        : !rem.done && rem.dueDate < todayISO
        ? `<span class="tag tag-danger tag-mono">${ICONS.calendar}<span>Overdue · ${esc(Utils.formatDayShort(rem.dueDate))}</span></span>`
        : !rem.done && rem.dueDate === todayISO
        ? `<span class="tag tag-amber tag-mono">${ICONS.calendar}<span>Due Today</span></span>`
        : `<span class="tag tag-slate tag-mono">${ICONS.calendar}<span>Due ${esc(Utils.formatDayShort(rem.dueDate))}</span></span>`;

      const bodyHtml =
        ui.editingReminderId === rem.id
          ? `<form data-form="edit-reminder-inline" data-id="${esc(rem.id)}" class="stack-sm">
              <input type="text" class="input" name="text" value="${esc(rem.text)}" required placeholder="Reminder title…" style="padding:6px 9px;font-size:13.5px;" autofocus />
              <input type="text" class="input" name="notes" value="${esc(rem.notes || '')}" placeholder="Optional details, links, or context…" style="padding:6px 9px;font-size:12.5px;" />
              <div class="row-gap-sm">
                <select name="priority" class="compact-select" aria-label="Priority">${selectOpts([['high', 'High Priority'], ['normal', 'Normal'], ['low', 'Low Priority']], rem.priority === 'high' || rem.priority === 'low' ? rem.priority : 'normal')}</select>
                <select name="category" class="compact-select" aria-label="Category">${catOpts(REMINDER_CATEGORIES, rem.category || 'general')}</select>
                <input type="date" class="input inline-date-input" name="dueDate" value="${esc(rem.dueDate || '')}" aria-label="Optional due date" />
                <button type="submit" class="btn btn-xs btn-primary">Save</button>
                <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-reminder">Cancel</button>
              </div>
            </form>`
          : `<div class="row-title-line"><span class="row-title">${esc(rem.text)}</span></div>
             ${rem.notes ? `<p class="row-note">${linkify(rem.notes)}</p>` : ''}`;

      return `
        <div class="list-row ${rem.done ? 'is-done' : ''}" data-reminder-id="${esc(rem.id)}">
          ${checkBtn(rem.done, 'toggle-reminder', `data-id="${esc(rem.id)}"`, rem.done ? 'Reopen reminder' : 'Mark reminder complete')}
          <div class="row-body">
            ${bodyHtml}
            <div class="row-meta">
              ${rem.priority === 'high' && !rem.done ? '<span class="tag tag-danger">High Priority</span>' : ''}
              ${rem.priority === 'low' && !rem.done ? '<span class="tag tag-outline">Low</span>' : ''}
              ${dueBadge}
              <span class="${catMeta.cls}">${catMeta.label}</span>
            </div>
          </div>
          <div class="row-actions">
            ${!rem.done ? iconBtn('toggle-reminder-priority', rem.id, ICONS.flag, rem.priority === 'high' ? 'Set normal priority' : 'Mark high priority', rem.priority === 'high' ? 'is-active' : '') : ''}
            ${iconBtn('edit-reminder', rem.id, ICONS.edit, 'Edit reminder, notes, or due date')}
            ${iconBtn('delete-reminder', rem.id, ICONS.trash, 'Delete reminder', 'is-danger')}
          </div>
        </div>`;
    };

    return `
      ${renderDemoBanner(state)}
      ${pageHeader(
        'Personal Work Queue',
        'Personal Reminders',
        'Capture work tasks, approvals, and prep items that aren’t tied to daily standup or 1:1 cadences.',
        `<button id="reminders-copy-btn" type="button" class="btn btn-secondary" data-action="copy-reminders" ${!openCount ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}>${ICONS.copy}<span>Copy Open List</span></button>
         ${completedCount ? `<button type="button" class="btn btn-ghost" data-action="clear-completed-reminders">Clear Completed (${completedCount})</button>` : ''}`
      )}
      <form id="reminder-composer-form" class="composer-card" data-form="add-reminder">
        <div class="composer-input-row">
          <input id="reminder-quick-input" type="text" name="text" class="composer-input" placeholder="Add a personal work reminder (e.g. submit Q4 budget reforecast)…" autocomplete="off" />
          <button id="reminder-add-btn" type="submit" class="btn btn-primary btn-sm">Add Reminder</button>
        </div>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Priority">
            ${[['normal', 'Normal', ''], ['high', 'High Priority', 'tone-blocker'], ['low', 'Low', '']]
              .map(([v, l, cls]) => `<button type="button" class="pill-select ${cls} ${selPrio === v ? 'is-selected' : ''}" data-action="select-reminder-priority" data-priority="${v}">${l}</button>`)
              .join('')}
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Optional due date">
              <button type="button" class="date-preset-btn ${!selDue ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="none">No Date</button>
              <button type="button" class="date-preset-btn ${selDue === todayISO ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="today">Today</button>
              <button type="button" class="date-preset-btn ${selDue === nextWeekISO ? 'is-active' : ''}" data-action="select-reminder-due" data-preset="next-week">Next Wk</button>
              <input id="reminder-date-input" type="date" name="dueDate" class="compact-date-input ${selDue && selDue !== todayISO && selDue !== nextWeekISO ? 'is-custom' : ''}" value="${esc(selDue)}" data-action="change-reminder-due" aria-label="Optional due date" title="Optional target due date" />
            </div>
            <label for="reminder-category-select" class="sr-only">Category</label>
            <select id="reminder-category-select" name="category" class="compact-select" data-action="change-reminder-category">${catOpts(REMINDER_CATEGORIES, selCat)}</select>
          </div>
        </div>
      </form>
      <div class="filter-bar">
        ${segmentedTabs(
          [
            { id: 'open', label: 'Open' },
            { id: 'high', label: 'High Priority' },
            { id: 'dated', label: 'With Deadline' },
            { id: 'undated', label: 'Anytime' },
            { id: 'done', label: `Completed (${completedCount})` }
          ],
          filter,
          'set-reminder-filter',
          'filter',
          'Filter personal reminders',
          'tablist'
        )}
      </div>
      ${filtered.length ? `<div class="item-list">${filtered.map(renderRow).join('')}</div>` : emptyState(filter === 'done' ? 'No completed reminders yet' : 'No personal reminders in this view', filter === 'done' ? 'Check off work reminders as you wrap them up to track your progress here.' : 'Jot down approvals, reviews, docs, or anything else on your plate above—with or without a deadline.')}`;
  }

  // =========================================================================
  // VIEW 6: MANAGER 1:1 & SKIP-LEVEL (UPWARD TOPICS)
  // =========================================================================

  function renderUpwardView(state, ui) {
    const Utils = window.Cadence.Utils;
    const up = state.upward || {};
    const items = Array.isArray(up.items) ? up.items : [];
    const history = Array.isArray(up.history) ? up.history : [];
    const activeTab = ui.upwardTab || 'all';
    const draftAudience = activeTab === 'manager' || activeTab === 'skip' ? activeTab : ui.upwardDraftAudience || 'manager';
    const draftCategory = ui.upwardDraftCategory || 'decision';
    const draftPriority = Boolean(ui.upwardDraftPriority);
    const mgr = up.managerName || 'My Manager';
    const dir = up.directorName || 'My Director';
    const matches = (it) => activeTab === 'all' || it.audience === activeTab;

    const openItems = items
      .filter((i) => !i.done && matches(i))
      .sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || (b.createdAt || '').localeCompare(a.createdAt || ''));
    const doneItems = items.filter((i) => i.done && matches(i));
    const filteredHistory = history.filter(matches);
    const mgrOpen = items.filter((i) => !i.done && i.audience === 'manager').length;
    const skipOpen = items.filter((i) => !i.done && i.audience === 'skip').length;

    const renderRow = (item) => {
      const catMeta = UPWARD_CATEGORIES[item.category] || UPWARD_CATEGORIES.discussion;
      const isSkip = item.audience === 'skip';
      const bodyHtml =
        ui.editingUpwardId === item.id
          ? `<form data-form="edit-upward-inline" data-id="${esc(item.id)}" class="stack-sm">
              <input type="text" class="input" name="text" value="${esc(item.text)}" required placeholder="Topic to discuss…" style="padding:6px 9px;font-size:13.5px;" autofocus />
              <input type="text" class="input" name="notes" value="${esc(item.notes || '')}" placeholder="Talking points, context, or desired outcome…" style="padding:6px 9px;font-size:12.5px;" />
              <div class="row-gap-sm">
                <select name="audience" class="compact-select" aria-label="Audience">${selectOpts([['manager', `Manager 1:1 (${mgr})`], ['skip', `Skip-Level (${dir})`]], isSkip ? 'skip' : 'manager')}</select>
                <select name="category" class="compact-select" aria-label="Topic category">${catOpts(UPWARD_CATEGORIES, item.category || 'discussion')}</select>
                <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--ink-secondary);cursor:pointer;"><input type="checkbox" name="priority" ${item.priority ? 'checked' : ''} /><span>Priority</span></label>
                <button type="submit" class="btn btn-xs btn-primary">Save</button>
                <button type="button" class="btn btn-xs btn-ghost" data-action="cancel-edit-upward">Cancel</button>
              </div>
            </form>`
          : `<div class="row-title-line"><span class="row-title">${esc(item.text)}</span></div>
             ${item.notes ? `<p class="row-note">${linkify(item.notes)}</p>` : ''}`;

      return `
        <div class="list-row ${item.done ? 'is-done' : ''}" data-upward-id="${esc(item.id)}">
          ${checkBtn(item.done, 'toggle-upward-item', `data-id="${esc(item.id)}"`, item.done ? 'Mark as undiscussed' : 'Mark as discussed')}
          <div class="row-body">
            ${bodyHtml}
            <div class="row-meta">
              <span class="tag ${isSkip ? 'tag-slate' : 'tag-primary'}">${esc(isSkip ? `Skip-Level · ${dir}` : `1:1 · ${mgr}`)}</span>
              <span class="${catMeta.cls}">${catMeta.label}</span>
              ${item.priority && !item.done ? '<span class="tag tag-danger">Priority</span>' : ''}
              ${item.createdAt ? `<span class="tag tag-mono">Added ${Utils.formatShortDate(Utils.toISODate(item.createdAt))}</span>` : ''}
            </div>
          </div>
          <div class="row-actions">
            ${!item.done ? iconBtn('flag-upward-item', item.id, ICONS.flag, item.priority ? 'Remove priority' : 'Flag priority', item.priority ? 'is-active' : '') : ''}
            ${iconBtn('swap-upward-audience', item.id, ICONS.swap, isSkip ? `Move to Manager 1:1 (${mgr})` : `Move to Skip-Level (${dir})`)}
            ${iconBtn('edit-upward-item', item.id, ICONS.edit, 'Edit topic or talking points')}
            ${iconBtn('delete-upward-item', item.id, ICONS.trash, 'Delete topic', 'is-danger')}
          </div>
        </div>`;
    };

    const historyHtml = filteredHistory.length
      ? `<section class="section-block">
          ${sectionHeader('<h2 class="section-title">Past Manager &amp; Skip-Level Notes</h2>', filteredHistory.length, `<button type="button" class="btn btn-xs btn-ghost" data-action="toggle-upward-history">${ui.showUpwardHistory ? 'Hide History' : 'Show History'}</button>`)}
          ${
            ui.showUpwardHistory
              ? `<div class="archive-list">${filteredHistory
                  .slice(0, 12)
                  .map(
                    (e) => `
                    <div class="archive-card"><div style="padding:12px 16px;">
                      <div class="row-gap-sm" style="justify-content:space-between;">
                        <div class="row-gap-sm">
                          <strong style="font-size:13.5px;">${esc(Utils.formatFullDate(e.date))}</strong>
                          <span class="tag ${e.audience === 'skip' ? 'tag-slate' : 'tag-primary'}">${e.audience === 'skip' ? 'Skip-Level' : 'Manager 1:1'} · ${esc(e.audienceLabel || (e.audience === 'skip' ? dir : mgr))}</span>
                        </div>
                        <span class="tag tag-mono">${e.items.length} discussed</span>
                      </div>
                      <ul class="archive-mini-list">${e.items.map((it) => `<li><strong>[${esc((UPWARD_CATEGORIES[it.category] || UPWARD_CATEGORIES.discussion).label)}]</strong> ${esc(it.text)}${it.notes ? ` <span class="muted">— ${esc(it.notes)}</span>` : ''}</li>`).join('')}</ul>
                    </div></div>`
                  )
                  .join('')}</div>`
              : ''
          }
        </section>`
      : '';

    const toneCls = (k) => (k === 'blocker' ? 'tone-blocker' : k === 'decision' ? 'tone-question' : k === 'win' || k === 'career' ? 'tone-announcement' : '');

    return `
      ${renderDemoBanner(state)}
      ${pageHeader(
        `Upward 1:1 Prep · ${esc(mgr)} (${esc(up.managerCadence || 'Weekly')}) &amp; ${esc(dir)} (${esc(up.directorCadence || 'Monthly')})`,
        'Manager &amp; Skip-Level',
        'Log decisions needed, escalations, team wins, and strategic questions to bring to your own 1:1s with your manager and skip-levels with your director.',
        `<button type="button" class="btn btn-ghost" data-action="open-upward-settings">${ICONS.edit}<span>Names &amp; Cadence</span></button>
         <button id="upward-export-doc-btn" type="button" class="btn btn-secondary" data-action="open-export-upward-modal">${ICONS.fileText}<span>Export 1:1 Doc</span></button>
         <button id="upward-wrap-btn" type="button" class="btn btn-primary" data-action="wrap-upward" ${!doneItems.length ? 'disabled style="opacity:0.55;cursor:not-allowed;"' : ''}><span>Log Discussed (${doneItems.length})</span></button>`
      )}
      <div class="filter-bar">
        ${segmentedTabs(
          [
            { id: 'all', label: `All Upward (${mgrOpen + skipOpen})` },
            { id: 'manager', label: `Manager 1:1 · ${esc(mgr)} (${mgrOpen})` },
            { id: 'skip', label: `Skip-Level · ${esc(dir)} (${skipOpen})` }
          ],
          activeTab,
          'set-upward-tab',
          'tab',
          'Filter upward 1:1 audience',
          'tablist'
        )}
      </div>
      <form id="upward-composer-form" class="composer-card" data-form="add-upward">
        <div class="composer-input-row">
          <input id="upward-quick-input" type="text" name="text" class="composer-input" placeholder="${esc(draftAudience === 'skip' ? `Jot down a skip-level topic to discuss with ${dir}…` : `Jot down a 1:1 topic to discuss with ${mgr}…`)}" autocomplete="off" />
          <button id="upward-add-btn" type="submit" class="btn btn-primary btn-sm">Add Topic</button>
        </div>
        <div class="composer-toolbar">
          <div class="composer-controls" role="group" aria-label="Topic category">
            ${Object.entries(UPWARD_CATEGORIES)
              .map(([k, m]) => `<button type="button" class="pill-select ${toneCls(k)} ${draftCategory === k ? 'is-selected' : ''}" data-action="select-upward-category" data-category="${k}">${m.label}</button>`)
              .join('')}
          </div>
          <div class="composer-controls">
            <div class="date-picker-group" role="group" aria-label="Meeting audience">
              <button type="button" class="date-preset-btn ${draftAudience === 'manager' ? 'is-active' : ''}" data-action="select-upward-audience" data-audience="manager">Manager 1:1</button>
              <button type="button" class="date-preset-btn ${draftAudience === 'skip' ? 'is-active' : ''}" data-action="select-upward-audience" data-audience="skip">Skip-Level</button>
            </div>
            <button type="button" class="pill-select tone-blocker ${draftPriority ? 'is-selected' : ''}" data-action="toggle-upward-draft-priority">${draftPriority ? '★ Priority' : 'Priority'}</button>
          </div>
        </div>
      </form>
      <section class="section-block">
        ${sectionHeader(`<h2 class="section-title">${activeTab === 'manager' ? `To Discuss with ${esc(mgr)}` : activeTab === 'skip' ? `To Discuss with ${esc(dir)}` : 'Topics to Discuss'}</h2>`, openItems.length, openItems.length ? `<span class="muted" style="font-size:12px;">Click ${ICONS.swap} to move a topic between Manager 1:1 and Skip-Level</span>` : '')}
        ${openItems.length ? `<div class="item-list">${openItems.map(renderRow).join('')}</div>` : emptyState('No open topics queued', 'Jot down decisions needed, blockers, team wins, or strategic questions above so you walk into your next upward 1:1 prepared.')}
      </section>
      ${doneItems.length ? `<section class="section-block">${sectionHeader('<h2 class="section-title">Discussed This Meeting</h2>', doneItems.length, '<button type="button" class="btn btn-xs btn-ghost" data-action="wrap-upward">Archive discussed &amp; keep open</button>')}<div class="item-list">${doneItems.map(renderRow).join('')}</div></section>` : ''}
      ${historyHtml}`;
  }

  const VIEW_RENDERERS = {
    standup: renderStandupView,
    cadence: renderCadenceView,
    followups: renderFollowUpsView,
    reminders: renderRemindersView,
    upward: renderUpwardView,
    report: renderReportView
  };

  function renderMain(state, ui) {
    const main = document.getElementById('main-content');
    if (!main) return;
    renderSidebar(state, ui);
    const fn = VIEW_RENDERERS[ui.view];
    main.innerHTML = fn ? fn(state, ui) : '';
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
