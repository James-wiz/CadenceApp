(function () {
  window.Cadence = window.Cadence || {};

  let state = null;
  const ui = {
    view: 'standup',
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
    upwardTab: 'all',
    upwardDraftAudience: 'manager',
    upwardDraftCategory: 'decision',
    upwardDraftPriority: false,
    editingUpwardId: null,
    showUpwardHistory: false
  };

  const THEME_KEY = 'cadence_theme';
  const SIDEBAR_KEY = 'cadence_sidebar';
  const SB = { def: 268, min: 190, max: 420, collapseAt: 135, expandAt: 115 };
  const MAX_UNDO = 15;
  const undoStack = [];
  let lastRenderedDateISO = '';
  let sidebarPref = { collapsed: false, width: SB.def };

  const clampSidebar = (w) => Math.max(SB.min, Math.min(SB.max, Math.round(Number(w) || SB.def)));

  function loadSidebarPref() {
    try {
      const p = JSON.parse(window.localStorage.getItem(SIDEBAR_KEY) || '');
      const w = Number(p?.width);
      return { collapsed: Boolean(p?.collapsed), width: !isNaN(w) && w >= SB.min && w <= SB.max ? Math.round(w) : SB.def };
    } catch (_) {
      return { collapsed: false, width: SB.def };
    }
  }

  function applySidebarLayout(nextPref, shouldSave) {
    sidebarPref = { collapsed: Boolean(nextPref.collapsed), width: clampSidebar(nextPref.width) };
    if (document.documentElement) {
      document.documentElement.dataset.sidebar = sidebarPref.collapsed ? 'collapsed' : 'expanded';
      document.documentElement.style?.setProperty?.('--sidebar-width', `${sidebarPref.width}px`);
    }
    const btn = document.getElementById('sidebar-collapse-btn');
    if (btn) {
      const label = sidebarPref.collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-expanded', String(!sidebarPref.collapsed));
      btn.setAttribute('title', label);
    }
    if (shouldSave) {
      try { window.localStorage.setItem(SIDEBAR_KEY, JSON.stringify(sidebarPref)); } catch (_) {}
    }
    return sidebarPref;
  }

  const toggleSidebarCollapse = () => applySidebarLayout({ collapsed: !sidebarPref.collapsed, width: sidebarPref.width }, true);

  function initSidebarResizer() {
    const resizer = document.getElementById('sidebar-resizer');
    if (!resizer || typeof resizer.addEventListener !== 'function') return;

    resizer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      document.body?.classList?.add('is-resizing');
      try { resizer.setPointerCapture?.(e.pointerId); } catch (_) {}

      const onMove = (ev) => {
        const x = ev.clientX;
        if (!sidebarPref.collapsed && x < SB.collapseAt) {
          applySidebarLayout({ collapsed: true, width: sidebarPref.width }, false);
        } else if (!sidebarPref.collapsed || x > SB.expandAt) {
          applySidebarLayout({ collapsed: false, width: clampSidebar(x) }, false);
        }
      };
      const onUp = () => {
        document.body?.classList?.remove('is-resizing');
        ['pointermove', 'pointerup', 'pointercancel'].forEach((t, i) => window.removeEventListener(t, i ? onUp : onMove));
        applySidebarLayout(sidebarPref, true);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    });

    resizer.addEventListener('dblclick', () => {
      const collapse = !sidebarPref.collapsed && sidebarPref.width === SB.def;
      applySidebarLayout({ collapsed: collapse, width: SB.def }, true);
    });
  }

  function clearInlineEdits() {
    ui.editingStandupId = ui.editingFollowUpNoteId = ui.editingReminderId = ui.editingUpwardId = null;
  }

  function ensureUpward() {
    state.upward = state.upward || {
      managerName: 'My Manager', managerCadence: 'Weekly',
      directorName: 'My Director', directorCadence: 'Monthly',
      items: [], history: []
    };
    state.upward.items = Array.isArray(state.upward.items) ? state.upward.items : [];
    state.upward.history = Array.isArray(state.upward.history) ? state.upward.history : [];
    return state.upward;
  }

  function updateUndoUI() {
    const btn = document.getElementById('sidebar-undo-btn');
    const lbl = document.getElementById('sidebar-undo-label');
    if (!btn) return;
    if (!undoStack.length) { btn.hidden = true; return; }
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
      uiContext: { view: ui.view, reportId: ui.reportId, upwardTab: ui.upwardTab, reminderFilter: ui.reminderFilter }
    });
    if (undoStack.length > MAX_UNDO) undoStack.shift();
    updateUndoUI();
  }

  function performUndo() {
    if (!undoStack.length) return false;
    const snap = undoStack.pop();
    state = snap.state;
    if (snap.uiContext) {
      ui.view = snap.uiContext.view || ui.view;
      ui.reportId = snap.uiContext.reportId ?? ui.reportId;
      ui.upwardTab = snap.uiContext.upwardTab || ui.upwardTab;
      ui.reminderFilter = snap.uiContext.reminderFilter || ui.reminderFilter;
    }
    clearInlineEdits();
    commitRender(`Undid: ${snap.label}`);
    updateUndoUI();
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
    return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(pref) {
    const resolved = resolveTheme(pref || getThemePref());
    if (document.documentElement) document.documentElement.dataset.theme = resolved;
    const label = resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
    return resolved;
  }

  function setThemePref(pref) {
    const next = pref === 'light' || pref === 'dark' ? pref : 'system';
    try { window.localStorage.setItem(THEME_KEY, next); } catch (_) {}
    return applyTheme(next);
  }

  const toggleTheme = () => setThemePref(resolveTheme(getThemePref()) === 'dark' ? 'light' : 'dark');
  const persist = () => window.Cadence.Storage.saveState(state, () => window.Cadence.Render.renderSyncFooter());

  function render() {
    lastRenderedDateISO = window.Cadence.Utils.toISODate(new Date());
    window.Cadence.Render.renderMain(state, ui);
  }

  function commitRender(msg, toastOpts) {
    persist();
    render();
    if (msg) toast(msg, toastOpts);
  }

  function renderPreservingDraft(inputIds, focusId, mutateFn) {
    const saved = {};
    inputIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) saved[id] = el.value;
    });
    mutateFn();
    render();
    inputIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && id in saved) el.value = saved[id];
    });
    if (focusId) document.getElementById(focusId)?.focus();
  }

  function refreshIfDateChanged() {
    if (!state) return false;
    const nowISO = window.Cadence.Utils.toISODate(new Date());
    if (nowISO === lastRenderedDateISO) return false;
    if (ui.standupDraftDate && ui.standupDraftDate < nowISO) ui.standupDraftDate = '';
    const isEditing = Boolean(ui.editingStandupId || ui.editingFollowUpNoteId || ui.editingReminderId || ui.editingUpwardId);
    if (window.Cadence.Modals.isOpen() || isEditing) return false;

    const quickIds = ['standup-quick-input', 'standup-context-input', 'reminder-quick-input', 'upward-quick-input', 'quick-followup-input'];
    const activeId = document.activeElement?.id;
    renderPreservingDraft(quickIds, quickIds.includes(activeId) ? activeId : null, () => {});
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
      el.style.cssText = 'opacity:0;transform:translateY(6px);transition:opacity 180ms ease,transform 180ms ease;';
      setTimeout(() => el.remove(), 200);
    };

    if (opts.undo) {
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'toast-undo-btn';
      undoBtn.textContent = 'Undo';
      undoBtn.addEventListener('click', (ev) => { ev.stopPropagation(); dismiss(); performUndo(); });
      el.appendChild(undoBtn);
    }

    root.appendChild(el);
    timer = setTimeout(dismiss, opts.duration || (opts.undo ? 7500 : 2800));
  }

  function setMobileNav(open) {
    document.getElementById('sidebar')?.classList.toggle('is-open', open);
    document.getElementById('sidebar-backdrop')?.classList.toggle('is-open', open);
    document.getElementById('mobile-menu-btn')?.setAttribute('aria-expanded', String(open));
  }

  function navigate(view, reportId) {
    ui.view = view;
    if (view === 'report') {
      ui.reportId = reportId || (state.reports.find((r) => !r.archived) || {}).id || null;
      ui.showReportCompleted = false;
    }
    clearInlineEdits();
    setMobileNav(false);
    render();
    document.getElementById('main-content')?.scrollTo({ top: 0 });
  }

  function coveredCadenceForWeek(reportId, weekKey) {
    const Utils = window.Cadence.Utils;
    return state.cadenceItems
      .filter((item) => !item.archived && item.active && Boolean(state.cadenceCompletions[Utils.completionKey(item, reportId, weekKey)]))
      .map((i) => i.title);
  }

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
    const createdFollowUpIds = [];

    draft.items
      .filter((i) => i.selected && i.text.trim())
      .forEach((item) => {
        const fid = Utils.uid('fu');
        state.followUps.unshift({
          id: fid, reportId: report.id, text: item.text.trim(), owner: item.owner || 'report',
          source: 'gemini', originDate: meetingDate, dueHint: item.dueHint || '',
          flagged: Boolean(item.flagged), note: '', done: false, doneAt: null,
          meetingId, createdAt: new Date().toISOString()
        });
        createdFollowUpIds.push(fid);
      });

    state.meetings.unshift({
      id: meetingId, reportId: report.id, date: meetingDate, source: 'gemini',
      summary: (draft.summary || '').trim(), rawNotes: (draft.rawText || '').trim(),
      coveredCadenceTitles: coveredCadenceForWeek(report.id, wk.key),
      createdFollowUpIds, createdAt: new Date().toISOString()
    });

    ui.expandedMeetingIds.add(meetingId);
    persist();
    navigate('report', report.id);
    toast(`Saved ${report.name.split(/\s+/)[0]}’s 1:1 with ${createdFollowUpIds.length} follow-up${createdFollowUpIds.length === 1 ? '' : 's'}.`);
  }

  function copyStandupBrief() {
    const Utils = window.Cadence.Utils;
    const todayISO = Utils.toISODate(new Date());
    const reportsById = new Map(state.reports.map((r) => [r.id, r]));
    const open = state.standup.items.filter((i) => !i.done && (!i.targetDate || i.targetDate <= todayISO));
    const done = state.standup.items.filter((i) => i.done);
    const lines = [`# Daily Standup — ${Utils.formatFullDate(new Date())}`];

    const append = (i, prefix) => {
      const who = i.reportId && reportsById.get(i.reportId) ? ` (${reportsById.get(i.reportId).name})` : '';
      lines.push(`${prefix}${i.text}${who}`);
      if (i.context) String(i.context).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l) => lines.push(`  - ${l}`));
    };
    if (open.length) { lines.push('', '## To Flag Today'); open.forEach((i) => append(i, `- [${i.tag.toUpperCase()}] `)); }
    if (done.length) { lines.push('', '## Raised'); done.forEach((i) => append(i, '- [x] ')); }

    Utils.copyText(lines.join('\n')).then(() => toast('Copied standup brief to clipboard.')).catch(() => toast('Could not copy to clipboard.'));
  }

  function copyRemindersList() {
    const Utils = window.Cadence.Utils;
    const open = (state.reminders || []).filter((r) => !r.done);
    if (!open.length) return;
    const lines = [
      `# Personal Work Reminders — ${Utils.formatFullDate(new Date())}`, '',
      ...open.map((r) => `- [ ] ${r.priority === 'high' ? '[HIGH] ' : ''}${r.text}${r.dueDate ? ` (Due ${Utils.formatDayShort(r.dueDate)})` : ''}`)
    ];
    Utils.copyText(lines.join('\n')).then(() => toast('Copied open reminders to clipboard.')).catch(() => toast('Could not copy to clipboard.'));
  }

  function resetWorkspace(confirmMsg, undoLabel, nextStateFn, toastMsg) {
    if (!window.confirm(confirmMsg)) return;
    pushUndo(undoLabel);
    state = nextStateFn();
    persist();
    window.Cadence.Modals.closeModal();
    navigate('standup');
    toast(toastMsg, { undo: true });
  }

  function toggleField(list, id, field, withDoneAt) {
    const item = (list || []).find((x) => x.id === id);
    if (!item) return;
    item[field] = !item[field];
    if (withDoneAt) item.doneAt = item[field] ? new Date().toISOString() : null;
    commitRender();
  }

  function deleteWithUndo(list, setList, id, undoLabel, toastMsg) {
    pushUndo(undoLabel);
    setList((list || []).filter((x) => x.id !== id));
    commitRender(toastMsg, { undo: true });
  }

  function handleClick(e) {
    if (window.Cadence.Modals.handleGeminiEvent(e, state)) return;
    if (window.Cadence.Modals.handleExportDocEvent(e, state)) return;

    const navBtn = e.target.closest('.nav-item[data-view]');
    if (navBtn) { navigate(navBtn.dataset.view); return; }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const Utils = window.Cadence.Utils;
    const Modals = window.Cadence.Modals;
    const { action, id, reportId } = actionEl.dataset;

    switch (action) {
      case 'close-modal': Modals.closeModal(); break;
      case 'undo-last': setMobileNav(false); performUndo(); break;
      case 'toggle-theme': toast(toggleTheme() === 'dark' ? 'Dark mode enabled.' : 'Light mode enabled.'); break;
      case 'toggle-sidebar-collapse': toggleSidebarCollapse(); break;
      case 'set-theme': setThemePref(actionEl.dataset.themePref || 'system'); Modals.openSyncModal(state); break;
      case 'open-report': navigate('report', reportId); break;
      case 'open-gemini-modal': Modals.openGeminiModal(state, reportId || (ui.view === 'report' ? ui.reportId : null)); break;
      case 'open-cadence-modal': Modals.openCadenceModal(state, null, reportId || null); break;
      case 'edit-cadence-item': Modals.openCadenceModal(state, id, null); break;
      case 'open-report-modal': Modals.openReportModal(state, null); break;
      case 'edit-report-modal': Modals.openReportModal(state, reportId); break;

      case 'dismiss-demo-banner': state.isDemo = false; commitRender(); break;
      case 'start-fresh-keep-templates':
        resetWorkspace('Clear sample direct reports, standup notes, and meetings while keeping the standard weekly/biweekly check-in templates?', 'start fresh', () => {
          const next = window.Cadence.Seed.createEmptyWorkspace(true);
          next.settings.managerName = state.settings.managerName;
          return next;
        }, 'Workspace cleared — check-in templates kept.');
        break;
      case 'clear-all-data':
        resetWorkspace('Reset to a completely blank workspace? Consider downloading a JSON backup first.', 'blank workspace reset', () => window.Cadence.Seed.createEmptyWorkspace(false), 'Workspace reset to blank.');
        break;
      case 'load-demo-workspace':
        resetWorkspace('Replace current workspace with the sample demo dataset?', 'load sample workspace', () => window.Cadence.Seed.createDemoWorkspace(), 'Loaded sample workspace.');
        break;

      // Standup
      case 'select-standup-tag':
        renderPreservingDraft(['standup-quick-input', 'standup-context-input'], 'standup-quick-input', () => { ui.standupDraftTag = actionEl.dataset.tag; });
        break;
      case 'select-standup-date':
        renderPreservingDraft(['standup-quick-input', 'standup-context-input'], 'standup-quick-input', () => {
          const p = actionEl.dataset.preset;
          ui.standupDraftDate = p === 'today' ? '' : p === 'tomorrow' ? Utils.toISODate(Utils.addDays(new Date(), 1)) : actionEl.dataset.date || '';
        });
        break;
      case 'move-standup-today': {
        const it = state.standup.items.find((i) => i.id === id);
        if (it) { it.targetDate = Utils.toISODate(new Date()); commitRender('Moved topic to today’s standup.'); }
        break;
      }
      case 'toggle-standup-item': toggleField(state.standup.items, id, 'done'); break;
      case 'pin-standup-item': toggleField(state.standup.items, id, 'pinned'); break;
      case 'edit-standup-item': ui.editingStandupId = id; render(); break;
      case 'cancel-edit-standup': ui.editingStandupId = null; render(); break;
      case 'delete-standup-item': deleteWithUndo(state.standup.items, (l) => { state.standup.items = l; }, id, 'delete standup item', 'Deleted standup item.'); break;
      case 'promote-standup-item': Modals.openPromoteStandupModal(state, id); break;
      case 'copy-standup-brief': copyStandupBrief(); break;
      case 'toggle-standup-history': ui.showStandupHistory = !ui.showStandupHistory; render(); break;
      case 'wrap-standup': {
        const raised = state.standup.items.filter((i) => i.done);
        if (!raised.length) return;
        pushUndo('standup wrap up');
        const byId = new Map(state.reports.map((r) => [r.id, r]));
        state.standup.history.unshift({
          id: Utils.uid('sth'), date: Utils.toISODate(new Date()),
          items: raised.map((i) => ({ text: i.text, context: i.context || '', tag: i.tag, reportName: i.reportId && byId.get(i.reportId) ? byId.get(i.reportId).name : 'Whole Team' }))
        });
        state.standup.items = state.standup.items.filter((i) => !i.done);
        commitRender(`Wrapped up ${raised.length} raised item${raised.length === 1 ? '' : 's'}. Open items kept for next standup.`, { undo: true });
        break;
      }

      // Cadence
      case 'set-cadence-filter': ui.cadenceFilter = actionEl.dataset.filter; render(); break;
      case 'set-cadence-week': ui.cadenceWeekOffset = Number(actionEl.dataset.offset) || 0; render(); break;
      case 'toggle-cadence-completion': {
        const it = state.cadenceItems.find((i) => i.id === actionEl.dataset.itemId);
        if (!it) return;
        const key = Utils.completionKey(it, reportId, actionEl.dataset.weekKey);
        if (state.cadenceCompletions[key]) delete state.cadenceCompletions[key];
        else state.cadenceCompletions[key] = new Date().toISOString();
        commitRender();
        break;
      }
      case 'quick-toggle-scope': {
        const it = state.cadenceItems.find((i) => i.id === id);
        if (!it) return;
        if (it.scope === 'team') Modals.openCadenceModal(state, it.id, null);
        else { it.scope = 'team'; commitRender('Updated to apply to the Whole Team.'); }
        break;
      }
      case 'archive-cadence-item': {
        const it = state.cadenceItems.find((i) => i.id === id);
        if (it) { pushUndo('archive activity'); it.archived = true; it.active = false; commitRender('Archived completed activity.', { undo: true }); }
        break;
      }
      case 'delete-cadence-item':
        if (window.confirm('Delete this 1:1 agenda item?')) {
          deleteWithUndo(state.cadenceItems, (l) => { state.cadenceItems = l; }, id, 'delete agenda item', 'Deleted 1:1 agenda item.');
        }
        break;

      // Follow-ups
      case 'set-followup-filter': ui.followUpFilter = actionEl.dataset.filter; render(); break;
      case 'set-quick-owner': ui.quickFollowUpOwner = actionEl.dataset.owner; render(); document.getElementById('quick-followup-input')?.focus(); break;
      case 'toggle-followup': toggleField(state.followUps, id, 'done', true); break;
      case 'flag-followup': toggleField(state.followUps, id, 'flagged'); break;
      case 'cycle-followup-owner': {
        const fu = state.followUps.find((f) => f.id === id);
        if (fu) { const order = ['report', 'me', 'both']; fu.owner = order[(order.indexOf(fu.owner) + 1) % order.length]; commitRender(); }
        break;
      }
      case 'edit-followup-note': ui.editingFollowUpNoteId = id; render(); break;
      case 'cancel-followup-note': ui.editingFollowUpNoteId = null; render(); break;
      case 'delete-followup': deleteWithUndo(state.followUps, (l) => { state.followUps = l; }, id, 'delete follow-up', 'Deleted follow-up.'); break;
      case 'toggle-report-completed': ui.showReportCompleted = !ui.showReportCompleted; render(); break;

      // Reminders
      case 'select-reminder-priority':
        renderPreservingDraft(['reminder-quick-input'], 'reminder-quick-input', () => { ui.reminderDraftPriority = actionEl.dataset.priority || 'normal'; });
        break;
      case 'select-reminder-due':
        renderPreservingDraft(['reminder-quick-input'], 'reminder-quick-input', () => {
          const p = actionEl.dataset.preset;
          ui.reminderDraftDue = p === 'none' ? '' : p === 'today' ? Utils.toISODate(new Date()) : p === 'next-week' ? Utils.toISODate(Utils.addDays(new Date(), 7)) : actionEl.dataset.date || '';
        });
        break;
      case 'set-reminder-filter': ui.reminderFilter = actionEl.dataset.filter || 'open'; render(); break;
      case 'toggle-reminder': toggleField(state.reminders, id, 'done', true); break;
      case 'toggle-reminder-priority': {
        const rem = (state.reminders || []).find((r) => r.id === id);
        if (rem) { rem.priority = rem.priority === 'high' ? 'normal' : 'high'; commitRender(); }
        break;
      }
      case 'edit-reminder': ui.editingReminderId = id; render(); break;
      case 'cancel-edit-reminder': ui.editingReminderId = null; render(); break;
      case 'delete-reminder': deleteWithUndo(state.reminders, (l) => { state.reminders = l; }, id, 'delete reminder', 'Deleted reminder.'); break;
      case 'clear-completed-reminders': {
        const count = (state.reminders || []).filter((r) => r.done).length;
        if (count) {
          pushUndo(`clear ${count} completed reminder${count === 1 ? '' : 's'}`);
          state.reminders = (state.reminders || []).filter((r) => !r.done);
          if (ui.reminderFilter === 'done') ui.reminderFilter = 'open';
          commitRender(`Cleared ${count} completed reminder${count === 1 ? '' : 's'}.`, { undo: true });
        }
        break;
      }
      case 'copy-reminders': copyRemindersList(); break;

      // Upward 1:1
      case 'set-upward-tab':
        ui.upwardTab = actionEl.dataset.tab || 'all';
        if (ui.upwardTab === 'manager' || ui.upwardTab === 'skip') ui.upwardDraftAudience = ui.upwardTab;
        render();
        break;
      case 'select-upward-audience':
        renderPreservingDraft(['upward-quick-input'], 'upward-quick-input', () => {
          const aud = actionEl.dataset.audience === 'skip' ? 'skip' : 'manager';
          ui.upwardDraftAudience = aud;
          if (ui.upwardTab !== 'all' && ui.upwardTab !== aud) ui.upwardTab = aud;
        });
        break;
      case 'select-upward-category':
        renderPreservingDraft(['upward-quick-input'], 'upward-quick-input', () => { ui.upwardDraftCategory = actionEl.dataset.category || 'decision'; });
        break;
      case 'toggle-upward-draft-priority':
        renderPreservingDraft(['upward-quick-input'], 'upward-quick-input', () => { ui.upwardDraftPriority = !ui.upwardDraftPriority; });
        break;
      case 'toggle-upward-item': toggleField(state.upward?.items, id, 'done'); break;
      case 'flag-upward-item': toggleField(state.upward?.items, id, 'priority'); break;
      case 'swap-upward-audience': {
        const it = (state.upward?.items || []).find((i) => i.id === id);
        if (it) {
          it.audience = it.audience === 'skip' ? 'manager' : 'skip';
          const lbl = it.audience === 'skip' ? `Skip-Level (${state.upward.directorName || 'My Director'})` : `Manager 1:1 (${state.upward.managerName || 'My Manager'})`;
          commitRender(`Moved topic to ${lbl}.`);
        }
        break;
      }
      case 'edit-upward-item': ui.editingUpwardId = id; render(); break;
      case 'cancel-edit-upward': ui.editingUpwardId = null; render(); break;
      case 'delete-upward-item': if (state.upward) deleteWithUndo(state.upward.items, (l) => { state.upward.items = l; }, id, 'delete upward topic', 'Deleted topic.'); break;
      case 'toggle-upward-history': ui.showUpwardHistory = !ui.showUpwardHistory; render(); break;
      case 'open-export-upward-modal': Modals.openExportDocModal(state, { mode: 'upward', audience: ui.upwardTab || 'all' }); break;
      case 'open-upward-settings': Modals.openUpwardSettingsModal(state); break;
      case 'wrap-upward': {
        const up = state.upward;
        if (!up) break;
        const tab = ui.upwardTab || 'all';
        const discussed = (up.items || []).filter((i) => i.done && (tab === 'all' || i.audience === tab));
        if (!discussed.length) break;
        pushUndo('log discussed upward topics');
        ensureUpward();
        const todayISO = Utils.toISODate(new Date());
        const byAud = new Map();
        discussed.forEach((it) => {
          const aud = it.audience === 'skip' ? 'skip' : 'manager';
          if (!byAud.has(aud)) byAud.set(aud, []);
          byAud.get(aud).push(it);
        });
        byAud.forEach((group, aud) => {
          up.history.unshift({
            id: Utils.uid('uph'), date: todayISO, audience: aud,
            audienceLabel: aud === 'skip' ? up.directorName || 'My Director' : up.managerName || 'My Manager',
            items: group.map((i) => ({ text: i.text, category: i.category || 'discussion', notes: i.notes || '' }))
          });
        });
        const doneIds = new Set(discussed.map((i) => i.id));
        up.items = up.items.filter((i) => !doneIds.has(i.id));
        ui.showUpwardHistory = true;
        commitRender(`Logged ${discussed.length} discussed topic${discussed.length === 1 ? '' : 's'} to history.`, { undo: true });
        break;
      }

      // Report 1:1
      case 'open-export-doc-modal': Modals.openExportDocModal(state, { mode: 'report', reportId: reportId || ui.reportId }); break;
      case 'log-report-session': {
        const report = state.reports.find((r) => r.id === reportId);
        if (!report) return;
        const covered = coveredCadenceForWeek(report.id, Utils.getISOWeekInfo(new Date()).key);
        const mtgId = Utils.uid('mtg');
        state.meetings.unshift({
          id: mtgId, reportId: report.id, date: Utils.toISODate(new Date()), source: 'manual',
          summary: covered.length ? `Completed 1:1 session covering ${covered.length} agenda item${covered.length === 1 ? '' : 's'}.` : 'Logged 1:1 check-in snapshot.',
          rawNotes: '', coveredCadenceTitles: covered, createdFollowUpIds: [], createdAt: new Date().toISOString()
        });
        ui.expandedMeetingIds.add(mtgId);
        commitRender(`Logged today’s 1:1 snapshot for ${report.name.split(/\s+/)[0]}.`);
        break;
      }
      case 'toggle-meeting-expand':
        if (ui.expandedMeetingIds.has(id)) ui.expandedMeetingIds.delete(id);
        else ui.expandedMeetingIds.add(id);
        render();
        break;
      case 'delete-meeting':
        if (window.confirm('Remove this 1:1 archive entry? (Any follow-ups created from it will remain intact.)')) {
          deleteWithUndo(state.meetings, (l) => { state.meetings = l; }, id, 'remove 1:1 archive entry', 'Removed 1:1 archive entry.');
        }
        break;
      case 'delete-report': {
        const rep = state.reports.find((r) => r.id === reportId);
        if (rep && window.confirm(`Remove ${rep.name} from your direct reports?`)) {
          pushUndo(`remove ${rep.name}`);
          rep.archived = true;
          persist();
          Modals.closeModal();
          navigate('standup');
          toast(`Removed ${rep.name}.`, { undo: true });
        }
        break;
      }

      // Sync & File
      case 'export-json': window.Cadence.Storage.exportJsonDownload(state); toast('Downloaded JSON workspace backup.'); break;
      case 'link-new-file':
        window.Cadence.Storage.linkNewFile(state)
          .then((name) => { window.Cadence.Render.renderSyncFooter(); Modals.openSyncModal(state); toast(`Linked and synced to ${name}.`); })
          .catch((err) => { if (err && err.name !== 'AbortError') toast(err.message || 'Could not link file.'); });
        break;
      case 'open-existing-file':
        window.Cadence.Storage.openAndLinkFile()
          .then(({ name, state: loaded }) => { state = loaded; Modals.closeModal(); navigate('standup'); toast(`Loaded and linked ${name}.`); })
          .catch((err) => { if (err && err.name !== 'AbortError') toast(err.message || 'Could not open file.'); });
        break;
      case 'unlink-local-file':
        window.Cadence.Storage.unlinkFile();
        window.Cadence.Render.renderSyncFooter();
        Modals.openSyncModal(state);
        toast('Unlinked local file. Still saving in browser storage.');
        break;
    }
  }

  function syncSegmentedRadios(target) {
    target.closest('.segmented')?.querySelectorAll('.segmented-btn').forEach((lbl) => {
      lbl.classList.toggle('is-active', Boolean(lbl.querySelector('input[type="radio"]')?.checked));
    });
  }

  function handleChange(e) {
    if (window.Cadence.Modals.handleGeminiEvent(e, state)) return;
    if (window.Cadence.Modals.handleExportDocEvent(e, state)) return;

    const target = e.target;
    if (target.id === 'import-json-input' && target.files?.[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state = window.Cadence.Storage.normalizeState(JSON.parse(String(reader.result)));
          persist();
          window.Cadence.Modals.closeModal();
          navigate('standup');
          toast('Workspace restored from JSON backup.');
        } catch (_) { toast('Invalid JSON backup file.'); }
      };
      reader.readAsText(target.files[0]);
      return;
    }

    if (target.id === 'cad-cadence') {
      const bi = document.getElementById('cad-biweekly-field');
      const due = document.getElementById('cad-due-field');
      if (bi) bi.style.display = target.value === 'biweekly' ? '' : 'none';
      if (due) due.style.display = target.value === 'once' ? '' : 'none';
      return;
    }
    if (target.name === 'scope' && target.type === 'radio') {
      const picker = document.getElementById('cad-reports-picker');
      if (picker) picker.style.display = target.value === 'selected' ? '' : 'none';
      syncSegmentedRadios(target);
      return;
    }
    if (target.name === 'dest' && target.type === 'radio') {
      const fu = document.getElementById('promote-followup-fields');
      const cad = document.getElementById('promote-cadence-fields');
      if (fu) fu.style.display = target.value === 'followup' ? '' : 'none';
      if (cad) cad.style.display = target.value === 'cadence' ? '' : 'none';
      syncSegmentedRadios(target);
      return;
    }
    if (target.name === 'targetReportIds' && target.type === 'checkbox') {
      const chip = target.closest('.report-picker-chip');
      if (chip) {
        chip.classList.toggle('is-selected', target.checked);
        const span = chip.querySelector('span');
        if (span) span.textContent = (target.checked ? '✓ ' : '') + span.textContent.replace(/^✓\s*/, '');
      }
      return;
    }
    if (target.name === 'colorIndex' && target.type === 'radio') {
      document.querySelectorAll('#report-color-swatches .avatar').forEach((av) => { av.style.borderColor = 'transparent'; });
      const av = target.parentElement?.querySelector('.avatar');
      if (av) av.style.borderColor = 'var(--ink-primary)';
      return;
    }

    const action = target.closest('[data-action]')?.dataset.action;
    if (action === 'change-standup-report') ui.standupDraftReport = target.value;
    else if (action === 'change-standup-date') {
      const todayISO = window.Cadence.Utils.toISODate(new Date());
      renderPreservingDraft(['standup-quick-input', 'standup-context-input'], 'standup-quick-input', () => {
        ui.standupDraftDate = target.value && target.value !== todayISO ? target.value : '';
      });
    } else if (action === 'change-reminder-category') ui.reminderDraftCategory = target.value || 'general';
    else if (action === 'change-reminder-due') {
      renderPreservingDraft(['reminder-quick-input'], 'reminder-quick-input', () => { ui.reminderDraftDue = target.value || ''; });
    } else if (action === 'set-followup-report-filter') {
      ui.followUpReportFilter = target.value;
      render();
    }
  }

  function handleInput(e) {
    window.Cadence.Modals.handleGeminiEvent(e, state);
  }

  function handleSubmit(e) {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();

    const Utils = window.Cadence.Utils;
    const type = form.dataset.form;
    const fd = new FormData(form);
    const str = (k, def) => String(fd.get(k) || def || '').trim();

    if (type === 'add-standup') {
      const text = str('text');
      if (!text) return;
      const now = new Date();
      const todayISO = Utils.toISODate(now);
      const formDate = str('targetDate');
      const renderedDate = form.dataset.renderedDate || '';
      const targetDate = ui.standupDraftDate || (formDate && renderedDate && formDate !== renderedDate ? formDate : '') || todayISO;
      state.standup.items.unshift({
        id: Utils.uid('st'), text, context: str('context'), tag: ui.standupDraftTag || 'flag',
        reportId: str('reportId') || null, targetDate, pinned: ui.standupDraftTag === 'blocker',
        done: false, createdAt: now.toISOString()
      });
      ui.standupDraftDate = '';
      commitRender(targetDate > todayISO ? `Scheduled for ${Utils.formatStandupDayLabel(targetDate, todayISO)}’s standup.` : null);
      document.getElementById('standup-quick-input')?.focus();
    } else if (type === 'edit-standup-inline') {
      const it = state.standup.items.find((i) => i.id === form.dataset.id);
      const text = str('text');
      if (it && text) { it.text = text; it.context = str('context'); const td = str('targetDate'); if (td) it.targetDate = td; persist(); }
      ui.editingStandupId = null;
      render();
    } else if (type === 'add-quick-followup') {
      const text = str('text');
      const reportId = form.dataset.reportId;
      if (!text || !reportId) return;
      state.followUps.unshift({
        id: Utils.uid('fu'), reportId, text, owner: ui.quickFollowUpOwner || 'report',
        source: 'manual', originDate: Utils.toISODate(new Date()), dueHint: '',
        flagged: false, note: '', done: false, doneAt: null, meetingId: null, createdAt: new Date().toISOString()
      });
      commitRender();
      document.getElementById('quick-followup-input')?.focus();
    } else if (type === 'save-followup-note') {
      const fu = state.followUps.find((f) => f.id === form.dataset.id);
      if (fu) { const t = str('text'); if (t) fu.text = t; fu.note = str('note'); persist(); }
      ui.editingFollowUpNoteId = null;
      render();
    } else if (type === 'save-cadence-item') {
      const title = str('title');
      if (!title) return;
      const scope = str('scope', 'team');
      const cadence = str('cadence', 'weekly');
      const wk = Utils.getISOWeekInfo(new Date());
      const fields = {
        title, notes: str('notes'), cadence, category: str('category', 'checkin'), scope,
        targetReportIds: scope === 'selected' ? fd.getAll('targetReportIds').map(String) : [],
        biweeklyParity: Number(fd.get('biweeklyParity') ?? wk.parity),
        dueDate: cadence === 'once' ? str('dueDate') : ''
      };
      const existing = form.dataset.id && state.cadenceItems.find((i) => i.id === form.dataset.id);
      if (existing) {
        const active = fd.get('active') === 'on';
        Object.assign(existing, fields, { active, archived: !active });
        toast('Updated 1:1 agenda item.');
      } else {
        state.cadenceItems.unshift({ id: Utils.uid('cad'), ...fields, active: true, archived: false, createdAt: new Date().toISOString() });
        toast('Added to 1:1 playbook.');
      }
      persist();
      window.Cadence.Modals.closeModal();
      render();
    } else if (type === 'save-report') {
      const name = str('name');
      if (!name) return;
      const fields = {
        name, role: str('role'), cadence: str('cadence', 'weekly'),
        meetingDay: str('meetingDay', 'Tuesday'), notes: str('notes'), colorIndex: Number(fd.get('colorIndex') || 0)
      };
      const existing = form.dataset.id && state.reports.find((r) => r.id === form.dataset.id);
      if (existing) {
        Object.assign(existing, fields);
        persist();
        window.Cadence.Modals.closeModal();
        render();
        toast(`Updated ${name}.`);
      } else {
        const rep = { id: Utils.uid('rep'), ...fields, archived: false };
        state.reports.push(rep);
        persist();
        window.Cadence.Modals.closeModal();
        navigate('report', rep.id);
        toast(`Added ${name} to your team.`);
      }
    } else if (type === 'promote-standup') {
      const text = str('text');
      if (!text) return;
      const context = str('context');
      if (str('dest', 'followup') === 'followup') {
        const reportId = str('reportId');
        if (!reportId) { toast('Add a direct report first to assign a 1:1 follow-up.'); return; }
        state.followUps.unshift({
          id: Utils.uid('fu'), reportId, text, owner: str('owner', 'report'),
          source: 'standup', originDate: Utils.toISODate(new Date()), dueHint: '',
          flagged: false, note: context || 'Promoted from daily standup.',
          done: false, doneAt: null, meetingId: null, createdAt: new Date().toISOString()
        });
        toast('Promoted to 1:1 follow-up queue.');
      } else {
        const wk = Utils.getISOWeekInfo(new Date());
        state.cadenceItems.unshift({
          id: Utils.uid('cad'), title: text, notes: context || 'Promoted from daily standup.',
          cadence: str('cadence', 'once'), category: 'activity', scope: 'team',
          targetReportIds: [], biweeklyParity: wk.parity, dueDate: '',
          active: true, archived: false, createdAt: new Date().toISOString()
        });
        toast('Added to Whole Team 1:1 agenda.');
      }
      persist();
      window.Cadence.Modals.closeModal();
      render();
    } else if (type === 'save-settings') {
      state.settings.managerName = str('managerName');
      persist();
      toast('Saved workspace settings.');
    } else if (type === 'add-reminder') {
      const text = str('text');
      if (!text) return;
      state.reminders = Array.isArray(state.reminders) ? state.reminders : [];
      state.reminders.unshift({
        id: Utils.uid('rem'), text, notes: '', priority: ui.reminderDraftPriority || 'normal',
        category: str('category') || ui.reminderDraftCategory || 'general',
        dueDate: str('dueDate') || ui.reminderDraftDue || '',
        done: false, doneAt: null, createdAt: new Date().toISOString()
      });
      ui.reminderDraftDue = '';
      ui.reminderDraftPriority = 'normal';
      if (ui.reminderFilter === 'done') ui.reminderFilter = 'open';
      commitRender();
      document.getElementById('reminder-quick-input')?.focus();
    } else if (type === 'edit-reminder-inline') {
      const rem = (state.reminders || []).find((r) => r.id === form.dataset.id);
      if (rem) {
        const t = str('text');
        if (t) rem.text = t;
        Object.assign(rem, { notes: str('notes'), priority: str('priority', 'normal'), category: str('category', 'general'), dueDate: str('dueDate') });
        persist();
      }
      ui.editingReminderId = null;
      render();
    } else if (type === 'add-upward') {
      const text = str('text');
      if (!text) return;
      const up = ensureUpward();
      const aud = ui.upwardTab === 'manager' || ui.upwardTab === 'skip' ? ui.upwardTab : ui.upwardDraftAudience || 'manager';
      up.items.unshift({
        id: Utils.uid('up'), audience: aud, text, notes: '',
        category: ui.upwardDraftCategory || 'decision', priority: Boolean(ui.upwardDraftPriority),
        done: false, createdAt: new Date().toISOString()
      });
      ui.upwardDraftPriority = false;
      commitRender();
      document.getElementById('upward-quick-input')?.focus();
    } else if (type === 'edit-upward-inline') {
      const it = (state.upward?.items || []).find((i) => i.id === form.dataset.id);
      if (it) {
        const t = str('text');
        if (t) it.text = t;
        Object.assign(it, {
          notes: str('notes'), audience: str('audience', 'manager') === 'skip' ? 'skip' : 'manager',
          category: str('category', 'discussion'), priority: fd.get('priority') === 'on'
        });
        persist();
      }
      ui.editingUpwardId = null;
      render();
    } else if (type === 'save-upward-settings') {
      const up = ensureUpward();
      Object.assign(up, {
        managerName: str('managerName') || 'My Manager', managerCadence: str('managerCadence', 'Weekly'),
        directorName: str('directorName') || 'My Director', directorCadence: str('directorCadence', 'Monthly')
      });
      persist();
      window.Cadence.Modals.closeModal();
      render();
      toast('Saved Manager & Skip-Level settings.');
    }
  }

  function handleKeydown(e) {
    if (e.key === 'Escape') {
      if (window.Cadence.Modals.isOpen()) window.Cadence.Modals.closeModal();
      else setMobileNav(false);
      return;
    }

    const tag = (e.target?.tagName || '').toLowerCase();
    const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(e.target?.isContentEditable);

    if (tag === 'textarea' && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      const form = e.target.closest?.('form[data-form]');
      if (form && (form.dataset.form === 'add-standup' || form.dataset.form === 'edit-standup-inline')) {
        e.preventDefault();
        if (typeof form.requestSubmit === 'function') form.requestSubmit();
        else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
      return;
    }

    if (!isEditable && !window.Cadence.Modals.isOpen() && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
      if (undoStack.length) { e.preventDefault(); performUndo(); }
      return;
    }
    if (isEditable || e.metaKey || e.ctrlKey || e.altKey || window.Cadence.Modals.isOpen()) return;

    const views = { 1: 'standup', 2: 'cadence', 3: 'followups', 4: 'reminders', 5: 'upward' };
    if (views[e.key]) navigate(views[e.key]);
    else if (e.key === '[') { e.preventDefault(); toggleSidebarCollapse(); }
    else if (e.key.toLowerCase() === 'g') {
      e.preventDefault();
      window.Cadence.Modals.openGeminiModal(state, ui.view === 'report' ? ui.reportId : null);
    }
  }

  function init() {
    state = window.Cadence.Storage.loadState();
    applyTheme(getThemePref());
    applySidebarLayout(loadSidebarPref(), false);
    initSidebarResizer();

    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mq) {
      const onChange = () => { if (getThemePref() === 'system') applyTheme('system'); };
      mq.addEventListener ? mq.addEventListener('change', onChange) : mq.addListener?.(onChange);
    }

    document.addEventListener('click', handleClick);
    document.addEventListener('change', handleChange);
    document.addEventListener('input', handleInput);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshIfDateChanged(); });
    window.addEventListener?.('focus', refreshIfDateChanged);
    if (typeof setInterval === 'function') setInterval(refreshIfDateChanged, 60000);

    document.getElementById('mobile-menu-btn')?.addEventListener('click', () => {
      setMobileNav(!document.getElementById('sidebar')?.classList.contains('is-open'));
    });
    document.getElementById('sidebar-close-btn')?.addEventListener('click', () => setMobileNav(false));
    document.getElementById('sidebar-backdrop')?.addEventListener('click', () => setMobileNav(false));

    const openGemini = () => { setMobileNav(false); window.Cadence.Modals.openGeminiModal(state, ui.view === 'report' ? ui.reportId : null); };
    document.getElementById('quick-gemini-btn')?.addEventListener('click', openGemini);
    document.getElementById('mobile-gemini-btn')?.addEventListener('click', openGemini);
    document.getElementById('sidebar-add-report-btn')?.addEventListener('click', () => { setMobileNav(false); window.Cadence.Modals.openReportModal(state, null); });
    document.getElementById('open-sync-btn')?.addEventListener('click', () => { setMobileNav(false); window.Cadence.Modals.openSyncModal(state); });

    render();
  }

  window.Cadence.App = {
    init, toast, saveGeminiImport, navigate, getThemePref, setThemePref, toggleTheme,
    performUndo, getUndoCount: () => undoStack.length, refreshIfDateChanged,
    toggleSidebarCollapse, getSidebarPref: () => ({ ...sidebarPref }), applySidebarLayout
  };

  document.addEventListener('DOMContentLoaded', init);
})();
