(function () {
  window.Cadence = window.Cadence || {};

  let activeModal = null;
  let geminiDraft = null;
  let exportDraft = null;

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    activeModal = null;
    geminiDraft = null;
    exportDraft = null;
  }

  function openDialog(html, wide) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    const sizeClass = wide === 'export' ? 'modal-wide modal-export' : wide ? 'modal-wide' : '';
    root.innerHTML = `
      <div class="modal-overlay" data-action="close-modal"></div>
      <div class="modal-dialog ${sizeClass}" role="dialog" aria-modal="true">
        ${html}
      </div>
    `;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    const firstFocus = root.querySelector('input:not([type="hidden"]), textarea, select');
    if (firstFocus) setTimeout(() => firstFocus.focus(), 30);
  }

  // =========================================================================
  // 1. IMPORT GEMINI 1:1 SUMMARY MODAL
  // =========================================================================

  function openGeminiModal(state, defaultReportId) {
    const Utils = window.Cadence.Utils;
    const activeReports = state.reports.filter((r) => !r.archived);
    if (activeReports.length === 0) {
      window.Cadence.App.toast('Add at least one direct report before importing a Gemini 1:1 summary.');
      openReportModal(state, null);
      return;
    }

    const chosenReportId =
      defaultReportId && activeReports.some((r) => r.id === defaultReportId)
        ? defaultReportId
        : activeReports[0].id;

    geminiDraft = {
      reportId: chosenReportId,
      date: Utils.toISODate(new Date()),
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
    const Utils = window.Cadence.Utils;
    const activeReports = state.reports.filter((r) => !r.archived);
    const selectedReport = activeReports.find((r) => r.id === geminiDraft.reportId) || activeReports[0];
    const reportFirst = selectedReport ? selectedReport.name.split(/\s+/)[0] : 'Report';
    const selectedCount = geminiDraft.items.filter((i) => i.selected && i.text.trim()).length;

    const previewItemsHtml =
      geminiDraft.items.length > 0
        ? geminiDraft.items
            .map((item, idx) => {
              const ownerLabel =
                item.owner === 'me' ? 'Me' : item.owner === 'both' ? 'Shared' : reportFirst;
              const ownerCls =
                item.owner === 'me' ? 'tag-slate' : item.owner === 'both' ? 'tag-primary' : 'tag-outline';
              return `
                <div class="parsed-item-row ${item.selected ? '' : 'is-excluded'}">
                  <button type="button" class="check-toggle ${item.selected ? 'is-checked' : ''}" data-gemini-action="toggle-item" data-index="${idx}" aria-label="Include item">
                    ${window.Cadence.Render.ICONS.check}
                  </button>
                  <div class="parsed-item-main">
                    <input type="text" class="parsed-item-input" value="${Utils.escapeHtml(item.text)}" data-gemini-input="item-text" data-index="${idx}" />
                    <div class="parsed-item-controls">
                      <button type="button" class="tag ${ownerCls}" style="cursor:pointer; border:none;" data-gemini-action="cycle-owner" data-index="${idx}" title="Click to change owner">
                        Owner: ${Utils.escapeHtml(ownerLabel)}
                      </button>
                      <button type="button" class="tag ${item.flagged ? 'tag-danger' : 'tag-outline'}" style="cursor:pointer;" data-gemini-action="toggle-flag" data-index="${idx}">
                        ${item.flagged ? '★ Priority' : 'Flag Priority'}
                      </button>
                      ${item.dueHint ? `<span class="tag tag-amber">${Utils.escapeHtml(item.dueHint)}</span>` : ''}
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div style="padding:14px; text-align:center; font-size:13px; color:var(--ink-muted);">
            Paste Gemini’s meeting notes or “Suggested next steps” above to automatically extract follow-ups.
          </div>`;

    const html = `
      <div class="modal-header">
        <div>
          <h2>Import Gemini 1:1 Summary</h2>
          <p>Paste Google Meet “Notes by Gemini” or any bulleted action items to track follow-ups for future weeks.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>

      <div class="modal-body">
        <div class="field-grid" style="grid-template-columns: 1.2fr 0.9fr 1fr;">
          <div class="field">
            <label for="gemini-report-select">Direct Report</label>
            <select id="gemini-report-select" class="select" data-gemini-input="reportId">
              ${activeReports
                .map(
                  (r) =>
                    `<option value="${Utils.escapeHtml(r.id)}" ${r.id === geminiDraft.reportId ? 'selected' : ''}>${Utils.escapeHtml(
                      r.name
                    )}</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="field">
            <label for="gemini-date-input">1:1 Meeting Date</label>
            <input id="gemini-date-input" type="date" class="input" value="${Utils.escapeHtml(geminiDraft.date)}" data-gemini-input="date" />
          </div>
          <div class="field">
            <label for="gemini-manager-input">Your Name (optional)</label>
            <input id="gemini-manager-input" type="text" class="input" placeholder="e.g. James" value="${Utils.escapeHtml(geminiDraft.managerName)}" data-gemini-input="managerName" />
          </div>
        </div>

        <div class="field">
          <div class="row-gap-sm" style="justify-content:space-between;">
            <label for="gemini-raw-textarea">Paste Gemini Meeting Summary / Action Items</label>
            <div class="row-gap-sm">
              <button type="button" class="btn btn-xs btn-secondary" data-gemini-action="load-sample">Try Sample Gemini Notes</button>
              ${geminiDraft.rawText ? `<button type="button" class="btn btn-xs btn-ghost" data-gemini-action="clear-raw">Clear</button>` : ''}
            </div>
          </div>
          <textarea id="gemini-raw-textarea" class="textarea textarea-mono" rows="6" placeholder="Paste the full Gemini Meet notes or just the 'Suggested next steps' bullets here…" data-gemini-input="rawText">${Utils.escapeHtml(
            geminiDraft.rawText
          )}</textarea>
        </div>

        <div class="field">
          <div class="row-gap-sm" style="justify-content:space-between;">
            <label>Extracted Follow-up Items (${selectedCount} selected)</label>
            <div class="row-gap-sm">
              ${
                geminiDraft.sectionFound
                  ? `<span class="tag tag-primary">Matched “Suggested next steps”</span>`
                  : geminiDraft.items.length > 0
                  ? `<span class="tag">Parsed bullet lines</span>`
                  : ''
              }
              <button type="button" class="btn btn-xs btn-ghost" data-gemini-action="add-manual-item">+ Add Row</button>
            </div>
          </div>
          <div id="gemini-parsed-list" class="parsed-preview-box">
            ${previewItemsHtml}
          </div>
        </div>

        <div class="field">
          <label for="gemini-summary-input">Archived Meeting Summary (optional)</label>
          <textarea id="gemini-summary-input" class="textarea" rows="2" style="min-height:64px;" placeholder="Brief summary saved to this person’s 1:1 archive…" data-gemini-input="summary">${Utils.escapeHtml(
            geminiDraft.summary
          )}</textarea>
        </div>
      </div>

      <div class="modal-footer">
        <span class="field-hint">Items carry into future weeks until checked off.</span>
        <div class="modal-footer-right">
          <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
          <button id="gemini-save-btn" type="button" class="btn btn-primary" data-gemini-action="save" ${
            selectedCount === 0 && !geminiDraft.summary.trim() ? 'disabled style="opacity:0.55;"' : ''
          }>
            Save 1:1 &amp; Add ${selectedCount} Follow-up${selectedCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    `;

    const existing = document.querySelector('#modal-root .modal-dialog');
    if (existing && activeModal === 'gemini') {
      // Preserve raw textarea focus if user is typing there
      const activeEl = document.activeElement;
      const activeId = activeEl ? activeEl.id : null;
      const selStart = activeEl && 'selectionStart' in activeEl ? activeEl.selectionStart : null;
      const selEnd = activeEl && 'selectionEnd' in activeEl ? activeEl.selectionEnd : null;

      existing.innerHTML = html;

      if (activeId) {
        const nextFocus = document.getElementById(activeId);
        if (nextFocus) {
          nextFocus.focus();
          if (selStart != null && 'setSelectionRange' in nextFocus) {
            try {
              nextFocus.setSelectionRange(selStart, selEnd);
            } catch (_) {}
          }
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
    if (parsed.detectedDate) {
      geminiDraft.date = parsed.detectedDate;
    }
    geminiDraft.summary = parsed.summary;
    geminiDraft.sectionFound = parsed.sectionFound;
    geminiDraft.items = parsed.items;
    renderGeminiModal(state);
  }

  function handleGeminiEvent(e, state) {
    if (!geminiDraft) return false;

    const actionEl = e.target.closest('[data-gemini-action]');
    if (actionEl && e.type === 'click') {
      const act = actionEl.dataset.geminiAction;
      const idx = Number(actionEl.dataset.index);

      if (act === 'load-sample') {
        const rep = state.reports.find((r) => r.id === geminiDraft.reportId);
        geminiDraft.rawText = window.Cadence.Parser.getSampleGeminiNotes(
          rep ? rep.name : 'Maya Chen',
          geminiDraft.managerName
        );
        reparseGemini(state);
        return true;
      }
      if (act === 'clear-raw') {
        geminiDraft.rawText = '';
        geminiDraft.summary = '';
        geminiDraft.items = [];
        geminiDraft.sectionFound = false;
        renderGeminiModal(state);
        return true;
      }
      if (act === 'toggle-item' && geminiDraft.items[idx]) {
        geminiDraft.items[idx].selected = !geminiDraft.items[idx].selected;
        renderGeminiModal(state);
        return true;
      }
      if (act === 'cycle-owner' && geminiDraft.items[idx]) {
        const order = ['report', 'me', 'both'];
        const curr = order.indexOf(geminiDraft.items[idx].owner);
        geminiDraft.items[idx].owner = order[(curr + 1) % order.length];
        renderGeminiModal(state);
        return true;
      }
      if (act === 'toggle-flag' && geminiDraft.items[idx]) {
        geminiDraft.items[idx].flagged = !geminiDraft.items[idx].flagged;
        renderGeminiModal(state);
        return true;
      }
      if (act === 'add-manual-item') {
        geminiDraft.items.push({
          id: window.Cadence.Utils.uid('parsed'),
          text: '',
          owner: 'report',
          dueHint: '',
          flagged: false,
          selected: true
        });
        renderGeminiModal(state);
        const inputs = document.querySelectorAll('[data-gemini-input="item-text"]');
        if (inputs.length) inputs[inputs.length - 1].focus();
        return true;
      }
      if (act === 'save') {
        window.Cadence.App.saveGeminiImport(geminiDraft);
        closeModal();
        return true;
      }
    }

    const inputEl = e.target.closest('[data-gemini-input]');
    if (inputEl && (e.type === 'input' || e.type === 'change')) {
      const field = inputEl.dataset.geminiInput;
      if (field === 'reportId') {
        geminiDraft.reportId = inputEl.value;
        reparseGemini(state);
        return true;
      }
      if (field === 'date') {
        geminiDraft.date = inputEl.value;
        return true;
      }
      if (field === 'managerName') {
        geminiDraft.managerName = inputEl.value;
        if (geminiDraft.rawText.trim()) {
          reparseGemini(state);
        }
        return true;
      }
      if (field === 'rawText') {
        geminiDraft.rawText = inputEl.value;
        reparseGemini(state);
        return true;
      }
      if (field === 'summary') {
        geminiDraft.summary = inputEl.value;
        updateGeminiSaveButton();
        return true;
      }
      if (field === 'item-text') {
        const idx = Number(inputEl.dataset.index);
        if (geminiDraft.items[idx]) {
          geminiDraft.items[idx].text = inputEl.value;
          updateGeminiSaveButton();
        }
        return true;
      }
    }

    return false;
  }

  function updateGeminiSaveButton() {
    if (!geminiDraft) return;
    const btn = document.getElementById('gemini-save-btn');
    if (!btn) return;
    const count = geminiDraft.items.filter((i) => i.selected && i.text.trim()).length;
    const disabled = count === 0 && !geminiDraft.summary.trim();
    btn.disabled = disabled;
    btn.style.opacity = disabled ? '0.55' : '';
    btn.textContent = `Save 1:1 & Add ${count} Follow-up${count === 1 ? '' : 's'}`;
  }

  // =========================================================================
  // 2. ADD / EDIT CADENCE & CHECK-IN ITEM MODAL
  // =========================================================================

  function openCadenceModal(state, itemId, preselectedReportId) {
    const Utils = window.Cadence.Utils;
    const wk = Utils.getISOWeekInfo(new Date());
    const existing = itemId ? state.cadenceItems.find((i) => i.id === itemId) : null;
    const activeReports = state.reports.filter((r) => !r.archived);

    const data = existing
      ? { ...existing, targetReportIds: [...(existing.targetReportIds || [])] }
      : {
          id: null,
          title: '',
          notes: '',
          cadence: 'weekly',
          category: 'checkin',
          scope: preselectedReportId ? 'selected' : 'team',
          targetReportIds: preselectedReportId ? [preselectedReportId] : [],
          biweeklyParity: wk.parity,
          dueDate: '',
          active: true
        };

    activeModal = 'cadence';

    const reportChipsHtml = activeReports
      .map((r) => {
        const selected = data.targetReportIds.includes(r.id);
        return `
          <label class="report-picker-chip ${selected ? 'is-selected' : ''}">
            <input type="checkbox" name="targetReportIds" value="${Utils.escapeHtml(r.id)}" ${selected ? 'checked' : ''} style="display:none;" />
            <span>${selected ? '✓ ' : ''}${Utils.escapeHtml(r.name)}</span>
          </label>
        `;
      })
      .join('');

    const html = `
      <div class="modal-header">
        <div>
          <h2>${existing ? 'Edit 1:1 Agenda Item' : 'New 1:1 Agenda or Check-in Item'}</h2>
          <p>Prepopulate recurring metrics, biweekly topics, or upcoming trainings and choose whether they apply to the whole team.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>
      <form data-form="save-cadence-item" data-id="${Utils.escapeHtml(data.id || '')}">
        <div class="modal-body">
          <div class="field">
            <label for="cad-title">Title</label>
            <input id="cad-title" name="title" type="text" class="input" required placeholder="e.g. Weekly KPI Metrics Review or Upcoming Security Training" value="${Utils.escapeHtml(data.title)}" />
          </div>

          <div class="field">
            <label for="cad-notes">Talking Points / Context (optional)</label>
            <textarea id="cad-notes" name="notes" class="textarea" rows="2" style="min-height:68px;" placeholder="What do you want to cover or verify in 1:1s?">${Utils.escapeHtml(data.notes || '')}</textarea>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="cad-cadence">Cadence</label>
              <select id="cad-cadence" name="cadence" class="select">
                <option value="weekly" ${data.cadence === 'weekly' ? 'selected' : ''}>Weekly (every 1:1 week)</option>
                <option value="biweekly" ${data.cadence === 'biweekly' ? 'selected' : ''}>Biweekly (every 2 weeks)</option>
                <option value="once" ${data.cadence === 'once' ? 'selected' : ''}>One-off (Training / Activity until done)</option>
              </select>
            </div>
            <div class="field">
              <label for="cad-category">Category</label>
              <select id="cad-category" name="category" class="select">
                <option value="metrics" ${data.category === 'metrics' ? 'selected' : ''}>Metrics</option>
                <option value="checkin" ${data.category === 'checkin' ? 'selected' : ''}>Standing Check-in</option>
                <option value="training" ${data.category === 'training' ? 'selected' : ''}>Upcoming Training</option>
                <option value="activity" ${data.category === 'activity' ? 'selected' : ''}>Team Activity</option>
                <option value="goal" ${data.category === 'goal' ? 'selected' : ''}>Career / Goal</option>
              </select>
            </div>
          </div>

          <div id="cad-biweekly-field" class="field" style="${data.cadence === 'biweekly' ? '' : 'display:none;'}">
            <label for="cad-parity">Biweekly Schedule</label>
            <select id="cad-parity" name="biweeklyParity" class="select">
              <option value="${wk.parity}" ${data.biweeklyParity === wk.parity ? 'selected' : ''}>Due this week (W${wk.week}) &amp; every other week</option>
              <option value="${(wk.parity + 1) % 2}" ${data.biweeklyParity !== wk.parity ? 'selected' : ''}>Starts next week (W${wk.week + 1}) &amp; every other week</option>
            </select>
          </div>

          <div id="cad-due-field" class="field" style="${data.cadence === 'once' ? '' : 'display:none;'}">
            <label for="cad-due">Target Completion Date (optional)</label>
            <input id="cad-due" name="dueDate" type="date" class="input" value="${Utils.escapeHtml(data.dueDate || '')}" />
          </div>

          <div class="field">
            <label>Applies To</label>
            <div class="segmented" style="width:fit-content;">
              <label class="segmented-btn ${data.scope === 'team' ? 'is-active' : ''}" style="cursor:pointer;">
                <input type="radio" name="scope" value="team" ${data.scope === 'team' ? 'checked' : ''} style="display:none;" />
                Whole Team
              </label>
              <label class="segmented-btn ${data.scope === 'selected' ? 'is-active' : ''}" style="cursor:pointer;">
                <input type="radio" name="scope" value="selected" ${data.scope === 'selected' ? 'checked' : ''} style="display:none;" />
                Specific Reports
              </label>
            </div>
            <span class="field-hint">Whole Team items automatically appear in every active direct report’s 1:1 workspace.</span>
          </div>

          <div id="cad-reports-picker" class="field" style="${data.scope === 'selected' ? '' : 'display:none;'}">
            <label>Select Direct Reports</label>
            <div class="toggle-pills">
              ${reportChipsHtml || `<span class="field-hint">Add direct reports first to target individuals.</span>`}
            </div>
          </div>

          ${
            existing
              ? `<div class="field">
                  <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-weight:500;">
                    <input type="checkbox" name="active" ${data.active && !data.archived ? 'checked' : ''} />
                    <span>Active in 1:1 agendas</span>
                  </label>
                </div>`
              : ''
          }
        </div>

        <div class="modal-footer">
          <div class="modal-footer-right">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add to 1:1 Playbook'}</button>
          </div>
        </div>
      </form>
    `;

    openDialog(html, false);
  }

  // =========================================================================
  // 3. ADD / EDIT DIRECT REPORT MODAL
  // =========================================================================

  function openReportModal(state, reportId) {
    const Utils = window.Cadence.Utils;
    const existing = reportId ? state.reports.find((r) => r.id === reportId) : null;
    const data = existing || {
      id: null,
      name: '',
      role: '',
      cadence: 'weekly',
      meetingDay: 'Tuesday',
      colorIndex: state.reports.length % Utils.AVATAR_PALETTES.length,
      notes: ''
    };

    activeModal = 'report';
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    const swatchesHtml = Utils.AVATAR_PALETTES.map(
      (pal, idx) => `
        <label style="cursor:pointer; display:inline-flex; align-items:center;">
          <input type="radio" name="colorIndex" value="${idx}" ${Number(data.colorIndex) === idx ? 'checked' : ''} style="display:none;" />
          <span class="avatar avatar-sm avatar-tone-${idx}" style="border:2px solid ${
            Number(data.colorIndex) === idx ? 'var(--ink-primary)' : 'transparent'
          };">${Utils.escapeHtml(Utils.initials(data.name || 'AB'))}</span>
        </label>`
    ).join('');

    const html = `
      <div class="modal-header">
        <div>
          <h2>${existing ? `Edit ${Utils.escapeHtml(existing.name)}` : 'Add Direct Report'}</h2>
          <p>Each direct report gets a dedicated 1:1 workspace with prior-week Gemini follow-ups and whole-team check-ins.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>
      <form data-form="save-report" data-id="${Utils.escapeHtml(data.id || '')}">
        <div class="modal-body">
          <div class="field-grid">
            <div class="field">
              <label for="rep-name">Full Name</label>
              <input id="rep-name" name="name" type="text" class="input" required placeholder="e.g. Jordan Rivera" value="${Utils.escapeHtml(data.name)}" />
            </div>
            <div class="field">
              <label for="rep-role">Role / Title (optional)</label>
              <input id="rep-role" name="role" type="text" class="input" placeholder="e.g. Support Engineer" value="${Utils.escapeHtml(data.role || '')}" />
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="rep-cadence">1:1 Cadence</label>
              <select id="rep-cadence" name="cadence" class="select">
                <option value="weekly" ${data.cadence === 'weekly' ? 'selected' : ''}>Weekly</option>
                <option value="biweekly" ${data.cadence === 'biweekly' ? 'selected' : ''}>Biweekly</option>
              </select>
            </div>
            <div class="field">
              <label for="rep-day">Usual 1:1 Day</label>
              <select id="rep-day" name="meetingDay" class="select">
                ${days.map((d) => `<option value="${d}" ${data.meetingDay === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field">
            <label for="rep-notes">Quick Context Note (optional)</label>
            <input id="rep-notes" name="notes" type="text" class="input" placeholder="e.g. Leading Q4 escalation handoff" value="${Utils.escapeHtml(data.notes || '')}" />
          </div>

          <div class="field">
            <label>Badge Color</label>
            <div class="row-gap-sm" id="report-color-swatches">${swatchesHtml}</div>
          </div>
        </div>

        <div class="modal-footer">
          ${
            existing
              ? `<button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-report" data-report-id="${Utils.escapeHtml(existing.id)}">Remove Report</button>`
              : ''
          }
          <div class="modal-footer-right">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Direct Report'}</button>
          </div>
        </div>
      </form>
    `;

    openDialog(html, false);
  }

  // =========================================================================
  // 4. PROMOTE STANDUP ITEM MODAL
  // =========================================================================

  function openPromoteStandupModal(state, standupItemId) {
    const Utils = window.Cadence.Utils;
    const item = state.standup.items.find((i) => i.id === standupItemId);
    if (!item) return;
    const activeReports = state.reports.filter((r) => !r.archived);
    const defaultToCadence = activeReports.length === 0;
    activeModal = 'promote';

    const html = `
      <div class="modal-header">
        <div>
          <h2>Promote Standup Item</h2>
          <p>Turn this standup flag into a tracked 1:1 follow-up or a recurring team agenda item.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>
      <form data-form="promote-standup" data-id="${Utils.escapeHtml(item.id)}">
        <div class="modal-body">
          <div class="field">
            <label for="promote-text">Topic Title</label>
            <input id="promote-text" name="text" type="text" class="input" required value="${Utils.escapeHtml(item.text)}" />
          </div>

          <div class="field">
            <label for="promote-context">Context / Notes (optional)</label>
            <textarea id="promote-context" name="context" class="textarea" rows="3" style="min-height:72px;" placeholder="Additional context or talking points…">${Utils.escapeHtml(
              item.context || ''
            )}</textarea>
          </div>

          <div class="field">
            <label>Destination</label>
            <div class="segmented" style="width:fit-content;">
              <label class="segmented-btn ${!defaultToCadence ? 'is-active' : ''}" style="cursor:pointer;">
                <input type="radio" name="dest" value="followup" ${!defaultToCadence ? 'checked' : ''} style="display:none;" />
                1:1 Follow-up
              </label>
              <label class="segmented-btn ${defaultToCadence ? 'is-active' : ''}" style="cursor:pointer;">
                <input type="radio" name="dest" value="cadence" ${defaultToCadence ? 'checked' : ''} style="display:none;" />
                Whole Team Agenda Item
              </label>
            </div>
          </div>

          <div id="promote-followup-fields" class="field-grid" style="${defaultToCadence ? 'display:none;' : ''}">
            <div class="field">
              <label for="promote-report">Direct Report</label>
              <select id="promote-report" name="reportId" class="select">
                ${
                  activeReports.length > 0
                    ? activeReports
                        .map(
                          (r) =>
                            `<option value="${Utils.escapeHtml(r.id)}" ${item.reportId === r.id ? 'selected' : ''}>${Utils.escapeHtml(
                              r.name
                            )}</option>`
                        )
                        .join('')
                    : `<option value="">Add a direct report first</option>`
                }
              </select>
            </div>
            <div class="field">
              <label for="promote-owner">Owner</label>
              <select id="promote-owner" name="owner" class="select">
                <option value="report">Direct Report</option>
                <option value="me">Me</option>
                <option value="both">Shared</option>
              </select>
            </div>
          </div>

          <div id="promote-cadence-fields" class="field" style="${defaultToCadence ? '' : 'display:none;'}">
            <label for="promote-cadence-type">Cadence</label>
            <select id="promote-cadence-type" name="cadence" class="select">
              <option value="once">One-off Training / Activity (until everyone covered)</option>
              <option value="weekly">Weekly 1:1 Check-in</option>
              <option value="biweekly">Biweekly 1:1 Check-in</option>
            </select>
          </div>
        </div>
        <div class="modal-footer">
          <div class="modal-footer-right">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">Promote Item</button>
          </div>
        </div>
      </form>
    `;

    openDialog(html, false);
  }

  // =========================================================================
  // 5. DATA, SYNC & WORKSPACE SETTINGS MODAL (NO-DB PERSISTENCE HUB)
  // =========================================================================

  function openSyncModal(state) {
    const Utils = window.Cadence.Utils;
    const Storage = window.Cadence.Storage;
    const status = Storage.getSyncStatus();
    const canFileSync = Storage.supportsFileSync();
    const themePref = window.Cadence.App.getThemePref ? window.Cadence.App.getThemePref() : 'system';
    activeModal = 'sync';

    const html = `
      <div class="modal-header">
        <div>
          <h2>Local Storage, File Sync &amp; Settings</h2>
          <p>Zero database required. Everything saves automatically to your browser, with optional local JSON file sync and instant backups.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>
      <div class="modal-body">
        <div class="sync-option-card">
          <div>
            <h3>Appearance</h3>
            <p>Choose Light or Dark theme, or follow your Mac’s system setting automatically.</p>
          </div>
          <div class="segmented" role="group" aria-label="Theme preference">
            <button type="button" class="segmented-btn ${themePref === 'system' ? 'is-active' : ''}" data-action="set-theme" data-theme-pref="system">System</button>
            <button type="button" class="segmented-btn ${themePref === 'light' ? 'is-active' : ''}" data-action="set-theme" data-theme-pref="light">Light</button>
            <button type="button" class="segmented-btn ${themePref === 'dark' ? 'is-active' : ''}" data-action="set-theme" data-theme-pref="dark">Dark</button>
          </div>
        </div>

        <form data-form="save-settings" class="sync-option-card">
          <div style="flex:1; min-width:220px;">
            <h3>Your Name (Gemini Parser Helper)</h3>
            <p>Helps Cadence automatically distinguish “Me” commitments vs direct report commitments when pasting Gemini notes.</p>
          </div>
          <div class="row-gap-sm">
            <input type="text" name="managerName" class="input" style="width:170px;" placeholder="e.g. James" value="${Utils.escapeHtml(state.settings.managerName || '')}" />
            <button type="submit" class="btn btn-secondary btn-sm">Save</button>
          </div>
        </form>

        <div class="sync-option-card">
          <div>
            <h3>One-Click Local JSON File Sync</h3>
            ${
              status.fileName
                ? `<p>Currently auto-syncing every change to <strong>${Utils.escapeHtml(status.fileName)}</strong>. Store this file inside Google Drive or iCloud to sync across machines.</p>`
                : canFileSync
                ? `<p>Link a local <code>cadence-workspace.json</code> file on your computer (for example inside Google Drive) so every change writes directly to disk.</p>`
                : `<p>Live file auto-sync requires opening Cadence via <code>localhost</code> (run <code>./start.sh</code>) or HTTPS in Chrome/Edge. Browser storage and JSON Export/Import work right now.</p>`
            }
          </div>
          <div class="row-gap-sm">
            ${
              status.fileName
                ? `<button type="button" class="btn btn-secondary btn-sm" data-action="unlink-local-file">Unlink File</button>`
                : canFileSync
                ? `<button type="button" class="btn btn-primary btn-sm" data-action="link-new-file">Create &amp; Link File</button>
                   <button type="button" class="btn btn-secondary btn-sm" data-action="open-existing-file">Open Linked File</button>`
                : `<span class="tag tag-outline">Run via localhost for live sync</span>`
            }
          </div>
        </div>

        <div class="sync-option-card">
          <div>
            <h3>Portable JSON Backup &amp; Restore</h3>
            <p>Download a complete snapshot of your standups, check-in templates, team roster, and Gemini 1:1 archives at any time.</p>
          </div>
          <div class="row-gap-sm">
            <button type="button" class="btn btn-secondary btn-sm" data-action="export-json">Download JSON</button>
            <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
              <span>Import JSON</span>
              <input id="import-json-input" type="file" accept="application/json,.json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="sync-option-card">
          <div>
            <h3>Workspace Reset &amp; Sample Data</h3>
            <p>Clear sample people and meetings while keeping prepopulated weekly/biweekly templates, or reload demo data to explore.</p>
          </div>
          <div class="row-gap-sm">
            <button type="button" class="btn btn-secondary btn-sm" data-action="start-fresh-keep-templates">Start Fresh (Keep Templates)</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="load-demo-workspace">Load Demo Data</button>
            <button type="button" class="btn btn-danger-soft btn-sm" data-action="clear-all-data">Blank Workspace</button>
          </div>
        </div>
      </div>

      <div class="modal-footer">
        <span class="field-hint">Shortcuts: 1–5 Views · G Import Gemini · ⌘Z Undo</span>
        <div class="modal-footer-right">
          <button type="button" class="btn btn-primary" data-action="close-modal">Done</button>
        </div>
      </div>
    `;

    openDialog(html, true);
  }

  // =========================================================================
  // 6. UPWARD 1:1 & SKIP-LEVEL SETTINGS MODAL
  // =========================================================================

  function openUpwardSettingsModal(state) {
    const Utils = window.Cadence.Utils;
    const up = state.upward || {
      managerName: 'My Manager',
      managerCadence: 'Weekly',
      directorName: 'My Director',
      directorCadence: 'Monthly'
    };
    activeModal = 'upward-settings';
    const cadences = ['Weekly', 'Biweekly', 'Monthly', 'Quarterly'];

    const html = `
      <div class="modal-header">
        <div>
          <h2>Manager &amp; Skip-Level Settings</h2>
          <p>Personalize your manager and director names and how often you meet with each.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>
      <form data-form="save-upward-settings">
        <div class="modal-body">
          <div class="field-grid">
            <div class="field">
              <label for="up-manager-name">Manager Name / Label</label>
              <input id="up-manager-name" name="managerName" type="text" class="input" placeholder="e.g. Sarah Park" value="${Utils.escapeHtml(up.managerName || '')}" />
            </div>
            <div class="field">
              <label for="up-manager-cadence">Manager 1:1 Cadence</label>
              <select id="up-manager-cadence" name="managerCadence" class="select">
                ${cadences.map((c) => `<option value="${c}" ${up.managerCadence === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="up-director-name">Director / Skip-Level Name</label>
              <input id="up-director-name" name="directorName" type="text" class="input" placeholder="e.g. David Kim" value="${Utils.escapeHtml(up.directorName || '')}" />
            </div>
            <div class="field">
              <label for="up-director-cadence">Skip-Level Cadence</label>
              <select id="up-director-cadence" name="directorCadence" class="select">
                ${cadences.map((c) => `<option value="${c}" ${up.directorCadence === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <div class="modal-footer-right">
            <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Settings</button>
          </div>
        </div>
      </form>
    `;

    openDialog(html, false);
  }

  // =========================================================================
  // 7. EXPORT 1:1 DOC MODAL (REPORT & UPWARD 1:1s + PAST CHECK-INS)
  // =========================================================================

  function openExportDocModal(state, config) {
    const cfg = config || {};
    const mode = cfg.mode === 'upward' ? 'upward' : 'report';

    if (mode === 'report') {
      const activeReports = (state.reports || []).filter((r) => !r.archived);
      if (activeReports.length === 0) {
        window.Cadence.App.toast('Add at least one direct report before exporting a 1:1 doc.');
        return;
      }
      const chosenId =
        cfg.reportId && activeReports.some((r) => r.id === cfg.reportId)
          ? cfg.reportId
          : activeReports[0].id;

      exportDraft = {
        mode: 'report',
        reportId: chosenId,
        audience: 'all',
        includeCurrent: true,
        includeCompleted: false,
        historyRange: 'all',
        historySort: 'newest',
        includeRawNotes: false,
        previewTab: 'formatted'
      };
    } else {
      exportDraft = {
        mode: 'upward',
        reportId: null,
        audience: cfg.audience || 'all',
        includeCurrent: true,
        includeCompleted: false,
        historyRange: 'all',
        historySort: 'newest',
        includeRawNotes: false,
        previewTab: 'formatted'
      };
    }

    activeModal = 'export-doc';
    renderExportDocModal(state, false);
  }

  function buildCurrentExportDoc(state) {
    if (!exportDraft) return null;
    const Exporter = window.Cadence.Exporter;
    if (exportDraft.mode === 'upward') {
      return Exporter.buildUpwardDocument(state, exportDraft);
    }
    return Exporter.buildReportDocument(state, exportDraft);
  }

  function renderExportDocModal(state, preserveScroll) {
    if (!exportDraft) return;
    const Utils = window.Cadence.Utils;
    const Exporter = window.Cadence.Exporter;
    const ICONS = window.Cadence.Render.ICONS;
    const doc = buildCurrentExportDoc(state);
    if (!doc) return;

    const activeReports = (state.reports || []).filter((r) => !r.archived);
    const up = state.upward || { managerName: 'My Manager', directorName: 'My Director' };
    const managerLabel = up.managerName || 'My Manager';
    const directorLabel = up.directorName || 'My Director';

    const selectorHtml =
      exportDraft.mode === 'report'
        ? `<div class="field">
            <label for="export-report-select">Direct Report</label>
            <select id="export-report-select" class="select" data-export-input="reportId">
              ${activeReports
                .map(
                  (r) =>
                    `<option value="${Utils.escapeHtml(r.id)}" ${r.id === exportDraft.reportId ? 'selected' : ''}>${Utils.escapeHtml(
                      r.name
                    )}</option>`
                )
                .join('')}
            </select>
          </div>`
        : `<div class="field">
            <label for="export-audience-select">1:1 Audience</label>
            <select id="export-audience-select" class="select" data-export-input="audience">
              <option value="all" ${exportDraft.audience === 'all' ? 'selected' : ''}>All Upward (${Utils.escapeHtml(managerLabel)} &amp; ${Utils.escapeHtml(directorLabel)})</option>
              <option value="manager" ${exportDraft.audience === 'manager' ? 'selected' : ''}>Manager 1:1 · ${Utils.escapeHtml(managerLabel)}</option>
              <option value="skip" ${exportDraft.audience === 'skip' ? 'selected' : ''}>Skip-Level · ${Utils.escapeHtml(directorLabel)}</option>
            </select>
          </div>`;

    const pastDisabled = exportDraft.historyRange === '0';
    const rawDisabled = pastDisabled || doc.stats.rawNotesCount === 0;

    const statsSummary =
      exportDraft.mode === 'report'
        ? `${doc.stats.openFollowUps} open follow-up${doc.stats.openFollowUps === 1 ? '' : 's'} · ${doc.stats.agendaItems} agenda · ${doc.stats.pastCheckIns} past check-in${doc.stats.pastCheckIns === 1 ? '' : 's'}${
            doc.stats.completedFollowUps > 0 ? ` · ${doc.stats.completedFollowUps} completed` : ''
          }`
        : `${doc.stats.openTopics} open topic${doc.stats.openTopics === 1 ? '' : 's'} · ${doc.stats.pastCheckIns} past check-in${doc.stats.pastCheckIns === 1 ? '' : 's'}${
            doc.stats.discussedTopics > 0 ? ` · ${doc.stats.discussedTopics} discussed` : ''
          }`;

    const previewContentHtml =
      exportDraft.previewTab === 'markdown'
        ? `<pre class="export-doc-markdown">${Utils.escapeHtml(Exporter.toMarkdown(doc))}</pre>`
        : `<div class="export-doc-paper">${Exporter.toRichHtml(doc)}</div>`;

    const html = `
      <div class="modal-header">
        <div>
          <h2>Export 1:1 Doc</h2>
          <p>Preview and export current agenda items, follow-ups, and past check-ins to Google Docs, Word, Markdown, or PDF.</p>
        </div>
        <button type="button" class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
      </div>

      <div class="modal-body export-modal-body">
        <div class="export-options-panel">
          <div class="export-select-grid">
            ${selectorHtml}
            <div class="field">
              <label for="export-range-select">Past Check-ins</label>
              <select id="export-range-select" class="select" data-export-input="historyRange">
                <option value="all" ${exportDraft.historyRange === 'all' ? 'selected' : ''}>All past check-ins (${doc.stats.totalPastAvailable})</option>
                <option value="4" ${exportDraft.historyRange === '4' ? 'selected' : ''}>Last 4 check-ins</option>
                <option value="8" ${exportDraft.historyRange === '8' ? 'selected' : ''}>Last 8 check-ins</option>
                <option value="30d" ${exportDraft.historyRange === '30d' ? 'selected' : ''}>Last 30 days</option>
                <option value="90d" ${exportDraft.historyRange === '90d' ? 'selected' : ''}>Last 90 days</option>
                <option value="0" ${exportDraft.historyRange === '0' ? 'selected' : ''}>Current only (no past)</option>
              </select>
            </div>
            <div class="field">
              <label for="export-sort-select">Check-in Order</label>
              <select id="export-sort-select" class="select" data-export-input="historySort" ${pastDisabled ? 'disabled' : ''}>
                <option value="newest" ${exportDraft.historySort === 'newest' ? 'selected' : ''}>Newest first</option>
                <option value="oldest" ${exportDraft.historySort === 'oldest' ? 'selected' : ''}>Oldest first (chronological)</option>
              </select>
            </div>
          </div>

          <div class="export-toggles-row">
            <label class="export-toggle-pill ${exportDraft.includeCurrent ? 'is-selected' : ''}">
              <input type="checkbox" data-export-input="includeCurrent" ${exportDraft.includeCurrent ? 'checked' : ''} />
              <span>${exportDraft.mode === 'report' ? 'Current agenda &amp; open follow-ups' : 'Current open topics'}</span>
            </label>

            <label class="export-toggle-pill ${exportDraft.includeCompleted ? 'is-selected' : ''}">
              <input type="checkbox" data-export-input="includeCompleted" ${exportDraft.includeCompleted ? 'checked' : ''} />
              <span>${
                exportDraft.mode === 'report'
                  ? `Completed follow-ups (${doc.stats.totalCompletedAvailable})`
                  : `Discussed this meeting (${doc.stats.totalDiscussedAvailable})`
              }</span>
            </label>

            ${
              exportDraft.mode === 'report'
                ? `<label class="export-toggle-pill ${exportDraft.includeRawNotes && !rawDisabled ? 'is-selected' : ''} ${rawDisabled ? 'is-disabled' : ''}">
                    <input type="checkbox" data-export-input="includeRawNotes" ${exportDraft.includeRawNotes && !rawDisabled ? 'checked' : ''} ${rawDisabled ? 'disabled' : ''} />
                    <span>Raw pasted Gemini notes (${doc.stats.rawNotesCount})</span>
                  </label>`
                : ''
            }
          </div>
        </div>

        <div class="export-preview-section">
          <div class="export-preview-bar">
            <span class="export-preview-stats">${Utils.escapeHtml(statsSummary)}</span>
            <div class="segmented" role="tablist" aria-label="Document preview format">
              <button type="button" class="segmented-btn ${exportDraft.previewTab === 'formatted' ? 'is-active' : ''}" data-export-action="set-tab" data-tab="formatted">Formatted Doc</button>
              <button type="button" class="segmented-btn ${exportDraft.previewTab === 'markdown' ? 'is-active' : ''}" data-export-action="set-tab" data-tab="markdown">Markdown</button>
            </div>
          </div>
          <div id="export-preview-scroll" class="export-preview-scroll">
            ${previewContentHtml}
          </div>
        </div>
      </div>

      <div class="modal-footer export-modal-footer">
        <div class="export-footer-group">
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="download-md" title="Download as Markdown (.md)">
            ${ICONS.download}
            <span>.md</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="download-doc" title="Download Word / Google Docs-compatible .doc file">
            ${ICONS.download}
            <span>.doc</span>
          </button>
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="print-pdf" title="Open Print dialog to print or Save as PDF">
            ${ICONS.printer}
            <span>Print / PDF</span>
          </button>
        </div>
        <div class="modal-footer-right">
          <button type="button" class="btn btn-secondary btn-sm" data-export-action="copy-md" title="Copy raw Markdown to clipboard">
            ${ICONS.copy}
            <span>Copy Markdown</span>
          </button>
          <button id="export-copy-gdocs-btn" type="button" class="btn btn-primary btn-sm" data-export-action="copy-rich" title="Copy formatted rich text to paste directly into Google Docs or Word">
            ${ICONS.copy}
            <span>Copy for Google Docs</span>
          </button>
        </div>
      </div>
    `;

    const existing = document.querySelector('#modal-root .modal-dialog');
    if (existing && activeModal === 'export-doc') {
      const prevScrollEl = document.getElementById('export-preview-scroll');
      const prevScrollTop = preserveScroll && prevScrollEl ? prevScrollEl.scrollTop : 0;
      existing.innerHTML = html;
      const nextScrollEl = document.getElementById('export-preview-scroll');
      if (preserveScroll && nextScrollEl) nextScrollEl.scrollTop = prevScrollTop;
    } else {
      openDialog(html, 'export');
    }
  }

  function handleExportDocEvent(e, state) {
    if (!exportDraft || activeModal !== 'export-doc') return false;
    const Exporter = window.Cadence.Exporter;

    const actionEl = e.target.closest('[data-export-action]');
    if (actionEl && e.type === 'click') {
      const act = actionEl.dataset.exportAction;
      if (act === 'set-tab') {
        const tab = actionEl.dataset.tab === 'markdown' ? 'markdown' : 'formatted';
        if (exportDraft.previewTab !== tab) {
          exportDraft.previewTab = tab;
          renderExportDocModal(state, false);
        }
        return true;
      }

      const doc = buildCurrentExportDoc(state);
      if (!doc) return true;

      if (act === 'copy-rich') {
        Exporter.copyForGoogleDocs(doc)
          .then((mode) => {
            if (mode === 'rich') {
              window.Cadence.App.toast('Copied formatted 1:1 doc — paste directly into Google Docs (⌘V).');
            } else {
              window.Cadence.App.toast('Copied 1:1 doc to clipboard.');
            }
          })
          .catch(() => window.Cadence.App.toast('Could not copy to clipboard.'));
        return true;
      }
      if (act === 'copy-md') {
        Exporter.copyMarkdown(doc)
          .then(() => window.Cadence.App.toast('Copied 1:1 doc as Markdown.'))
          .catch(() => window.Cadence.App.toast('Could not copy to clipboard.'));
        return true;
      }
      if (act === 'download-md') {
        Exporter.downloadMarkdown(doc);
        window.Cadence.App.toast(`Downloaded ${doc.fileBase}.md`);
        return true;
      }
      if (act === 'download-doc') {
        Exporter.downloadWordDoc(doc);
        window.Cadence.App.toast(`Downloaded ${doc.fileBase}.doc (ready for Google Docs or Word).`);
        return true;
      }
      if (act === 'print-pdf') {
        const ok = Exporter.printDocument(doc);
        if (ok) {
          window.Cadence.App.toast('Opened print dialog — choose “Save as PDF” to export.');
        } else {
          window.Cadence.App.toast('Could not open print dialog (check popup blocker).');
        }
        return true;
      }
    }

    const inputEl = e.target.closest('[data-export-input]');
    if (inputEl && e.type === 'change') {
      const field = inputEl.dataset.exportInput;
      if (field === 'reportId' || field === 'audience' || field === 'historyRange' || field === 'historySort') {
        exportDraft[field] = inputEl.value;
        renderExportDocModal(state, field !== 'reportId' && field !== 'audience');
        return true;
      }
      if (field === 'includeCurrent' || field === 'includeCompleted' || field === 'includeRawNotes') {
        exportDraft[field] = Boolean(inputEl.checked);
        renderExportDocModal(state, true);
        return true;
      }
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
