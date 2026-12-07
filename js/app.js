(function () {
  window.Cadence = window.Cadence || {};

  let state = null;
  const ui = {
    view: 'standup', // 'standup' | 'cadence' | 'followups' | 'report'
    reportId: null,
    standupDraftTag: 'flag',
    standupDraftReport: '',
    standupDraftDate: '',
    editingStandupId: null,
    showStandupHistory: false,
    cadenceFilter: 'all',
    cadenceWeekOffset: 0,
    followUpFilter: 'open',
    followUpReportFilter: 'all',
    editingFollowUpNoteId: null,
    quickFollowUpOwner: 'report',
    showReportCompleted: false,
    expandedMeetingIds: new Set(),
    reminderFilter: 'open',
    reminderDraftPriority: 'normal',
    reminderDraftCategory: 'general',
    reminderDraftDue: '',
    editingReminderId: null,
    upwardTab: 'all', // 'all' | 'manager' | 'skip'
    upwardDraftAudience: 'manager',
    upwardDraftCategory: 'decision',
    upwardDraftPriority: false,
    editingUpwardId: null,
    showUpwardHistory: false
  };

  const THEME_KEY = 'cadence_theme';
  const SIDEBAR_KEY = 'cadence_sidebar';
  const SIDEBAR_DEFAULT_WIDTH = 268;
  const SIDEBAR_MIN_WIDTH = 190;
  const SIDEBAR_MAX_WIDTH = 420;
  const SIDEBAR_COLLAPSE_THRESHOLD = 135;
  const SIDEBAR_EXPAND_THRESHOLD = 115;
  const MAX_UNDO = 15;
  const undoStack = [];
  let lastRenderedDateISO = '';
  let sidebarPref = { collapsed: false, width: SIDEBAR_DEFAULT_WIDTH };

  function loadSidebarPref() {
    try {
      const raw = window.localStorage.getItem(SIDEBAR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const width = Number(parsed && parsed.width);
        return {
          collapsed: Boolean(parsed && parsed.collapsed),
          width:
            !isNaN(width) && width >= SIDEBAR_MIN_WIDTH && width <= SIDEBAR_MAX_WIDTH
              ? Math.round(width)
              : SIDEBAR_DEFAULT_WIDTH
        };
      }
    } catch (_) {}
    return { collapsed: false, width: SIDEBAR_DEFAULT_WIDTH };
  }

  function applySidebarLayout(nextPref, shouldSave) {
    sidebarPref = {
      collapsed: Boolean(nextPref.collapsed),
      width: Math.max(
        SIDEBAR_MIN_WIDTH,
        Math.min(SIDEBAR_MAX_WIDTH, Math.round(Number(nextPref.width) || SIDEBAR_DEFAULT_WIDTH))
      )
    };
    if (document.documentElement) {
      document.documentElement.dataset.sidebar = sidebarPref.collapsed ? 'collapsed' : 'expanded';
      if (document.documentElement.style && document.documentElement.style.setProperty) {
        document.documentElement.style.setProperty('--sidebar-width', `${sidebarPref.width}px`);
      }
    }
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    if (collapseBtn) {
      const label = sidebarPref.collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)';
      collapseBtn.setAttribute('aria-label', label);
      collapseBtn.setAttribute('aria-expanded', String(!sidebarPref.collapsed));
      collapseBtn.setAttribute('title', label);
    }
    if (shouldSave) {
      try {
        window.localStorage.setItem(SIDEBAR_KEY, JSON.stringify(sidebarPref));
      } catch (_) {}
    }
    return sidebarPref;
  }

  function toggleSidebarCollapse() {
    return applySidebarLayout({ collapsed: !sidebarPref.collapsed, width: sidebarPref.width }, true);
  }

  function initSidebarResizer() {
    const resizer = document.getElementById('sidebar-resizer');
    if (!resizer || typeof resizer.addEventListener !== 'function') return;

    resizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (document.body && document.body.classList) {
        document.body.classList.add('is-resizing');
      }
      if (resizer.setPointerCapture) {
        try {
          resizer.setPointerCapture(e.pointerId);
        } catch (_) {}
      }

      const onMove = (moveEv) => {
        const x = moveEv.clientX;
        if (!sidebarPref.collapsed && x < SIDEBAR_COLLAPSE_THRESHOLD) {
          applySidebarLayout({ collapsed: true, width: sidebarPref.width }, false);
        } else if (sidebarPref.collapsed && x > SIDEBAR_EXPAND_THRESHOLD) {
          const nextW = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, x));
          applySidebarLayout({ collapsed: false, width: nextW }, false);
        } else if (!sidebarPref.collapsed) {
          const nextW = Math.max(SIDEBAR_MIN_WIDTH, Math.min(SIDEBAR_MAX_WIDTH, x));
          applySidebarLayout({ collapsed: false, width: nextW }, false);
        }
      };

      const onUp = () => {
        if (document.body && document.body.classList) {
          document.body.classList.remove('is-resizing');
        }
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        applySidebarLayout(sidebarPref, true);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    resizer.addEventListener('dblclick', () => {
      if (sidebarPref.collapsed) {
        applySidebarLayout({ collapsed: false, width: SIDEBAR_DEFAULT_WIDTH }, true);
      } else if (sidebarPref.width !== SIDEBAR_DEFAULT_WIDTH) {
        applySidebarLayout({ collapsed: false, width: SIDEBAR_DEFAULT_WIDTH }, true);
      } else {
        applySidebarLayout({ collapsed: true, width: SIDEBAR_DEFAULT_WIDTH }, true);
      }
    });
  }

  function updateUndoUI() {
    const btn = document.getElementById('sidebar-undo-btn');
    const lbl = document.getElementById('sidebar-undo-label');
    if (!btn) return;
    if (undoStack.length === 0) {
      btn.hidden = true;
      return;
    }
    const latest = undoStack[undoStack.length - 1];
    btn.hidden = false;
    btn.title = `Undo: ${latest.label} (⌘Z)`;
    if (lbl) lbl.textContent = `Undo ${latest.label}`;
  }

  function pushUndo(label) {
    if (!state) return;
    undoStack.push({
      label: label || 'last action',
      state: JSON.parse(JSON.stringify(state)),
      uiContext: {
        view: ui.view,
        reportId: ui.reportId,
        upwardTab: ui.upwardTab,
        reminderFilter: ui.reminderFilter
      }
    });
    if (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }
    updateUndoUI();
  }

  function performUndo() {
    if (undoStack.length === 0) return false;
    const snap = undoStack.pop();
    state = snap.state;
    if (snap.uiContext) {
      ui.view = snap.uiContext.view || ui.view;
      ui.reportId = snap.uiContext.reportId ?? ui.reportId;
      ui.upwardTab = snap.uiContext.upwardTab || ui.upwardTab;
      ui.reminderFilter = snap.uiContext.reminderFilter || ui.reminderFilter;
    }
    ui.editingStandupId = null;
    ui.editingFollowUpNoteId = null;
    ui.editingReminderId = null;
    ui.editingUpwardId = null;
    persist();
    render();
    updateUndoUI();
    toast(`Undid: ${snap.label}`);
    return true;
  }

  function getThemePref() {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch (_) {}
    return 'system';
  }

  function resolveTheme(pref) {
    if (pref === 'dark' || pref === 'light') return pref;
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(pref) {
    const resolved = resolveTheme(pref || getThemePref());
    if (document.documentElement) {
      document.documentElement.dataset.theme = resolved;
    }
    const label = resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
    return resolved;
  }

  function setThemePref(pref) {
    const next = pref === 'light' || pref === 'dark' ? pref : 'system';
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    return applyTheme(next);
  }

  function toggleTheme() {
    const current = resolveTheme(getThemePref());
    return setThemePref(current === 'dark' ? 'light' : 'dark');
  }

  function persist() {
    window.Cadence.Storage.saveState(state, () => {
      window.Cadence.Render.renderSyncFooter();
    });
  }

  function render() {
    lastRenderedDateISO = window.Cadence.Utils.toISODate(new Date());
    window.Cadence.Render.renderMain(state, ui);
  }

  function refreshIfDateChanged() {
    if (!state) return false;
    const nowISO = window.Cadence.Utils.toISODate(new Date());
    if (nowISO === lastRenderedDateISO) return false;

    // Clear any stale past standup draft date so new posts default to the new Today
    if (ui.standupDraftDate && ui.standupDraftDate < nowISO) {
      ui.standupDraftDate = '';
    }

    // Avoid interrupting an active modal or inline edit form
    const isEditingInline = Boolean(
      ui.editingStandupId || ui.editingFollowUpNoteId || ui.editingReminderId || ui.editingUpwardId
    );
    if (window.Cadence.Modals.isOpen() || isEditingInline) {
      return false;
    }

    // Preserve any unsaved text typed in quick-add inputs across the date rollover refresh
    const quickIds = [
      'standup-quick-input',
      'standup-context-input',
      'reminder-quick-input',
      'upward-quick-input',
      'quick-followup-input'
    ];
    const activeId = document.activeElement ? document.activeElement.id : null;
    const savedDrafts = {};
    quickIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.value) savedDrafts[id] = el.value;
    });

    render();

    Object.entries(savedDrafts).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    });
    if (activeId && quickIds.includes(activeId)) {
      document.getElementById(activeId)?.focus();
    }
    return true;
  }

  function toast(message, options) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const opts = options || {};
    const el = document.createElement('div');
    el.className = 'toast';

    const msgEl = document.createElement('span');
    msgEl.className = 'toast-msg';
    msgEl.textContent = message;
    el.appendChild(msgEl);

    let timer = null;
    const dismiss = () => {
      if (timer) clearTimeout(timer);
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(() => el.remove(), 200);
    };

    if (opts.undo) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        dismiss();
        performUndo();
      });
      el.appendChild(undoBtn);
    }

    root.appendChild(el);
    const duration = opts.duration || (opts.undo ? 7500 : 2800);
    timer = setTimeout(dismiss, duration);
  }

  function closeMobileNav() {
    document.getElementById('sidebar')?.classList.remove('is-open');
    document.getElementById('sidebar-backdrop')?.classList.remove('is-open');
    document.getElementById('mobile-menu-btn')?.setAttribute('aria-expanded', 'false');
  }

  function toggleMobileNav() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const btn = document.getElementById('mobile-menu-btn');
    if (!sidebar) return;
    const open = !sidebar.classList.contains('is-open');
    sidebar.classList.toggle('is-open', open);
    backdrop?.classList.toggle('is-open', open);
    btn?.setAttribute('aria-expanded', String(open));
  }

  function navigate(view, reportId) {
    ui.view = view;
    if (view === 'report') {
      ui.reportId = reportId || (state.reports.find((r) => !r.archived) || {}).id || null;
      ui.showReportCompleted = false;
    }
    ui.editingStandupId = null;
    ui.editingFollowUpNoteId = null;
    ui.editingReminderId = null;
    ui.editingUpwardId = null;
    closeMobileNav();
    render();
    document.getElementById('main-content')?.scrollTo({ top: 0 });
  }

  // =========================================================================
  // GEMINI IMPORT SAVE HANDLER
  // =========================================================================

  function saveGeminiImport(draft) {
    const Utils = window.Cadence.Utils;
    const report = state.reports.find((r) => r.id === draft.reportId);
    if (!report) return;

    if (draft.managerName && draft.managerName.trim() !== state.settings.managerName) {
      state.settings.managerName = draft.managerName.trim();
    }

    const meetingId = Utils.uid('mtg');
    const meetingDate = draft.date || Utils.toISODate(new Date());
    const wk = Utils.getISOWeekInfo(Utils.parseISODate(meetingDate) || new Date());

    // Capture any cadence items already checked off this week for this report
    const coveredTitles = state.cadenceItems
      .filter((item) => {
        if (item.archived || !item.active) return false;
        const key = Utils.completionKey(item, report.id, wk.key);
        return Boolean(state.cadenceCompletions[key]);
      })
      .map((i) => i.title);

    const createdFollowUpIds = [];
    const chosen = draft.items.filter((i) => i.selected && i.text.trim());
    for (const item of chosen) {
      const fid = Utils.uid('fu');
      state.followUps.unshift({
        id: fid,
        reportId: report.id,
        text: item.text.trim(),
        owner: item.owner || 'report',
        source: 'gemini',
        originDate: meetingDate,
        dueHint: item.dueHint || '',
        flagged: Boolean(item.flagged),
        note: '',
        done: false,
        doneAt: null,
        meetingId,
        createdAt: new Date().toISOString()
      });
      createdFollowUpIds.push(fid);
    }

    state.meetings.unshift({
      id: meetingId,
      reportId: report.id,
      date: meetingDate,
      source: 'gemini',
      summary: (draft.summary || '').trim(),
      rawNotes: (draft.rawText || '').trim(),
      coveredCadenceTitles: coveredTitles,
      createdFollowUpIds,
      createdAt: new Date().toISOString()
    });

    ui.expandedMeetingIds.add(meetingId);
    persist();
    navigate('report', report.id);
    toast(
      `Saved ${report.name.split(/\s+/)[0]}’s 1:1 with ${createdFollowUpIds.length} follow-up${
        createdFollowUpIds.length === 1 ? '' : 's'
      }.`
    );
  }

  // =========================================================================
  // COPY HELPERS (STANDUP BRIEF & 1:1 AGENDA DOC)
  // =========================================================================

  function copyStandupBrief() {
    const Utils = window.Cadence.Utils;
    const todayISO = Utils.toISODate(new Date());
    const reportsById = new Map(state.reports.map((r) => [r.id, r]));
    const open = state.standup.items.filter((i) => !i.done && (!i.targetDate || i.targetDate <= todayISO));
    const done = state.standup.items.filter((i) => i.done);

    const lines = [`# Daily Standup — ${Utils.formatFullDate(new Date())}`];
    const appendStandupLine = (i, prefix) => {
      const who = i.reportId && reportsById.get(i.reportId) ? ` (${reportsById.get(i.reportId).name})` : '';
      lines.push(`${prefix}${i.text}${who}`);
      if (i.context) {
        String(i.context)
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean)
          .forEach((l) => lines.push(`  - ${l}`));
      }
    };
    if (open.length) {
      lines.push('', '## To Flag Today');
      open.forEach((i) => appendStandupLine(i, `- [${i.tag.toUpperCase()}] `));
    }
    if (done.length) {
      lines.push('', '## Raised');
      done.forEach((i) => appendStandupLine(i, '- [x] '));
    }

    Utils.copyText(lines.join('\n'))
      .then(() => toast('Copied standup brief to clipboard.'))
      .catch(() => toast('Could not copy to clipboard.'));
  }

  function copyReportAgenda(reportId) {
    const Utils = window.Cadence.Utils;
    const report = state.reports.find((r) => r.id === reportId);
    if (!report) return;
    const wk = Utils.getISOWeekInfo(new Date());

    const openFollowUps = state.followUps.filter((f) => f.reportId === report.id && !f.done);
    const dueCadence = state.cadenceItems.filter((item) => {
      if (item.archived || !item.active) return false;
      const targeted = item.scope === 'team' || (item.targetReportIds || []).includes(report.id);
      return targeted && Utils.isCadenceDueInWeek(item, wk);
    });

    const lines = [`# 1:1 Agenda — ${report.name} (${Utils.formatFullDate(new Date())})`];
    lines.push('', '## Follow-ups from Prior Weeks');
    if (openFollowUps.length) {
      openFollowUps.forEach((fu) => {
        const owner = fu.owner === 'me' ? 'Me' : fu.owner === 'both' ? 'Shared' : report.name.split(/\s+/)[0];
        lines.push(`- [ ] ${fu.text} (${owner} · from ${Utils.formatShortDate(fu.originDate)})`);
      });
    } else {
      lines.push('- None open');
    }

    lines.push('', `## Standing Check-ins & Agenda (W${wk.week})`);
    if (dueCadence.length) {
      dueCadence.forEach((c) => {
        const key = Utils.completionKey(c, report.id, wk.key);
        const mark = state.cadenceCompletions[key] ? 'x' : ' ';
        lines.push(`- [${mark}] ${c.title}${c.notes ? ` — ${c.notes}` : ''}`);
      });
    } else {
      lines.push('- None scheduled');
    }

    Utils.copyText(lines.join('\n'))
      .then(() => toast(`Copied ${report.name.split(/\s+/)[0]}’s 1:1 agenda to clipboard.`))
      .catch(() => toast('Could not copy to clipboard.'));
  }

  function copyRemindersList() {
    const Utils = window.Cadence.Utils;
    const open = (state.reminders || []).filter((r) => !r.done);
    if (open.length === 0) return;
    const lines = [`# Personal Work Reminders — ${Utils.formatFullDate(new Date())}`, ''];
    open.forEach((r) => {
      const prio = r.priority === 'high' ? '[HIGH] ' : '';
      const due = r.dueDate ? ` (Due ${Utils.formatDayShort(r.dueDate)})` : '';
      lines.push(`- [ ] ${prio}${r.text}${due}`);
    });
    Utils.copyText(lines.join('\n'))
      .then(() => toast('Copied open reminders to clipboard.'))
      .catch(() => toast('Could not copy to clipboard.'));
  }

  function copyUpwardAgenda() {
    const Utils = window.Cadence.Utils;
    const up = state.upward || { managerName: 'My Manager', directorName: 'My Director', items: [] };
    const tab = ui.upwardTab || 'all';
    const open = (up.items || []).filter((i) => !i.done && (tab === 'all' || i.audience === tab));
    if (open.length === 0) return;

    const title =
      tab === 'manager'
        ? `1:1 Agenda — ${up.managerName || 'My Manager'}`
        : tab === 'skip'
        ? `Skip-Level Agenda — ${up.directorName || 'My Director'}`
        : 'Manager & Skip-Level Agenda';

    const lines = [`# ${title} (${Utils.formatFullDate(new Date())})`, ''];
    const cats = window.Cadence.Render.UPWARD_CATEGORIES || {};
    open.forEach((i) => {
      const cat = (cats[i.category] || { label: 'Topic' }).label;
      const who =
        tab === 'all'
          ? `[${i.audience === 'skip' ? `Skip: ${up.directorName || 'My Director'}` : `1:1: ${up.managerName || 'My Manager'}`}] `
          : '';
      const prio = i.priority ? '★ ' : '';
      lines.push(`- [ ] ${prio}${who}[${cat}] ${i.text}`);
      if (i.notes) lines.push(`  - ${i.notes}`);
    });

    Utils.copyText(lines.join('\n'))
      .then(() => toast('Copied upward 1:1 agenda to clipboard.'))
      .catch(() => toast('Could not copy to clipboard.'));
  }

  // =========================================================================
  // GLOBAL CLICK & FORM EVENT DELEGATION
  // =========================================================================

  function handleClick(e) {
    if (window.Cadence.Modals.handleGeminiEvent(e, state)) return;

    const Utils = window.Cadence.Utils;

    // Sidebar static navigation
    const navBtn = e.target.closest('.nav-item[data-view]');
    if (navBtn) {
      navigate(navBtn.dataset.view);
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    switch (action) {
      case 'close-modal':
        window.Cadence.Modals.closeModal();
        break;

      case 'undo-last':
        closeMobileNav();
        performUndo();
        break;

      case 'toggle-theme': {
        const next = toggleTheme();
        toast(next === 'dark' ? 'Dark mode enabled.' : 'Light mode enabled.');
        break;
      }

      case 'toggle-sidebar-collapse':
        toggleSidebarCollapse();
        break;

      case 'set-theme': {
        const pref = actionEl.dataset.themePref || 'system';
        setThemePref(pref);
        window.Cadence.Modals.openSyncModal(state);
        break;
      }

      case 'open-report':
        navigate('report', actionEl.dataset.reportId);
        break;

      case 'open-gemini-modal':
        window.Cadence.Modals.openGeminiModal(
          state,
          actionEl.dataset.reportId || (ui.view === 'report' ? ui.reportId : null)
        );
        break;

      case 'open-cadence-modal':
        window.Cadence.Modals.openCadenceModal(state, null, actionEl.dataset.reportId || null);
        break;

      case 'edit-cadence-item':
        window.Cadence.Modals.openCadenceModal(state, actionEl.dataset.id, null);
        break;

      case 'open-report-modal':
        window.Cadence.Modals.openReportModal(state, null);
        break;

      case 'edit-report-modal':
        window.Cadence.Modals.openReportModal(state, actionEl.dataset.reportId);
        break;

      // Demo Banner / Workspace Resets
      case 'dismiss-demo-banner':
        state.isDemo = false;
        persist();
        render();
        break;

      case 'start-fresh-keep-templates':
        if (window.confirm('Clear sample direct reports, standup notes, and meetings while keeping the standard weekly/biweekly check-in templates?')) {
          pushUndo('start fresh');
          const mgr = state.settings.managerName;
          state = window.Cadence.Seed.createEmptyWorkspace(true);
          state.settings.managerName = mgr;
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast('Workspace cleared — check-in templates kept.', { undo: true });
        }
        break;

      case 'clear-all-data':
        if (window.confirm('Reset to a completely blank workspace? Consider downloading a JSON backup first.')) {
          pushUndo('blank workspace reset');
          state = window.Cadence.Seed.createEmptyWorkspace(false);
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast('Workspace reset to blank.', { undo: true });
        }
        break;

      case 'load-demo-workspace':
        if (window.confirm('Replace current workspace with the sample demo dataset?')) {
          pushUndo('load sample workspace');
          state = window.Cadence.Seed.createDemoWorkspace();
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast('Loaded sample workspace.', { undo: true });
        }
        break;

      // Standup Actions
      case 'select-standup-tag': {
        const draftVal = document.getElementById('standup-quick-input')?.value || '';
        const ctxVal = document.getElementById('standup-context-input')?.value || '';
        ui.standupDraftTag = actionEl.dataset.tag;
        render();
        const nextInput = document.getElementById('standup-quick-input');
        const nextCtx = document.getElementById('standup-context-input');
        if (nextCtx) nextCtx.value = ctxVal;
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'select-standup-date': {
        const draftVal = document.getElementById('standup-quick-input')?.value || '';
        const ctxVal = document.getElementById('standup-context-input')?.value || '';
        const preset = actionEl.dataset.preset;
        if (preset === 'today') {
          ui.standupDraftDate = '';
        } else if (preset === 'tomorrow') {
          ui.standupDraftDate = Utils.toISODate(Utils.addDays(new Date(), 1));
        } else {
          ui.standupDraftDate = actionEl.dataset.date || '';
        }
        render();
        const nextInput = document.getElementById('standup-quick-input');
        const nextCtx = document.getElementById('standup-context-input');
        if (nextCtx) nextCtx.value = ctxVal;
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'move-standup-today': {
        const item = state.standup.items.find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.targetDate = Utils.toISODate(new Date());
          persist();
          render();
          toast('Moved topic to today’s standup.');
        }
        break;
      }

      case 'toggle-standup-item': {
        const item = state.standup.items.find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.done = !item.done;
          persist();
          render();
        }
        break;
      }

      case 'pin-standup-item': {
        const item = state.standup.items.find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.pinned = !item.pinned;
          persist();
          render();
        }
        break;
      }

      case 'edit-standup-item':
        ui.editingStandupId = actionEl.dataset.id;
        render();
        break;

      case 'cancel-edit-standup':
        ui.editingStandupId = null;
        render();
        break;

      case 'delete-standup-item':
        pushUndo('delete standup item');
        state.standup.items = state.standup.items.filter((i) => i.id !== actionEl.dataset.id);
        persist();
        render();
        toast('Deleted standup item.', { undo: true });
        break;

      case 'promote-standup-item':
        window.Cadence.Modals.openPromoteStandupModal(state, actionEl.dataset.id);
        break;

      case 'copy-standup-brief':
        copyStandupBrief();
        break;

      case 'wrap-standup': {
        const raised = state.standup.items.filter((i) => i.done);
        if (raised.length === 0) return;
        pushUndo('standup wrap up');
        const reportsById = new Map(state.reports.map((r) => [r.id, r]));
        state.standup.history.unshift({
          id: Utils.uid('sth'),
          date: Utils.toISODate(new Date()),
          items: raised.map((i) => ({
            text: i.text,
            context: i.context || '',
            tag: i.tag,
            reportName: i.reportId && reportsById.get(i.reportId) ? reportsById.get(i.reportId).name : 'Whole Team'
          }))
        });
        state.standup.items = state.standup.items.filter((i) => !i.done);
        persist();
        render();
        toast(`Wrapped up ${raised.length} raised item${raised.length === 1 ? '' : 's'}. Open items kept for next standup.`, { undo: true });
        break;
      }

      case 'toggle-standup-history':
        ui.showStandupHistory = !ui.showStandupHistory;
        render();
        break;

      // Cadence Actions
      case 'set-cadence-filter':
        ui.cadenceFilter = actionEl.dataset.filter;
        render();
        break;

      case 'set-cadence-week':
        ui.cadenceWeekOffset = Number(actionEl.dataset.offset) || 0;
        render();
        break;

      case 'toggle-cadence-completion': {
        const item = state.cadenceItems.find((i) => i.id === actionEl.dataset.itemId);
        if (!item) return;
        const key = Utils.completionKey(item, actionEl.dataset.reportId, actionEl.dataset.weekKey);
        if (state.cadenceCompletions[key]) {
          delete state.cadenceCompletions[key];
        } else {
          state.cadenceCompletions[key] = new Date().toISOString();
        }
        persist();
        render();
        break;
      }

      case 'quick-toggle-scope': {
        const item = state.cadenceItems.find((i) => i.id === actionEl.dataset.id);
        if (!item) return;
        if (item.scope === 'team') {
          window.Cadence.Modals.openCadenceModal(state, item.id, null);
        } else {
          item.scope = 'team';
          persist();
          render();
          toast('Updated to apply to the Whole Team.');
        }
        break;
      }

      case 'archive-cadence-item': {
        const item = state.cadenceItems.find((i) => i.id === actionEl.dataset.id);
        if (item) {
          pushUndo('archive activity');
          item.archived = true;
          item.active = false;
          persist();
          render();
          toast('Archived completed activity.', { undo: true });
        }
        break;
      }

      case 'delete-cadence-item':
        if (window.confirm('Delete this 1:1 agenda item?')) {
          pushUndo('delete agenda item');
          state.cadenceItems = state.cadenceItems.filter((i) => i.id !== actionEl.dataset.id);
          persist();
          render();
          toast('Deleted 1:1 agenda item.', { undo: true });
        }
        break;

      // Follow-up Actions
      case 'set-followup-filter':
        ui.followUpFilter = actionEl.dataset.filter;
        render();
        break;

      case 'set-quick-owner':
        ui.quickFollowUpOwner = actionEl.dataset.owner;
        render();
        document.getElementById('quick-followup-input')?.focus();
        break;

      case 'toggle-followup': {
        const fu = state.followUps.find((f) => f.id === actionEl.dataset.id);
        if (fu) {
          fu.done = !fu.done;
          fu.doneAt = fu.done ? new Date().toISOString() : null;
          persist();
          render();
        }
        break;
      }

      case 'cycle-followup-owner': {
        const fu = state.followUps.find((f) => f.id === actionEl.dataset.id);
        if (fu) {
          const order = ['report', 'me', 'both'];
          fu.owner = order[(order.indexOf(fu.owner) + 1) % order.length];
          persist();
          render();
        }
        break;
      }

      case 'flag-followup': {
        const fu = state.followUps.find((f) => f.id === actionEl.dataset.id);
        if (fu) {
          fu.flagged = !fu.flagged;
          persist();
          render();
        }
        break;
      }

      case 'edit-followup-note':
        ui.editingFollowUpNoteId = actionEl.dataset.id;
        render();
        break;

      case 'cancel-followup-note':
        ui.editingFollowUpNoteId = null;
        render();
        break;

      case 'delete-followup':
        pushUndo('delete follow-up');
        state.followUps = state.followUps.filter((f) => f.id !== actionEl.dataset.id);
        persist();
        render();
        toast('Deleted follow-up.', { undo: true });
        break;

      case 'toggle-report-completed':
        ui.showReportCompleted = !ui.showReportCompleted;
        render();
        break;

      // Personal Reminders Actions
      case 'select-reminder-priority': {
        const draftInput = document.getElementById('reminder-quick-input');
        const draftVal = draftInput ? draftInput.value : '';
        ui.reminderDraftPriority = actionEl.dataset.priority || 'normal';
        render();
        const nextInput = document.getElementById('reminder-quick-input');
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'select-reminder-due': {
        const draftInput = document.getElementById('reminder-quick-input');
        const draftVal = draftInput ? draftInput.value : '';
        const preset = actionEl.dataset.preset;
        if (preset === 'none') {
          ui.reminderDraftDue = '';
        } else if (preset === 'today') {
          ui.reminderDraftDue = Utils.toISODate(new Date());
        } else if (preset === 'next-week') {
          ui.reminderDraftDue = Utils.toISODate(Utils.addDays(new Date(), 7));
        } else {
          ui.reminderDraftDue = actionEl.dataset.date || '';
        }
        render();
        const nextInput = document.getElementById('reminder-quick-input');
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'set-reminder-filter':
        ui.reminderFilter = actionEl.dataset.filter || 'open';
        render();
        break;

      case 'toggle-reminder': {
        const rem = (state.reminders || []).find((r) => r.id === actionEl.dataset.id);
        if (rem) {
          rem.done = !rem.done;
          rem.doneAt = rem.done ? new Date().toISOString() : null;
          persist();
          render();
        }
        break;
      }

      case 'toggle-reminder-priority': {
        const rem = (state.reminders || []).find((r) => r.id === actionEl.dataset.id);
        if (rem) {
          rem.priority = rem.priority === 'high' ? 'normal' : 'high';
          persist();
          render();
        }
        break;
      }

      case 'edit-reminder':
        ui.editingReminderId = actionEl.dataset.id;
        render();
        break;

      case 'cancel-edit-reminder':
        ui.editingReminderId = null;
        render();
        break;

      case 'delete-reminder':
        pushUndo('delete reminder');
        state.reminders = (state.reminders || []).filter((r) => r.id !== actionEl.dataset.id);
        persist();
        render();
        toast('Deleted reminder.', { undo: true });
        break;

      case 'clear-completed-reminders': {
        const count = (state.reminders || []).filter((r) => r.done).length;
        if (count > 0) {
          pushUndo(`clear ${count} completed reminder${count === 1 ? '' : 's'}`);
          state.reminders = (state.reminders || []).filter((r) => !r.done);
          if (ui.reminderFilter === 'done') ui.reminderFilter = 'open';
          persist();
          render();
          toast(`Cleared ${count} completed reminder${count === 1 ? '' : 's'}.`, { undo: true });
        }
        break;
      }

      case 'copy-reminders':
        copyRemindersList();
        break;

      // Manager 1:1 & Skip-Level (Upward) Actions
      case 'set-upward-tab':
        ui.upwardTab = actionEl.dataset.tab || 'all';
        if (ui.upwardTab === 'manager' || ui.upwardTab === 'skip') {
          ui.upwardDraftAudience = ui.upwardTab;
        }
        render();
        break;

      case 'select-upward-audience': {
        const draftInput = document.getElementById('upward-quick-input');
        const draftVal = draftInput ? draftInput.value : '';
        const aud = actionEl.dataset.audience === 'skip' ? 'skip' : 'manager';
        ui.upwardDraftAudience = aud;
        if (ui.upwardTab !== 'all' && ui.upwardTab !== aud) {
          ui.upwardTab = aud;
        }
        render();
        const nextInput = document.getElementById('upward-quick-input');
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'select-upward-category': {
        const draftInput = document.getElementById('upward-quick-input');
        const draftVal = draftInput ? draftInput.value : '';
        ui.upwardDraftCategory = actionEl.dataset.category || 'decision';
        render();
        const nextInput = document.getElementById('upward-quick-input');
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'toggle-upward-draft-priority': {
        const draftInput = document.getElementById('upward-quick-input');
        const draftVal = draftInput ? draftInput.value : '';
        ui.upwardDraftPriority = !ui.upwardDraftPriority;
        render();
        const nextInput = document.getElementById('upward-quick-input');
        if (nextInput) {
          nextInput.value = draftVal;
          nextInput.focus();
        }
        break;
      }

      case 'toggle-upward-item': {
        const item = (state.upward?.items || []).find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.done = !item.done;
          persist();
          render();
        }
        break;
      }

      case 'flag-upward-item': {
        const item = (state.upward?.items || []).find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.priority = !item.priority;
          persist();
          render();
        }
        break;
      }

      case 'swap-upward-audience': {
        const item = (state.upward?.items || []).find((i) => i.id === actionEl.dataset.id);
        if (item) {
          item.audience = item.audience === 'skip' ? 'manager' : 'skip';
          persist();
          render();
          const label =
            item.audience === 'skip'
              ? `Skip-Level (${state.upward.directorName || 'My Director'})`
              : `Manager 1:1 (${state.upward.managerName || 'My Manager'})`;
          toast(`Moved topic to ${label}.`);
        }
        break;
      }

      case 'edit-upward-item':
        ui.editingUpwardId = actionEl.dataset.id;
        render();
        break;

      case 'cancel-edit-upward':
        ui.editingUpwardId = null;
        render();
        break;

      case 'delete-upward-item':
        if (state.upward) {
          pushUndo('delete upward topic');
          state.upward.items = (state.upward.items || []).filter((i) => i.id !== actionEl.dataset.id);
          persist();
          render();
          toast('Deleted topic.', { undo: true });
        }
        break;

      case 'wrap-upward': {
        if (!state.upward) break;
        const tab = ui.upwardTab || 'all';
        const discussed = (state.upward.items || []).filter(
          (i) => i.done && (tab === 'all' || i.audience === tab)
        );
        if (discussed.length === 0) break;

        pushUndo('log discussed upward topics');
        state.upward.history = Array.isArray(state.upward.history) ? state.upward.history : [];
        const todayISO = Utils.toISODate(new Date());
        const byAudience = new Map();
        discussed.forEach((it) => {
          const aud = it.audience === 'skip' ? 'skip' : 'manager';
          if (!byAudience.has(aud)) byAudience.set(aud, []);
          byAudience.get(aud).push(it);
        });

        byAudience.forEach((group, aud) => {
          state.upward.history.unshift({
            id: Utils.uid('uph'),
            date: todayISO,
            audience: aud,
            audienceLabel:
              aud === 'skip'
                ? state.upward.directorName || 'My Director'
                : state.upward.managerName || 'My Manager',
            items: group.map((i) => ({
              text: i.text,
              category: i.category || 'discussion',
              notes: i.notes || ''
            }))
          });
        });

        const archivedIds = new Set(discussed.map((i) => i.id));
        state.upward.items = state.upward.items.filter((i) => !archivedIds.has(i.id));
        ui.showUpwardHistory = true;
        persist();
        render();
        toast(`Logged ${discussed.length} discussed topic${discussed.length === 1 ? '' : 's'} to history.`, { undo: true });
        break;
      }

      case 'toggle-upward-history':
        ui.showUpwardHistory = !ui.showUpwardHistory;
        render();
        break;

      case 'copy-upward-agenda':
        copyUpwardAgenda();
        break;

      case 'open-upward-settings':
        window.Cadence.Modals.openUpwardSettingsModal(state);
        break;

      // Report 1:1 Actions
      case 'copy-report-agenda':
        copyReportAgenda(actionEl.dataset.reportId);
        break;

      case 'log-report-session': {
        const reportId = actionEl.dataset.reportId;
        const report = state.reports.find((r) => r.id === reportId);
        if (!report) return;
        const wk = Utils.getISOWeekInfo(new Date());
        const covered = state.cadenceItems
          .filter((item) => {
            if (item.archived || !item.active) return false;
            const key = Utils.completionKey(item, report.id, wk.key);
            return Boolean(state.cadenceCompletions[key]);
          })
          .map((i) => i.title);
        const mtgId = Utils.uid('mtg');
        state.meetings.unshift({
          id: mtgId,
          reportId: report.id,
          date: Utils.toISODate(new Date()),
          source: 'manual',
          summary: covered.length
            ? `Completed 1:1 session covering ${covered.length} agenda item${covered.length === 1 ? '' : 's'}.`
            : 'Logged 1:1 check-in snapshot.',
          rawNotes: '',
          coveredCadenceTitles: covered,
          createdFollowUpIds: [],
          createdAt: new Date().toISOString()
        });
        ui.expandedMeetingIds.add(mtgId);
        persist();
        render();
        toast(`Logged today’s 1:1 snapshot for ${report.name.split(/\s+/)[0]}.`);
        break;
      }

      case 'toggle-meeting-expand': {
        const id = actionEl.dataset.id;
        if (ui.expandedMeetingIds.has(id)) {
          ui.expandedMeetingIds.delete(id);
        } else {
          ui.expandedMeetingIds.add(id);
        }
        render();
        break;
      }

      case 'delete-meeting':
        if (window.confirm('Remove this 1:1 archive entry? (Any follow-ups created from it will remain intact.)')) {
          pushUndo('remove 1:1 archive entry');
          state.meetings = state.meetings.filter((m) => m.id !== actionEl.dataset.id);
          persist();
          render();
          toast('Removed 1:1 archive entry.', { undo: true });
        }
        break;

      case 'delete-report': {
        const rid = actionEl.dataset.reportId;
        const rep = state.reports.find((r) => r.id === rid);
        if (rep && window.confirm(`Remove ${rep.name} from your direct reports?`)) {
          pushUndo(`remove ${rep.name}`);
          rep.archived = true;
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast(`Removed ${rep.name}.`, { undo: true });
        }
        break;
      }

      // Sync & File Actions
      case 'export-json':
        window.Cadence.Storage.exportJsonDownload(state);
        toast('Downloaded JSON workspace backup.');
        break;

      case 'link-new-file':
        window.Cadence.Storage.linkNewFile(state)
          .then((name) => {
            window.Cadence.Render.renderSyncFooter();
            window.Cadence.Modals.openSyncModal(state);
            toast(`Linked and synced to ${name}.`);
          })
          .catch((err) => {
            if (err && err.name !== 'AbortError') toast(err.message || 'Could not link file.');
          });
        break;

      case 'open-existing-file':
        window.Cadence.Storage.openAndLinkFile()
          .then(({ name, state: loaded }) => {
            state = loaded;
            window.Cadence.Modals.closeModal();
            render();
            toast(`Loaded and linked ${name}.`);
          })
          .catch((err) => {
            if (err && err.name !== 'AbortError') toast(err.message || 'Could not open JSON file.');
          });
        break;

      case 'unlink-local-file':
        window.Cadence.Storage.unlinkFile();
        window.Cadence.Render.renderSyncFooter();
        window.Cadence.Modals.openSyncModal(state);
        toast('Unlinked local file. Still saving in browser storage.');
        break;
    }
  }

  function handleChange(e) {
    if (window.Cadence.Modals.handleGeminiEvent(e, state)) return;

    const target = e.target;

    // Import JSON file input inside Sync modal
    if (target.id === 'import-json-input' && target.files && target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          state = window.Cadence.Storage.normalizeState(parsed);
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast('Workspace restored from JSON backup.');
        } catch (err) {
          toast('Invalid JSON backup file.');
        }
      };
      reader.readAsText(target.files[0]);
      return;
    }

    // Dynamic modal field toggles (Cadence form & Promote form & Swatches)
    if (target.id === 'cad-cadence') {
      const biEl = document.getElementById('cad-biweekly-field');
      const dueEl = document.getElementById('cad-due-field');
      if (biEl) biEl.style.display = target.value === 'biweekly' ? '' : 'none';
      if (dueEl) dueEl.style.display = target.value === 'once' ? '' : 'none';
      return;
    }

    if (target.name === 'scope' && target.type === 'radio') {
      const picker = document.getElementById('cad-reports-picker');
      if (picker) picker.style.display = target.value === 'selected' ? '' : 'none';
      target.closest('.segmented')?.querySelectorAll('.segmented-btn').forEach((lbl) => {
        const r = lbl.querySelector('input[type="radio"]');
        lbl.classList.toggle('is-active', Boolean(r && r.checked));
      });
      return;
    }

    if (target.name === 'dest' && target.type === 'radio') {
      const fuFields = document.getElementById('promote-followup-fields');
      const cadFields = document.getElementById('promote-cadence-fields');
      if (fuFields) fuFields.style.display = target.value === 'followup' ? '' : 'none';
      if (cadFields) cadFields.style.display = target.value === 'cadence' ? '' : 'none';
      target.closest('.segmented')?.querySelectorAll('.segmented-btn').forEach((lbl) => {
        const r = lbl.querySelector('input[type="radio"]');
        lbl.classList.toggle('is-active', Boolean(r && r.checked));
      });
      return;
    }

    if (target.name === 'targetReportIds' && target.type === 'checkbox') {
      const chipLabel = target.closest('.report-picker-chip');
      if (chipLabel) {
        chipLabel.classList.toggle('is-selected', target.checked);
        const span = chipLabel.querySelector('span');
        if (span) {
          const clean = span.textContent.replace(/^✓\s*/, '');
          span.textContent = (target.checked ? '✓ ' : '') + clean;
        }
      }
      return;
    }

    if (target.name === 'colorIndex' && target.type === 'radio') {
      document.querySelectorAll('#report-color-swatches .avatar').forEach((av) => {
        av.style.borderColor = 'transparent';
      });
      const av = target.parentElement?.querySelector('.avatar');
      if (av) av.style.borderColor = 'var(--ink-primary)';
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'change-standup-report') {
      ui.standupDraftReport = target.value;
    } else if (action === 'change-standup-date') {
      const draftVal = document.getElementById('standup-quick-input')?.value || '';
      const ctxVal = document.getElementById('standup-context-input')?.value || '';
      const todayISO = window.Cadence.Utils.toISODate(new Date());
      ui.standupDraftDate = target.value && target.value !== todayISO ? target.value : '';
      render();
      const nextInput = document.getElementById('standup-quick-input');
      const nextCtx = document.getElementById('standup-context-input');
      if (nextCtx) nextCtx.value = ctxVal;
      if (nextInput) {
        nextInput.value = draftVal;
        nextInput.focus();
      }
    } else if (action === 'change-reminder-category') {
      ui.reminderDraftCategory = target.value || 'general';
    } else if (action === 'change-reminder-due') {
      const draftInput = document.getElementById('reminder-quick-input');
      const draftVal = draftInput ? draftInput.value : '';
      ui.reminderDraftDue = target.value || '';
      render();
      const nextInput = document.getElementById('reminder-quick-input');
      if (nextInput) {
        nextInput.value = draftVal;
        nextInput.focus();
      }
    } else if (action === 'set-followup-report-filter') {
      ui.followUpReportFilter = target.value;
      render();
    }
  }

  function handleInput(e) {
    if (window.Cadence.Modals.handleGeminiEvent(e, state)) return;
  }

  function handleSubmit(e) {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();

    const Utils = window.Cadence.Utils;
    const type = form.dataset.form;
    const fd = new FormData(form);

    if (type === 'add-standup') {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      const context = String(fd.get('context') || '').trim();
      const now = new Date();
      const todayISO = Utils.toISODate(now);
      const formDate = String(fd.get('targetDate') || '').trim();
      const renderedDate = form.dataset.renderedDate || '';
      const explicitDate =
        ui.standupDraftDate || (formDate && renderedDate && formDate !== renderedDate ? formDate : '');
      const targetDate = explicitDate || todayISO;
      state.standup.items.unshift({
        id: Utils.uid('st'),
        text,
        context,
        tag: ui.standupDraftTag || 'flag',
        reportId: String(fd.get('reportId') || '') || null,
        targetDate,
        pinned: ui.standupDraftTag === 'blocker',
        done: false,
        createdAt: now.toISOString()
      });
      ui.standupDraftDate = '';
      persist();
      render();
      if (targetDate > todayISO) {
        toast(`Scheduled for ${Utils.formatStandupDayLabel(targetDate, todayISO)}’s standup.`);
      }
      document.getElementById('standup-quick-input')?.focus();
      return;
    }

    if (type === 'edit-standup-inline') {
      const id = form.dataset.id;
      const text = String(fd.get('text') || '').trim();
      const context = String(fd.get('context') || '').trim();
      const targetDate = String(fd.get('targetDate') || '').trim();
      const item = state.standup.items.find((i) => i.id === id);
      if (item && text) {
        item.text = text;
        item.context = context;
        if (targetDate) item.targetDate = targetDate;
        persist();
      }
      ui.editingStandupId = null;
      render();
      return;
    }

    if (type === 'add-quick-followup') {
      const text = String(fd.get('text') || '').trim();
      const reportId = form.dataset.reportId;
      if (!text || !reportId) return;
      state.followUps.unshift({
        id: Utils.uid('fu'),
        reportId,
        text,
        owner: ui.quickFollowUpOwner || 'report',
        source: 'manual',
        originDate: Utils.toISODate(new Date()),
        dueHint: '',
        flagged: false,
        note: '',
        done: false,
        doneAt: null,
        meetingId: null,
        createdAt: new Date().toISOString()
      });
      persist();
      render();
      document.getElementById('quick-followup-input')?.focus();
      return;
    }

    if (type === 'save-followup-note') {
      const fu = state.followUps.find((f) => f.id === form.dataset.id);
      if (fu) {
        const updatedText = String(fd.get('text') || '').trim();
        if (updatedText) fu.text = updatedText;
        fu.note = String(fd.get('note') || '').trim();
        persist();
      }
      ui.editingFollowUpNoteId = null;
      render();
      return;
    }

    if (type === 'save-cadence-item') {
      const id = form.dataset.id;
      const title = String(fd.get('title') || '').trim();
      if (!title) return;
      const scope = String(fd.get('scope') || 'team');
      const targetReportIds = fd.getAll('targetReportIds').map(String);
      const cadence = String(fd.get('cadence') || 'weekly');
      const wk = Utils.getISOWeekInfo(new Date());

      if (id) {
        const existing = state.cadenceItems.find((i) => i.id === id);
        if (existing) {
          existing.title = title;
          existing.notes = String(fd.get('notes') || '').trim();
          existing.cadence = cadence;
          existing.category = String(fd.get('category') || 'checkin');
          existing.scope = scope;
          existing.targetReportIds = scope === 'selected' ? targetReportIds : [];
          existing.biweeklyParity = Number(fd.get('biweeklyParity') ?? wk.parity);
          existing.dueDate = cadence === 'once' ? String(fd.get('dueDate') || '') : '';
          const isActive = fd.get('active') === 'on';
          existing.active = isActive;
          existing.archived = !isActive;
        }
        toast('Updated 1:1 agenda item.');
      } else {
        state.cadenceItems.unshift({
          id: Utils.uid('cad'),
          title,
          notes: String(fd.get('notes') || '').trim(),
          cadence,
          category: String(fd.get('category') || 'checkin'),
          scope,
          targetReportIds: scope === 'selected' ? targetReportIds : [],
          biweeklyParity: Number(fd.get('biweeklyParity') ?? wk.parity),
          dueDate: cadence === 'once' ? String(fd.get('dueDate') || '') : '',
          active: true,
          archived: false,
          createdAt: new Date().toISOString()
        });
        toast('Added to 1:1 playbook.');
      }

      persist();
      window.Cadence.Modals.closeModal();
      render();
      return;
    }

    if (type === 'save-report') {
      const id = form.dataset.id;
      const name = String(fd.get('name') || '').trim();
      if (!name) return;

      if (id) {
        const existing = state.reports.find((r) => r.id === id);
        if (existing) {
          existing.name = name;
          existing.role = String(fd.get('role') || '').trim();
          existing.cadence = String(fd.get('cadence') || 'weekly');
          existing.meetingDay = String(fd.get('meetingDay') || 'Tuesday');
          existing.notes = String(fd.get('notes') || '').trim();
          existing.colorIndex = Number(fd.get('colorIndex') || 0);
        }
        persist();
        window.Cadence.Modals.closeModal();
        render();
        toast(`Updated ${name}.`);
      } else {
        const newRep = {
          id: Utils.uid('rep'),
          name,
          role: String(fd.get('role') || '').trim(),
          cadence: String(fd.get('cadence') || 'weekly'),
          meetingDay: String(fd.get('meetingDay') || 'Tuesday'),
          notes: String(fd.get('notes') || '').trim(),
          colorIndex: Number(fd.get('colorIndex') || 0),
          archived: false
        };
        state.reports.push(newRep);
        persist();
        window.Cadence.Modals.closeModal();
        navigate('report', newRep.id);
        toast(`Added ${name} to your team.`);
      }
      return;
    }

    if (type === 'promote-standup') {
      const text = String(fd.get('text') || '').trim();
      const context = String(fd.get('context') || '').trim();
      const dest = String(fd.get('dest') || 'followup');
      if (!text) return;

      if (dest === 'followup') {
        const reportId = String(fd.get('reportId') || '');
        if (!reportId) {
          toast('Add a direct report first to assign a 1:1 follow-up.');
          return;
        }
        state.followUps.unshift({
          id: Utils.uid('fu'),
          reportId,
          text,
          owner: String(fd.get('owner') || 'report'),
          source: 'standup',
          originDate: Utils.toISODate(new Date()),
          dueHint: '',
          flagged: false,
          note: context || 'Promoted from daily standup.',
          done: false,
          doneAt: null,
          meetingId: null,
          createdAt: new Date().toISOString()
        });
        toast('Promoted to 1:1 follow-up queue.');
      } else {
        const wk = Utils.getISOWeekInfo(new Date());
        state.cadenceItems.unshift({
          id: Utils.uid('cad'),
          title: text,
          notes: context || 'Promoted from daily standup.',
          cadence: String(fd.get('cadence') || 'once'),
          category: 'activity',
          scope: 'team',
          targetReportIds: [],
          biweeklyParity: wk.parity,
          dueDate: '',
          active: true,
          archived: false,
          createdAt: new Date().toISOString()
        });
        toast('Added to Whole Team 1:1 agenda.');
      }

      persist();
      window.Cadence.Modals.closeModal();
      render();
      return;
    }

    if (type === 'save-settings') {
      state.settings.managerName = String(fd.get('managerName') || '').trim();
      persist();
      toast('Saved workspace settings.');
      return;
    }

    if (type === 'add-reminder') {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      state.reminders = Array.isArray(state.reminders) ? state.reminders : [];
      state.reminders.unshift({
        id: Utils.uid('rem'),
        text,
        notes: '',
        priority: ui.reminderDraftPriority || 'normal',
        category: String(fd.get('category') || ui.reminderDraftCategory || 'general'),
        dueDate: String(fd.get('dueDate') || ui.reminderDraftDue || ''),
        done: false,
        doneAt: null,
        createdAt: new Date().toISOString()
      });
      ui.reminderDraftDue = '';
      ui.reminderDraftPriority = 'normal';
      if (ui.reminderFilter === 'done') ui.reminderFilter = 'open';
      persist();
      render();
      document.getElementById('reminder-quick-input')?.focus();
      return;
    }

    if (type === 'edit-reminder-inline') {
      const rem = (state.reminders || []).find((r) => r.id === form.dataset.id);
      if (rem) {
        const text = String(fd.get('text') || '').trim();
        if (text) rem.text = text;
        rem.notes = String(fd.get('notes') || '').trim();
        rem.priority = String(fd.get('priority') || 'normal');
        rem.category = String(fd.get('category') || 'general');
        rem.dueDate = String(fd.get('dueDate') || '').trim();
        persist();
      }
      ui.editingReminderId = null;
      render();
      return;
    }

    if (type === 'add-upward') {
      const text = String(fd.get('text') || '').trim();
      if (!text) return;
      state.upward = state.upward || {
        managerName: 'My Manager',
        managerCadence: 'Weekly',
        directorName: 'My Director',
        directorCadence: 'Monthly',
        items: [],
        history: []
      };
      state.upward.items = Array.isArray(state.upward.items) ? state.upward.items : [];
      const aud =
        ui.upwardTab === 'manager' || ui.upwardTab === 'skip'
          ? ui.upwardTab
          : ui.upwardDraftAudience || 'manager';

      state.upward.items.unshift({
        id: Utils.uid('up'),
        audience: aud,
        text,
        notes: '',
        category: ui.upwardDraftCategory || 'decision',
        priority: Boolean(ui.upwardDraftPriority),
        done: false,
        createdAt: new Date().toISOString()
      });
      ui.upwardDraftPriority = false;
      persist();
      render();
      document.getElementById('upward-quick-input')?.focus();
      return;
    }

    if (type === 'edit-upward-inline') {
      const item = (state.upward?.items || []).find((i) => i.id === form.dataset.id);
      if (item) {
        const text = String(fd.get('text') || '').trim();
        if (text) item.text = text;
        item.notes = String(fd.get('notes') || '').trim();
        item.audience = String(fd.get('audience') || 'manager') === 'skip' ? 'skip' : 'manager';
        item.category = String(fd.get('category') || 'discussion');
        item.priority = fd.get('priority') === 'on';
        persist();
      }
      ui.editingUpwardId = null;
      render();
      return;
    }

    if (type === 'save-upward-settings') {
      state.upward = state.upward || { items: [], history: [] };
      state.upward.managerName = String(fd.get('managerName') || '').trim() || 'My Manager';
      state.upward.managerCadence = String(fd.get('managerCadence') || 'Weekly');
      state.upward.directorName = String(fd.get('directorName') || '').trim() || 'My Director';
      state.upward.directorCadence = String(fd.get('directorCadence') || 'Monthly');
      persist();
      window.Cadence.Modals.closeModal();
      render();
      toast('Saved Manager & Skip-Level settings.');
      return;
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      if (window.Cadence.Modals.isOpen()) {
        window.Cadence.Modals.closeModal();
      } else {
        closeMobileNav();
      }
      return;
    }

    const tag = (e.target && e.target.tagName || '').toLowerCase();
    const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);

    // Allow Cmd+Enter / Ctrl+Enter inside standup context textareas to submit cleanly
    if (tag === 'textarea' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      const form = e.target.closest && e.target.closest('form[data-form]');
      if (form && (form.dataset.form === 'add-standup' || form.dataset.form === 'edit-standup-inline')) {
        e.preventDefault();
        if (typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        return;
      }
    }

    if (!isEditable && !window.Cadence.Modals.isOpen() && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
      if (undoStack.length > 0) {
        e.preventDefault();
        performUndo();
      }
      return;
    }

    if (isEditable || e.metaKey || e.ctrlKey || e.altKey) {
      return;
    }
    if (window.Cadence.Modals.isOpen()) return;

    if (e.key === '1') navigate('standup');
    else if (e.key === '2') navigate('cadence');
    else if (e.key === '3') navigate('followups');
    else if (e.key === '4') navigate('reminders');
    else if (e.key === '5') navigate('upward');
    else if (e.key === '[') {
      e.preventDefault();
      toggleSidebarCollapse();
    } else if (e.key.toLowerCase() === 'g') {
      e.preventDefault();
      window.Cadence.Modals.openGeminiModal(state, ui.view === 'report' ? ui.reportId : null);
    }
  }

  function init() {
    state = window.Cadence.Storage.loadState();
    applyTheme(getThemePref());
    applySidebarLayout(loadSidebarPref(), false);
    initSidebarResizer();

    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onSystemThemeChange = () => {
        if (getThemePref() === 'system') applyTheme('system');
      };
      if (mq.addEventListener) mq.addEventListener('change', onSystemThemeChange);
      else if (mq.addListener) mq.addListener(onSystemThemeChange);
    }

    document.addEventListener('click', handleClick);
    document.addEventListener('change', handleChange);
    document.addEventListener('input', handleInput);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', handleKeydown);

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshIfDateChanged();
    });
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('focus', refreshIfDateChanged);
    }
    if (typeof setInterval === 'function') {
      setInterval(refreshIfDateChanged, 60000);
    }

    document.getElementById('mobile-menu-btn')?.addEventListener('click', toggleMobileNav);
    document.getElementById('sidebar-close-btn')?.addEventListener('click', closeMobileNav);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileNav);

    document.getElementById('quick-gemini-btn')?.addEventListener('click', () => {
      closeMobileNav();
      window.Cadence.Modals.openGeminiModal(state, ui.view === 'report' ? ui.reportId : null);
    });
    document.getElementById('mobile-gemini-btn')?.addEventListener('click', () => {
      window.Cadence.Modals.openGeminiModal(state, ui.view === 'report' ? ui.reportId : null);
    });
    document.getElementById('sidebar-add-report-btn')?.addEventListener('click', () => {
      closeMobileNav();
      window.Cadence.Modals.openReportModal(state, null);
    });
    document.getElementById('open-sync-btn')?.addEventListener('click', () => {
      closeMobileNav();
      window.Cadence.Modals.openSyncModal(state);
    });

    render();
  }

  window.Cadence.App = {
    init,
    toast,
    saveGeminiImport,
    navigate,
    getThemePref,
    setThemePref,
    toggleTheme,
    performUndo,
    getUndoCount: () => undoStack.length,
    refreshIfDateChanged,
    toggleSidebarCollapse,
    getSidebarPref: () => ({ ...sidebarPref }),
    applySidebarLayout
  };

  document.addEventListener('DOMContentLoaded', init);
})();
