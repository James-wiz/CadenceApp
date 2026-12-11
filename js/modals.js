(function () {
  window.Cadence = window.Cadence || {};

  let activeModal = null;
  let geminiDraft = null;
  let exportDraft = null;

  const esc = (s) => window.Cadence.Utils.escapeHtml(s);
  const selectOpts = (pairs, sel) =>
    pairs.map(([v, l]) => `<option value="${esc(v)}" ${sel === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const modalHeader = (title, sub) => `
    <div class="modal-header">
      <div><h2>${title}</h2><p>${sub}</p></div>
      <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
    </div>`;
  const modalFooter = (rightHtml, leftHtml, extraCls) => `
    <div class="modal-footer${extraCls ? ' ' + extraCls : ''}">
      ${leftHtml || ''}
      <div class="modal-footer-right">${rightHtml}</div>
    </div>`;
  const segmentedRadio = (name, opts, sel) => `
    <div class="segmented" style="width:fit-content;">
      ${opts
        .map(
          ([val, lbl]) =>
            `<label class="segmented-btn ${sel === val ? 'is-active' : ''}" style="cursor:pointer;"><input type="radio" name="${name}" value="${val}" ${sel === val ? 'checked' : ''} style="display:none;" />${lbl}</label>`
        )
        .join('')}
    </div>`;

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    activeModal = geminiDraft = exportDraft = null;
  }

  function openDialog(html, wide) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const sizeClass = wide === 'export' ? 'modal-wide modal-export' : wide ? 'modal-wide' : '';
    root.innerHTML = `<div class="modal-overlay" data-action="close-modal"></div><div class="modal-dialog ${sizeClass}" role="dialog" aria-modal="true">${html}</div>`;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    const firstFocus = root.querySelector('input:not([type="hidden"]), textarea, select');
    if (firstFocus) setTimeout(() => firstFocus.focus(), 30);
  }

  // 1. IMPORT GEMINI 1:1 SUMMARY MODAL
  function openGeminiModal(state, defaultReportId) {
    const active = state.reports.filter((r) => !r.archived);
    if (!active.length) {
      window.Cadence.App.toast('Add at least one direct report before importing a Gemini 1:1 summary.');
      openReportModal(state, null);
      return;
    }
    geminiDraft = {
      reportId: active.some((r) => r.id === defaultReportId) ? defaultReportId : active[0].id,
      date: window.Cadence.Utils.toISODate(new Date()),
      managerName: state.settings.managerName || '',
      rawText: '',
      summary: '',
      sectionFound: false,
      items: []
    };
    activeModal = 'gemini';
    renderGeminiModal(state);
  }

  function renderGeminiModal(state) {
    const active = state.reports.filter((r) => !r.archived);
    const report = active.find((r) => r.id === geminiDraft.reportId) || active[0];
    const reportFirst = report ? report.name.split(/\s+/)[0] : 'Report';
    const selectedCount = geminiDraft.items.filter((i) => i.selected && i.text.trim()).length;

    const previewHtml = geminiDraft.items.length
      ? geminiDraft.items
          .map((item, idx) => {
            const ownerLabel = item.owner === 'me' ? 'Me' : item.owner === 'both' ? 'Shared' : reportFirst;
            const ownerCls = item.owner === 'me' ? 'tag-slate' : item.owner === 'both' ? 'tag-primary' : 'tag-outline';
            return `
              <div class="parsed-item-row ${item.selected ? '' : 'is-excluded'}">
                <button type="button" class="check-toggle ${item.selected ? 'is-checked' : ''}" data-gemini-action="toggle-item" data-index="${idx}" aria-label="Include item">${window.Cadence.Render.ICONS.check}</button>
                <div class="parsed-item-main">
                  <input type="text" class="parsed-item-input" value="${esc(item.text)}" data-gemini-input="item-text" data-index="${idx}" />
                  <div class="parsed-item-controls">
                    <button type="button" class="tag ${ownerCls}" style="cursor:pointer;border:none;" data-gemini-action="cycle-owner" data-index="${idx}" title="Click to change owner">Owner: ${esc(ownerLabel)}</button>
                    <button type="button" class="tag ${item.flagged ? 'tag-danger' : 'tag-outline'}" style="cursor:pointer;" data-gemini-action="toggle-flag" data-index="${idx}">${item.flagged ? '★ Priority' : 'Flag Priority'}</button>
                    ${item.dueHint ? `<span class="tag tag-amber">${esc(item.dueHint)}</span>` : ''}
                  </div>
                </div>
              </div>`;
          })
          .join('')
      : '<div style="padding:14px;text-align:center;font-size:13px;color:var(--ink-muted);">Paste Gemini’s meeting notes or “Suggested next steps” above to automatically extract follow-ups.</div>';

    const html = `
      ${modalHeader('Import Gemini 1:1 Summary', 'Paste Google Meet “Notes by Gemini” or any bulleted action items to track follow-ups for future weeks.')}
      <div class="modal-body">
        <div class="field-grid" style="grid-template-columns:1.2fr 0.9fr 1fr;">
          <div class="field"><label for="gemini-report-select">Direct Report</label><select id="gemini-report-select" class="select" data-gemini-input="reportId">${selectOpts(active.map((r) => [r.id, r.name]), geminiDraft.reportId)}</select></div>
          <div class="field"><label for="gemini-date-input">1:1 Meeting Date</label><input id="gemini-date-input" type="date" class="input" value="${esc(geminiDraft.date)}" data-gemini-input="date" /></div>
          <div class="field"><label for="gemini-manager-input">Your Name (optional)</label><input id="gemini-manager-input" type="text" class="input" placeholder="e.g. James" value="${esc(geminiDraft.managerName)}" data-gemini-input="managerName" /></div>
        </div>
        <div class="field">
          <div class="row-gap-sm" style="justify-content:space-between;">
            <label for="gemini-raw-textarea">Paste Gemini Meeting Summary / Action Items</label>
            <div class="row-gap-sm">
              <button type="button" class="btn btn-xs btn-secondary" data-gemini-action="load-sample">Try Sample Gemini Notes</button>
              ${geminiDraft.rawText ? '<button type="button" class="btn btn-xs btn-ghost" data-gemini-action="clear-raw">Clear</button>' : ''}
            </div>
          </div>
          <textarea id="gemini-raw-textarea" class="textarea textarea-mono" rows="6" placeholder="Paste the full Gemini Meet notes or just the 'Suggested next steps' bullets here…" data-gemini-input="rawText">${esc(geminiDraft.rawText)}</textarea>
        </div>
        <div class="field">
          <div class="row-gap-sm" style="justify-content:space-between;">
            <label>Extracted Follow-up Items (${selectedCount} selected)</label>
            <div class="row-gap-sm">
              ${geminiDraft.sectionFound ? '<span class="tag tag-primary">Matched “Suggested next steps”</span>' : geminiDraft.items.length ? '<span class="tag">Parsed bullet lines</span>' : ''}
              <button type="button" class="btn btn-xs btn-ghost" data-gemini-action="add-manual-item">+ Add Row</button>
            </div>
          </div>
          <div id="gemini-parsed-list" class="parsed-preview-box">${previewHtml}</div>
        </div>
        <div class="field">
          <label for="gemini-summary-input">Archived Meeting Summary (optional)</label>
          <textarea id="gemini-summary-input" class="textarea" rows="2" style="min-height:64px;" placeholder="Brief summary saved to this person’s 1:1 archive…" data-gemini-input="summary">${esc(geminiDraft.summary)}</textarea>
        </div>
      </div>
      ${modalFooter(
        `<button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
         <button id="gemini-save-btn" type="button" class="btn btn-primary" data-gemini-action="save" ${selectedCount === 0 && !geminiDraft.summary.trim() ? 'disabled style="opacity:0.55;"' : ''}>Save 1:1 &amp; Add ${selectedCount} Follow-up${selectedCount === 1 ? '' : 's'}</button>`,
        '<span class="field-hint">Items carry into future weeks until checked off.</span>'
      )}`;

    const existing = document.querySelector('#modal-root .modal-dialog');
    if (existing && activeModal === 'gemini') {
      const activeEl = document.activeElement;
      const activeId = activeEl?.id;
      const selStart = activeEl && 'selectionStart' in activeEl ? activeEl.selectionStart : null;
      const selEnd = activeEl && 'selectionEnd' in activeEl ? activeEl.selectionEnd : null;
      existing.innerHTML = html;
      const nextFocus = activeId && document.getElementById(activeId);
      if (nextFocus) {
        nextFocus.focus();
        if (selStart != null && 'setSelectionRange' in nextFocus) {
          try { nextFocus.setSelectionRange(selStart, selEnd); } catch (_) {}
        }
      }
    } else {
      openDialog(html, true);
    }
  }

  function reparseGemini(state) {
    const report = state.reports.find((r) => r.id === geminiDraft.reportId);
    const parsed = window.Cadence.Parser.parseGeminiNotes(geminiDraft.rawText, {
      reportName: report ? report.name : '',
      managerName: geminiDraft.managerName
    });
    if (parsed.detectedDate) geminiDraft.date = parsed.detectedDate;
    Object.assign(geminiDraft, { summary: parsed.summary, sectionFound: parsed.sectionFound, items: parsed.items });
    renderGeminiModal(state);
  }

  function updateGeminiSaveButton() {
    const btn = geminiDraft && document.getElementById('gemini-save-btn');
    if (!btn) return;
    const count = geminiDraft.items.filter((i) => i.selected && i.text.trim()).length;
    const disabled = count === 0 && !geminiDraft.summary.trim();
    btn.disabled = disabled;
    btn.style.opacity = disabled ? '0.55' : '';
    btn.textContent = `Save 1:1 & Add ${count} Follow-up${count === 1 ? '' : 's'}`;
  }

  function handleGeminiEvent(e, state) {
    if (!geminiDraft) return false;
    const actionEl = e.target.closest('[data-gemini-action]');
    if (actionEl && e.type === 'click') {
      const act = actionEl.dataset.geminiAction;
      const item = geminiDraft.items[Number(actionEl.dataset.index)];
      if (act === 'load-sample') {
        const rep = state.reports.find((r) => r.id === geminiDraft.reportId);
        geminiDraft.rawText = window.Cadence.Parser.getSampleGeminiNotes(rep ? rep.name : 'Maya Chen', geminiDraft.managerName);
        reparseGemini(state);
      } else if (act === 'clear-raw') {
        Object.assign(geminiDraft, { rawText: '', summary: '', items: [], sectionFound: false });
        renderGeminiModal(state);
      } else if (act === 'toggle-item' && item) {
        item.selected = !item.selected;
        renderGeminiModal(state);
      } else if (act === 'cycle-owner' && item) {
        const order = ['report', 'me', 'both'];
        item.owner = order[(order.indexOf(item.owner) + 1) % order.length];
        renderGeminiModal(state);
      } else if (act === 'toggle-flag' && item) {
        item.flagged = !item.flagged;
        renderGeminiModal(state);
      } else if (act === 'add-manual-item') {
        geminiDraft.items.push({ id: window.Cadence.Utils.uid('parsed'), text: '', owner: 'report', dueHint: '', flagged: false, selected: true });
        renderGeminiModal(state);
        const inputs = document.querySelectorAll('[data-gemini-input="item-text"]');
        if (inputs.length) inputs[inputs.length - 1].focus();
      } else if (act === 'save') {
        window.Cadence.App.saveGeminiImport(geminiDraft);
        closeModal();
      }
      return true;
    }

    const inputEl = e.target.closest('[data-gemini-input]');
    if (inputEl && (e.type === 'input' || e.type === 'change')) {
      const field = inputEl.dataset.geminiInput;
      if (field === 'reportId' || field === 'rawText') {
        geminiDraft[field] = inputEl.value;
        reparseGemini(state);
      } else if (field === 'managerName') {
        geminiDraft.managerName = inputEl.value;
        if (geminiDraft.rawText.trim()) reparseGemini(state);
      } else if (field === 'date') {
        geminiDraft.date = inputEl.value;
      } else if (field === 'summary') {
        geminiDraft.summary = inputEl.value;
        updateGeminiSaveButton();
      } else if (field === 'item-text') {
        const it = geminiDraft.items[Number(inputEl.dataset.index)];
        if (it) { it.text = inputEl.value; updateGeminiSaveButton(); }
      }
      return true;
    }
    return false;
  }

  // 2. ADD / EDIT CADENCE & CHECK-IN ITEM MODAL
  function openCadenceModal(state, itemId, preselectedReportId) {
    const wk = window.Cadence.Utils.getISOWeekInfo(new Date());
    const existing = itemId ? state.cadenceItems.find((i) => i.id === itemId) : null;
    const active = state.reports.filter((r) => !r.archived);
    const data = existing
      ? { ...existing, targetReportIds: [...(existing.targetReportIds || [])] }
      : {
          id: null, title: '', notes: '', cadence: 'weekly', category: 'checkin',
          scope: preselectedReportId ? 'selected' : 'team',
          targetReportIds: preselectedReportId ? [preselectedReportId] : [],
          biweeklyParity: wk.parity, dueDate: '', active: true
        };
    activeModal = 'cadence';

    const chips = active
      .map((r) => {
        const sel = data.targetReportIds.includes(r.id);
        return `<label class="report-picker-chip ${sel ? 'is-selected' : ''}"><input type="checkbox" name="targetReportIds" value="${esc(r.id)}" ${sel ? 'checked' : ''} style="display:none;" /><span>${sel ? '✓ ' : ''}${esc(r.name)}</span></label>`;
      })
      .join('');

    openDialog(`
      ${modalHeader(existing ? 'Edit 1:1 Agenda Item' : 'New 1:1 Agenda or Check-in Item', 'Prepopulate recurring metrics, biweekly topics, or upcoming trainings and choose whether they apply to the whole team.')}
      <form data-form="save-cadence-item" data-id="${esc(data.id || '')}">
        <div class="modal-body">
          <div class="field"><label for="cad-title">Title</label><input id="cad-title" name="title" type="text" class="input" required placeholder="e.g. Weekly KPI Metrics Review or Upcoming Security Training" value="${esc(data.title)}" /></div>
          <div class="field"><label for="cad-notes">Talking Points / Context (optional)</label><textarea id="cad-notes" name="notes" class="textarea" rows="2" style="min-height:68px;" placeholder="What do you want to cover or verify in 1:1s?">${esc(data.notes || '')}</textarea></div>
          <div class="field-grid">
            <div class="field"><label for="cad-cadence">Cadence</label><select id="cad-cadence" name="cadence" class="select">${selectOpts([['weekly', 'Weekly (every 1:1 week)'], ['biweekly', 'Biweekly (every 2 weeks)'], ['once', 'One-off (Training / Activity until done)']], data.cadence)}</select></div>
            <div class="field"><label for="cad-category">Category</label><select id="cad-category" name="category" class="select">${selectOpts([['metrics', 'Metrics'], ['checkin', 'Standing Check-in'], ['training', 'Upcoming Training'], ['activity', 'Team Activity'], ['goal', 'Career / Goal']], data.category)}</select></div>
          </div>
          <div id="cad-biweekly-field" class="field" style="${data.cadence === 'biweekly' ? '' : 'display:none;'}">
            <label for="cad-parity">Biweekly Schedule</label>
            <select id="cad-parity" name="biweeklyParity" class="select">${selectOpts([[String(wk.parity), `Due this week (W${wk.week}) & every other week`], [String((wk.parity + 1) % 2), `Starts next week (W${wk.week + 1}) & every other week`]], String(data.biweeklyParity === wk.parity ? wk.parity : (wk.parity + 1) % 2))}</select>
          </div>
          <div id="cad-due-field" class="field" style="${data.cadence === 'once' ? '' : 'display:none;'}"><label for="cad-due">Target Completion Date (optional)</label><input id="cad-due" name="dueDate" type="date" class="input" value="${esc(data.dueDate || '')}" /></div>
          <div class="field">
            <label>Applies To</label>
            ${segmentedRadio('scope', [['team', 'Whole Team'], ['selected', 'Specific Reports']], data.scope)}
            <span class="field-hint">Whole Team items automatically appear in every active direct report’s 1:1 workspace.</span>
          </div>
          <div id="cad-reports-picker" class="field" style="${data.scope === 'selected' ? '' : 'display:none;'}">
            <label>Select Direct Reports</label>
            <div class="toggle-pills">${chips || '<span class="field-hint">Add direct reports first to target individuals.</span>'}</div>
          </div>
          ${existing ? `<div class="field"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:500;"><input type="checkbox" name="active" ${data.active && !data.archived ? 'checked' : ''} /><span>Active in 1:1 agendas</span></label></div>` : ''}
        </div>
        ${modalFooter(`<button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add to 1:1 Playbook'}</button>`)}
      </form>`, false);
  }

  // 3. ADD / EDIT DIRECT REPORT MODAL
  function openReportModal(state, reportId) {
    const Utils = window.Cadence.Utils;
    const existing = reportId ? state.reports.find((r) => r.id === reportId) : null;
    const data = existing || { id: null, name: '', role: '', cadence: 'weekly', meetingDay: 'Tuesday', colorIndex: state.reports.length % Utils.AVATAR_PALETTES.length, notes: '' };
    activeModal = 'report';

    const swatches = Utils.AVATAR_PALETTES.map(
      (_, idx) => `<label style="cursor:pointer;display:inline-flex;align-items:center;"><input type="radio" name="colorIndex" value="${idx}" ${Number(data.colorIndex) === idx ? 'checked' : ''} style="display:none;" /><span class="avatar avatar-sm avatar-tone-${idx}" style="border:2px solid ${Number(data.colorIndex) === idx ? 'var(--ink-primary)' : 'transparent'};">${esc(Utils.initials(data.name || 'AB'))}</span></label>`
    ).join('');

    openDialog(`
      ${modalHeader(existing ? `Edit ${esc(existing.name)}` : 'Add Direct Report', 'Each direct report gets a dedicated 1:1 workspace with prior-week Gemini follow-ups and whole-team check-ins.')}
      <form data-form="save-report" data-id="${esc(data.id || '')}">
        <div class="modal-body">
          <div class="field-grid">
            <div class="field"><label for="rep-name">Full Name</label><input id="rep-name" name="name" type="text" class="input" required placeholder="e.g. Jordan Rivera" value="${esc(data.name)}" /></div>
            <div class="field"><label for="rep-role">Role / Title (optional)</label><input id="rep-role" name="role" type="text" class="input" placeholder="e.g. Support Engineer" value="${esc(data.role || '')}" /></div>
          </div>
          <div class="field-grid">
            <div class="field"><label for="rep-cadence">1:1 Cadence</label><select id="rep-cadence" name="cadence" class="select">${selectOpts([['weekly', 'Weekly'], ['biweekly', 'Biweekly']], data.cadence)}</select></div>
            <div class="field"><label for="rep-day">Usual 1:1 Day</label><select id="rep-day" name="meetingDay" class="select">${selectOpts(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => [d, d]), data.meetingDay)}</select></div>
          </div>
          <div class="field"><label for="rep-notes">Quick Context Note (optional)</label><input id="rep-notes" name="notes" type="text" class="input" placeholder="e.g. Leading Q4 escalation handoff" value="${esc(data.notes || '')}" /></div>
          <div class="field"><label>Badge Color</label><div class="row-gap-sm" id="report-color-swatches">${swatches}</div></div>
        </div>
        ${modalFooter(
          `<button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Direct Report'}</button>`,
          existing ? `<button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-report" data-report-id="${esc(existing.id)}">Remove Report</button>` : ''
        )}
      </form>`, false);
  }

  // 4. PROMOTE STANDUP ITEM MODAL
  function openPromoteStandupModal(state, standupItemId) {
    const item = state.standup.items.find((i) => i.id === standupItemId);
    if (!item) return;
    const active = state.reports.filter((r) => !r.archived);
    const toCadence = active.length === 0;
    activeModal = 'promote';

    openDialog(`
      ${modalHeader('Promote Standup Item', 'Turn this standup flag into a tracked 1:1 follow-up or a recurring team agenda item.')}
      <form data-form="promote-standup" data-id="${esc(item.id)}">
        <div class="modal-body">
          <div class="field"><label for="promote-text">Topic Title</label><input id="promote-text" name="text" type="text" class="input" required value="${esc(item.text)}" /></div>
          <div class="field"><label for="promote-context">Context / Notes (optional)</label><textarea id="promote-context" name="context" class="textarea" rows="3" style="min-height:72px;" placeholder="Additional context or talking points…">${esc(item.context || '')}</textarea></div>
          <div class="field"><label>Destination</label>${segmentedRadio('dest', [['followup', '1:1 Follow-up'], ['cadence', 'Whole Team Agenda Item']], toCadence ? 'cadence' : 'followup')}</div>
          <div id="promote-followup-fields" class="field-grid" style="${toCadence ? 'display:none;' : ''}">
            <div class="field"><label for="promote-report">Direct Report</label><select id="promote-report" name="reportId" class="select">${active.length ? selectOpts(active.map((r) => [r.id, r.name]), item.reportId) : '<option value="">Add a direct report first</option>'}</select></div>
            <div class="field"><label for="promote-owner">Owner</label><select id="promote-owner" name="owner" class="select">${selectOpts([['report', 'Direct Report'], ['me', 'Me'], ['both', 'Shared']], 'report')}</select></div>
          </div>
          <div id="promote-cadence-fields" class="field" style="${toCadence ? '' : 'display:none;'}">
            <label for="promote-cadence-type">Cadence</label>
            <select id="promote-cadence-type" name="cadence" class="select">${selectOpts([['once', 'One-off Training / Activity (until everyone covered)'], ['weekly', 'Weekly 1:1 Check-in'], ['biweekly', 'Biweekly 1:1 Check-in']], 'once')}</select>
          </div>
        </div>
        ${modalFooter('<button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Promote Item</button>')}
      </form>`, false);
  }

  // 5. DATA, SYNC & WORKSPACE SETTINGS MODAL
  function openSyncModal(state) {
    const Storage = window.Cadence.Storage;
    const status = Storage.getSyncStatus();
    const canFileSync = Storage.supportsFileSync();
    const themePref = window.Cadence.App.getThemePref ? window.Cadence.App.getThemePref() : 'system';
    activeModal = 'sync';

    openDialog(`
      ${modalHeader('Local Storage, File Sync &amp; Settings', 'Zero database required. Everything saves automatically to your browser, with optional local JSON file sync and instant backups.')}
      <div class="modal-body">
        <div class="sync-option-card">
          <div><h3>Appearance</h3><p>Choose Light or Dark theme, or follow your Mac’s system setting automatically.</p></div>
          <div class="segmented" role="group" aria-label="Theme preference">
            ${[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<button type="button" class="segmented-btn ${themePref === v ? 'is-active' : ''}" data-action="set-theme" data-theme-pref="${v}">${l}</button>`).join('')}
          </div>
        </div>
        <form data-form="save-settings" class="sync-option-card">
          <div style="flex:1;min-width:220px;"><h3>Your Name (Gemini Parser Helper)</h3><p>Helps Cadence automatically distinguish “Me” commitments vs direct report commitments when pasting Gemini notes.</p></div>
          <div class="row-gap-sm"><input type="text" name="managerName" class="input" style="width:170px;" placeholder="e.g. James" value="${esc(state.settings.managerName || '')}" /><button type="submit" class="btn btn-secondary btn-sm">Save</button></div>
        </form>
        <div class="sync-option-card">
          <div>
            <h3>One-Click Local JSON File Sync</h3>
            <p>${
              status.fileName
                ? `Currently auto-syncing every change to <strong>${esc(status.fileName)}</strong>. Store this file inside Google Drive or iCloud to sync across machines.`
                : canFileSync
                ? 'Link a local <code>cadence-workspace.json</code> file on your computer (for example inside Google Drive) so every change writes directly to disk.'
                : 'Live file auto-sync requires opening Cadence via <code>localhost</code> (run <code>./start.sh</code>) or HTTPS in Chrome/Edge. Browser storage and JSON Export/Import work right now.'
            }</p>
          </div>
          <div class="row-gap-sm">
            ${
              status.fileName
                ? '<button type="button" class="btn btn-secondary btn-sm" data-action="unlink-local-file">Unlink File</button>'
                : canFileSync
                ? '<button type="button" class="btn btn-primary btn-sm" data-action="link-new-file">Create &amp; Link File</button><button type="button" class="btn btn-secondary btn-sm" data-action="open-existing-file">Open Linked File</button>'
                : '<span class="tag tag-outline">Run via localhost for live sync</span>'
            }
          </div>
        </div>
        <div class="sync-option-card">
          <div><h3>Portable JSON Backup &amp; Restore</h3><p>Download a complete snapshot of your standups, check-in templates, team roster, and Gemini 1:1 archives at any time.</p></div>
          <div class="row-gap-sm">
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-json">Download JSON</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;"><span>Import JSON</span><input id="import-json-input" type="file" accept="application/json,.json" style="display:none;" /></label>
          </div>
        </div>
        <div class="sync-option-card">
          <div><h3>Workspace Reset &amp; Sample Data</h3><p>Clear sample people and meetings while keeping prepopulated weekly/biweekly templates, or reload demo data to explore.</p></div>
          <div class="row-gap-sm">
            <button type="button" class="btn btn-secondary btn-sm" data-action="start-fresh-keep-templates">Start Fresh (Keep Templates)</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="load-demo-workspace">Load Demo Data</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-action="clear-all-data">Blank Workspace</button>
          </div>
        </div>
      </div>
      ${modalFooter('<button type="button" class="btn btn-primary" data-action="close-modal">Done</button>', '<span class="field-hint">Shortcuts: 1–5 Views · G Import Gemini · ⌘Z Undo</span>')}`, true);
  }

  // 6. UPWARD 1:1 & SKIP-LEVEL SETTINGS MODAL
  function openUpwardSettingsModal(state) {
    const up = state.upward || {};
    const cadOpts = ['Weekly', 'Biweekly', 'Monthly', 'Quarterly'].map((c) => [c, c]);
    activeModal = 'upward-settings';

    openDialog(`
      ${modalHeader('Manager &amp; Skip-Level Settings', 'Personalize your manager and director names and how often you meet with each.')}
      <form data-form="save-upward-settings">
        <div class="modal-body">
          <div class="field-grid">
            <div class="field"><label for="up-manager-name">Manager Name / Label</label><input id="up-manager-name" name="managerName" type="text" class="input" placeholder="e.g. Sarah Park" value="${esc(up.managerName || 'My Manager')}" /></div>
            <div class="field"><label for="up-manager-cadence">Manager 1:1 Cadence</label><select id="up-manager-cadence" name="managerCadence" class="select">${selectOpts(cadOpts, up.managerCadence || 'Weekly')}</select></div>
          </div>
          <div class="field-grid">
            <div class="field"><label for="up-director-name">Director / Skip-Level Name</label><input id="up-director-name" name="directorName" type="text" class="input" placeholder="e.g. David Kim" value="${esc(up.directorName || 'My Director')}" /></div>
            <div class="field"><label for="up-director-cadence">Skip-Level Cadence</label><select id="up-director-cadence" name="directorCadence" class="select">${selectOpts(cadOpts, up.directorCadence || 'Monthly')}</select></div>
          </div>
        </div>
        ${modalFooter('<button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save Settings</button>')}
      </form>`, false);
  }

  // 7. EXPORT 1:1 DOC MODAL
  function openExportDocModal(state, config) {
    const cfg = config || {};
    const isUpward = cfg.mode === 'upward';
    let chosenId = null;
    if (!isUpward) {
      const active = (state.reports || []).filter((r) => !r.archived);
      if (!active.length) {
        window.Cadence.App.toast('Add at least one direct report before exporting a 1:1 doc.');
        return;
      }
      chosenId = active.some((r) => r.id === cfg.reportId) ? cfg.reportId : active[0].id;
    }
    exportDraft = {
      mode: isUpward ? 'upward' : 'report',
      reportId: chosenId,
      audience: isUpward ? cfg.audience || 'all' : 'all',
      includeCurrent: true,
      includeCompleted: false,
      historyRange: 'all',
      historySort: 'newest',
      includeRawNotes: false,
      previewTab: 'formatted'
    };
    activeModal = 'export-doc';
    renderExportDocModal(state, false);
  }

  function buildCurrentExportDoc(state) {
    if (!exportDraft) return null;
    const Exporter = window.Cadence.Exporter;
    return exportDraft.mode === 'upward'
      ? Exporter.buildUpwardDocument(state, exportDraft)
      : Exporter.buildReportDocument(state, exportDraft);
  }

  function renderExportDocModal(state, preserveScroll) {
    const doc = buildCurrentExportDoc(state);
    if (!doc) return;
    const Exporter = window.Cadence.Exporter;
    const ICONS = window.Cadence.Render.ICONS;
    const isReport = exportDraft.mode === 'report';
    const up = state.upward || {};
    const mgr = up.managerName || 'My Manager';
    const dir = up.directorName || 'My Director';
    const pastOff = exportDraft.historyRange === '0';
    const rawOff = pastOff || doc.stats.rawNotesCount === 0;

    const selectorHtml = isReport
      ? `<div class="field"><label for="export-report-select">Direct Report</label><select id="export-report-select" class="select" data-export-input="reportId">${selectOpts((state.reports || []).filter((r) => !r.archived).map((r) => [r.id, r.name]), exportDraft.reportId)}</select></div>`
      : `<div class="field"><label for="export-audience-select">1:1 Audience</label><select id="export-audience-select" class="select" data-export-input="audience">${selectOpts([['all', `All Upward (${mgr} & ${dir})`], ['manager', `Manager 1:1 · ${mgr}`], ['skip', `Skip-Level · ${dir}`]], exportDraft.audience)}</select></div>`;

    const statsSummary = isReport
      ? `${doc.stats.openFollowUps} open follow-up${doc.stats.openFollowUps === 1 ? '' : 's'} · ${doc.stats.agendaItems} agenda · ${doc.stats.pastCheckIns} past check-in${doc.stats.pastCheckIns === 1 ? '' : 's'}${doc.stats.completedFollowUps ? ` · ${doc.stats.completedFollowUps} completed` : ''}`
      : `${doc.stats.openTopics} open topic${doc.stats.openTopics === 1 ? '' : 's'} · ${doc.stats.pastCheckIns} past check-in${doc.stats.pastCheckIns === 1 ? '' : 's'}${doc.stats.discussedTopics ? ` · ${doc.stats.discussedTopics} discussed` : ''}`;

    const togglePill = (field, checked, label, disabled) =>
      `<label class="export-toggle-pill ${checked && !disabled ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}"><input type="checkbox" data-export-input="${field}" ${checked && !disabled ? 'checked' : ''} ${disabled ? 'disabled' : ''} /><span>${label}</span></label>`;

    const html = `
      ${modalHeader('Export 1:1 Doc', 'Preview and export current agenda items, follow-ups, and past check-ins to Google Docs, Word, Markdown, or PDF.')}
      <div class="modal-body export-modal-body">
        <div class="export-options-panel">
          <div class="export-select-grid">
            ${selectorHtml}
            <div class="field"><label for="export-range-select">Past Check-ins</label><select id="export-range-select" class="select" data-export-input="historyRange">${selectOpts([['all', `All past check-ins (${doc.stats.totalPastAvailable})`], ['4', 'Last 4 check-ins'], ['8', 'Last 8 check-ins'], ['30d', 'Last 30 days'], ['90d', 'Last 90 days'], ['0', 'Current only (no past)']], exportDraft.historyRange)}</select></div>
            <div class="field"><label for="export-sort-select">Check-in Order</label><select id="export-sort-select" class="select" data-export-input="historySort" ${pastOff ? 'disabled' : ''}>${selectOpts([['newest', 'Newest first'], ['oldest', 'Oldest first (chronological)']], exportDraft.historySort)}</select></div>
          </div>
          <div class="export-toggles-row">
            ${togglePill('includeCurrent', exportDraft.includeCurrent, isReport ? 'Current agenda &amp; open follow-ups' : 'Current open topics')}
            ${togglePill('includeCompleted', exportDraft.includeCompleted, isReport ? `Completed follow-ups (${doc.stats.totalCompletedAvailable})` : `Discussed this meeting (${doc.stats.totalDiscussedAvailable})`)}
            ${isReport ? togglePill('includeRawNotes', exportDraft.includeRawNotes, `Raw pasted Gemini notes (${doc.stats.rawNotesCount})`, rawOff) : ''}
          </div>
        </div>
        <div class="export-preview-section">
          <div class="export-preview-bar">
            <span class="export-preview-stats">${esc(statsSummary)}</span>
            <div class="segmented" role="tablist" aria-label="Document preview format">
              <button type="button" class="segmented-btn ${exportDraft.previewTab === 'formatted' ? 'is-active' : ''}" data-export-action="set-tab" data-tab="formatted">Formatted Doc</button>
              <button type="button" class="segmented-btn ${exportDraft.previewTab === 'markdown' ? 'is-active' : ''}" data-export-action="set-tab" data-tab="markdown">Markdown</button>
            </div>
          </div>
          <div id="export-preview-scroll" class="export-preview-scroll">
            ${exportDraft.previewTab === 'markdown' ? `<pre class="export-doc-markdown">${esc(Exporter.toMarkdown(doc))}</pre>` : `<div class="export-doc-paper">${Exporter.toRichHtml(doc)}</div>`}
          </div>
        </div>
      </div>
      ${modalFooter(
        `<button type="button" class="btn btn-secondary btn-sm" data-export-action="copy-md" title="Copy raw Markdown to clipboard">${ICONS.copy}<span>Copy Markdown</span></button>
         <button id="export-copy-gdocs-btn" type="button" class="btn btn-primary btn-sm" data-export-action="copy-rich" title="Copy formatted rich text to paste directly into Google Docs or Word">${ICONS.copy}<span>Copy for Google Docs</span></button>`,
        `<div class="export-footer-group">
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="download-md" title="Download as Markdown (.md)">${ICONS.download}<span>.md</span></button>
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="download-doc" title="Download Word / Google Docs-compatible .doc file">${ICONS.download}<span>.doc</span></button>
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="print-pdf" title="Open Print dialog to print or Save as PDF">${ICONS.printer}<span>Print / PDF</span></button>
        </div>`,
        'export-modal-footer'
      )}`;

    const existing = document.querySelector('#modal-root .modal-dialog');
    if (existing && activeModal === 'export-doc') {
      const prevTop = preserveScroll ? document.getElementById('export-preview-scroll')?.scrollTop || 0 : 0;
      existing.innerHTML = html;
      const next = document.getElementById('export-preview-scroll');
      if (preserveScroll && next) next.scrollTop = prevTop;
    } else {
      openDialog(html, 'export');
    }
  }

  function handleExportDocEvent(e, state) {
    if (!exportDraft || activeModal !== 'export-doc') return false;
    const Exporter = window.Cadence.Exporter;
    const toast = window.Cadence.App.toast;

    const actionEl = e.target.closest('[data-export-action]');
    if (actionEl && e.type === 'click') {
      const act = actionEl.dataset.exportAction;
      if (act === 'set-tab') {
        const tab = actionEl.dataset.tab === 'markdown' ? 'markdown' : 'formatted';
        if (exportDraft.previewTab !== tab) { exportDraft.previewTab = tab; renderExportDocModal(state, false); }
        return true;
      }
      const doc = buildCurrentExportDoc(state);
      if (!doc) return true;
      if (act === 'copy-rich') {
        Exporter.copyForGoogleDocs(doc)
          .then((m) => toast(m === 'rich' ? 'Copied formatted 1:1 doc — paste directly into Google Docs (⌘V).' : 'Copied 1:1 doc to clipboard.'))
          .catch(() => toast('Could not copy to clipboard.'));
      } else if (act === 'copy-md') {
        Exporter.copyMarkdown(doc).then(() => toast('Copied 1:1 doc as Markdown.')).catch(() => toast('Could not copy to clipboard.'));
      } else if (act === 'download-md') {
        Exporter.downloadMarkdown(doc);
        toast(`Downloaded ${doc.fileBase}.md`);
      } else if (act === 'download-doc') {
        Exporter.downloadWordDoc(doc);
        toast(`Downloaded ${doc.fileBase}.doc (ready for Google Docs or Word).`);
      } else if (act === 'print-pdf') {
        toast(Exporter.printDocument(doc) ? 'Opened print dialog — choose “Save as PDF” to export.' : 'Could not open print dialog (check popup blocker).');
      }
      return true;
    }

    const inputEl = e.target.closest('[data-export-input]');
    if (inputEl && e.type === 'change') {
      const f = inputEl.dataset.exportInput;
      const isBool = f === 'includeCurrent' || f === 'includeCompleted' || f === 'includeRawNotes';
      exportDraft[f] = isBool ? Boolean(inputEl.checked) : inputEl.value;
      renderExportDocModal(state, f !== 'reportId' && f !== 'audience');
      return true;
    }
    return false;
  }

  window.Cadence.Modals = {
    closeModal,
    openGeminiModal,
    openCadenceModal,
    openReportModal,
    openPromoteStandupModal,
    openSyncModal,
    openUpwardSettingsModal,
    openExportDocModal,
    handleGeminiEvent,
    handleExportDocEvent,
    isOpen: () => Boolean(activeModal)
  };
})();
