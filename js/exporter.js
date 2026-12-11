(function () {
  window.Cadence = window.Cadence || {};

  const DOC_LINK_STYLE = 'color:#1E5E4A;text-decoration:underline;';
  const S = {
    root: "font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#22201C;font-size:13.5px;line-height:1.55;",
    h1: 'font-size:22px;font-weight:700;color:#191815;margin:0 0 4px 0;line-height:1.25;',
    sub: 'font-size:12.5px;color:#635E56;margin:0 0 12px 0;',
    focus: 'font-size:13px;color:#3D3933;margin:0 0 14px 0;padding:8px 12px;border-left:3px solid #1E5E4A;background:#F4F7F5;',
    h2: 'font-size:15px;font-weight:700;color:#1E5E4A;margin:20px 0 8px 0;padding-bottom:4px;border-bottom:1px solid #DFDAD2;',
    h3: 'font-size:14px;font-weight:700;color:#191815;margin:16px 0 6px 0;',
    label: 'font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#635E56;margin:10px 0 4px 0;',
    ul: 'margin:4px 0 10px 0;padding-left:20px;',
    li: 'margin:0 0 6px 0;',
    meta: 'color:#6E685F;font-size:12px;',
    note: 'color:#555049;font-size:12.5px;margin:2px 0 0 0;',
    prio: 'color:#B43822;font-weight:700;',
    badge: 'font-size:11.5px;font-weight:600;color:#1E5E4A;',
    empty: 'color:#7A746B;font-style:italic;margin:4px 0 10px 0;',
    block: 'margin:0 0 14px 0;padding-bottom:12px;border-bottom:1px solid #ECE8E1;page-break-inside:avoid;break-inside:avoid;',
    lastBlock: 'margin:0;padding-bottom:4px;page-break-inside:avoid;break-inside:avoid;',
    raw: 'margin:6px 0 0 0;padding:8px 12px;border-left:3px solid #D4CEC4;background:#FAF8F5;color:#4A4640;font-size:12px;line-height:1.5;'
  };

  const slugify = (s) => String(s || '1on1').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || '1on1';
  const ownerDisplay = (owner, first) => (owner === 'me' ? 'Me' : owner === 'both' ? 'Shared' : first || 'Report');
  const linkDoc = (str, preserveBreaks) =>
    window.Cadence.Utils.linkifyText(str, { linkStyle: DOC_LINK_STYLE, preserveBreaks: Boolean(preserveBreaks) });

  function filterAndSortHistory(entries, range, sortOrder) {
    const Utils = window.Cadence.Utils;
    if (range === '0') return [];
    const sorted = [...entries].sort(
      (a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    let selected = sorted;
    if (range === '4' || range === '8') selected = sorted.slice(0, Number(range));
    else if (range === '30d' || range === '90d') {
      const cutoff = Utils.toISODate(Utils.addDays(new Date(), range === '30d' ? -30 : -90));
      selected = sorted.filter((e) => (e.date || '') >= cutoff);
    }
    return sortOrder === 'oldest' ? [...selected].reverse() : selected;
  }

  function buildReportDocument(state, options) {
    const Utils = window.Cadence.Utils;
    const opts = {
      reportId: null,
      includeCurrent: true,
      includeCompleted: false,
      historyRange: 'all',
      historySort: 'newest',
      includeRawNotes: false,
      ...(options || {})
    };
    const report = (state.reports || []).find((r) => r.id === opts.reportId);
    if (!report) return null;

    const now = new Date();
    const wk = Utils.getISOWeekInfo(now);
    const reportFirst = report.name.split(/\s+/)[0];
    const followUpsById = new Map((state.followUps || []).map((f) => [f.id, f]));
    const cadenceById = new Map((state.cadenceItems || []).map((c) => [c.id, c]));
    const catMeta = (window.Cadence.Render || {}).CATEGORY_META || {};

    const mapFu = (fu) => ({
      id: fu.id,
      text: fu.text,
      done: Boolean(fu.done),
      ownerLabel: ownerDisplay(fu.owner, reportFirst),
      originDate: fu.originDate || '',
      doneDate: fu.doneAt ? Utils.toISODate(fu.doneAt) : '',
      dueHint: fu.dueHint || '',
      flagged: Boolean(fu.flagged),
      note: fu.note || ''
    });

    const reportFus = (state.followUps || []).filter((f) => f.reportId === report.id);
    const openFollowUps = reportFus
      .filter((f) => !f.done)
      .sort((a, b) => {
        const diff = Number(Utils.isFromPriorWeek(b.originDate)) - Number(Utils.isFromPriorWeek(a.originDate));
        if (diff) return diff;
        if (Boolean(a.flagged) !== Boolean(b.flagged)) return Number(Boolean(b.flagged)) - Number(Boolean(a.flagged));
        return String(a.originDate || '').localeCompare(String(b.originDate || ''));
      })
      .map(mapFu);
    const completedFollowUps = reportFus
      .filter((f) => f.done)
      .sort((a, b) => String(b.doneAt || b.originDate || '').localeCompare(String(a.doneAt || a.originDate || '')))
      .map(mapFu);

    const agendaItems = (state.cadenceItems || [])
      .filter((item) => {
        if (item.archived || !item.active) return false;
        const targeted = item.scope === 'team' || (item.targetReportIds || []).includes(report.id);
        return targeted && Utils.isCadenceDueInWeek(item, wk);
      })
      .map((item) => ({
        id: item.id,
        title: item.title,
        notes: item.notes || '',
        done: Boolean(state.cadenceCompletions?.[Utils.completionKey(item, report.id, wk.key)]),
        cadenceLabel: item.cadence === 'weekly' ? 'Weekly' : item.cadence === 'biweekly' ? 'Biweekly' : 'Upcoming Activity',
        categoryLabel: (catMeta[item.category] || { label: 'Check-in' }).label,
        dueDate: item.dueDate || ''
      }));

    const meetingWeekKeys = new Set();
    const meetingEntries = (state.meetings || [])
      .filter((m) => m.reportId === report.id)
      .map((mtg) => {
        const d = Utils.parseISODate(mtg.date);
        if (d) meetingWeekKeys.add(Utils.getISOWeekInfo(d).key);
        return {
          id: mtg.id,
          date: mtg.date || '',
          createdAt: mtg.createdAt || '',
          source: mtg.source || 'manual',
          sourceLabel: mtg.source === 'gemini' ? 'Gemini Summary' : '1:1 Snapshot',
          summary: (mtg.summary || '').trim(),
          coveredCadenceTitles: Array.isArray(mtg.coveredCadenceTitles) ? mtg.coveredCadenceTitles : [],
          linkedFollowUps: (mtg.createdFollowUpIds || []).map((id) => followUpsById.get(id)).filter(Boolean).map(mapFu),
          rawNotes: (mtg.rawNotes || '').trim()
        };
      });

    // Include prior-week standing check-in completions for weeks without a logged meeting record
    const priorWeeks = new Map();
    Object.entries(state.cadenceCompletions || {}).forEach(([key, ts]) => {
      const [itemId, repId, period] = String(key).split('::');
      if (repId !== report.id || !period || period === 'once' || period >= wk.key || meetingWeekKeys.has(period)) return;
      const item = cadenceById.get(itemId);
      if (!item) return;
      const bucket = priorWeeks.get(period) || { titles: [], latestTs: '' };
      if (!bucket.titles.includes(item.title)) bucket.titles.push(item.title);
      if (ts && String(ts) > bucket.latestTs) bucket.latestTs = String(ts);
      priorWeeks.set(period, bucket);
    });

    const syntheticEntries = Array.from(priorWeeks.entries()).map(([period, b]) => ({
      id: `chk_${period}`,
      date: b.latestTs ? Utils.toISODate(b.latestTs) : '',
      createdAt: b.latestTs || '',
      source: 'checkins',
      sourceLabel: `Standing Check-ins (${period.split('-')[1] || period})`,
      summary: '',
      coveredCadenceTitles: b.titles,
      linkedFollowUps: [],
      rawNotes: ''
    }));

    const allPast = [...meetingEntries, ...syntheticEntries];
    const pastCheckIns = filterAndSortHistory(allPast, opts.historyRange, opts.historySort);

    const subtitleParts = [
      report.role,
      `${report.cadence === 'biweekly' ? 'Biweekly 1:1' : 'Weekly 1:1'}${report.meetingDay ? ` · ${report.meetingDay}s` : ''}`,
      state.settings?.managerName ? `Manager: ${state.settings.managerName}` : '',
      `Exported ${Utils.formatLongDate(now)}`
    ].filter(Boolean);

    return {
      mode: 'report',
      title: `1:1 Doc — ${report.name}`,
      fileBase: `1on1-${slugify(report.name)}-${Utils.toISODate(now)}`,
      subtitleParts,
      focusNote: (report.notes || '').trim(),
      weekLabel: `W${wk.week}`,
      options: opts,
      stats: {
        openFollowUps: opts.includeCurrent ? openFollowUps.length : 0,
        completedFollowUps: opts.includeCompleted ? completedFollowUps.length : 0,
        totalCompletedAvailable: completedFollowUps.length,
        agendaItems: opts.includeCurrent ? agendaItems.length : 0,
        pastCheckIns: pastCheckIns.length,
        totalPastAvailable: allPast.length,
        rawNotesCount: allPast.filter((m) => Boolean(m.rawNotes)).length
      },
      sections: {
        openFollowUps: opts.includeCurrent ? openFollowUps : [],
        agendaItems: opts.includeCurrent ? agendaItems : [],
        completedFollowUps: opts.includeCompleted ? completedFollowUps : [],
        pastCheckIns
      }
    };
  }

  function buildUpwardDocument(state, options) {
    const Utils = window.Cadence.Utils;
    const opts = { audience: 'all', includeCurrent: true, includeCompleted: false, historyRange: 'all', historySort: 'newest', ...(options || {}) };
    const up = state.upward || {};
    const mgr = up.managerName || 'My Manager';
    const dir = up.directorName || 'My Director';
    const cats = (window.Cadence.Render || {}).UPWARD_CATEGORIES || {};
    const now = new Date();
    const matches = (x) => opts.audience === 'all' || x.audience === opts.audience;

    const mapTopic = (i) => ({
      id: i.id,
      text: i.text,
      notes: i.notes || '',
      done: Boolean(i.done),
      priority: Boolean(i.priority),
      audienceLabel: i.audience === 'skip' ? `Skip-Level · ${dir}` : `Manager 1:1 · ${mgr}`,
      categoryLabel: (cats[i.category] || { label: 'Discussion' }).label,
      addedDate: i.createdAt ? Utils.toISODate(i.createdAt) : ''
    });

    const items = Array.isArray(up.items) ? up.items : [];
    const openTopics = items
      .filter((i) => !i.done && matches(i))
      .sort((a, b) => Number(Boolean(b.priority)) - Number(Boolean(a.priority)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
      .map(mapTopic);
    const discussedTopics = items.filter((i) => i.done && matches(i)).map(mapTopic);

    const allPast = (Array.isArray(up.history) ? up.history : []).filter(matches).map((entry) => ({
      id: entry.id,
      date: entry.date || '',
      createdAt: entry.date || '',
      sourceLabel: entry.audience === 'skip' ? `Skip-Level · ${entry.audienceLabel || dir}` : `Manager 1:1 · ${entry.audienceLabel || mgr}`,
      items: (entry.items || []).map((it) => ({
        text: it.text,
        notes: it.notes || '',
        categoryLabel: (cats[it.category] || { label: 'Discussion' }).label
      }))
    }));
    const pastCheckIns = filterAndSortHistory(allPast, opts.historyRange, opts.historySort);

    const title =
      opts.audience === 'manager' ? `1:1 Doc — ${mgr}` : opts.audience === 'skip' ? `Skip-Level 1:1 Doc — ${dir}` : 'Manager & Skip-Level 1:1 Doc';
    const fileSlug = opts.audience === 'manager' ? slugify(mgr) : opts.audience === 'skip' ? `skip-level-${slugify(dir)}` : 'manager-skip-level';
    const cadenceDesc =
      opts.audience === 'manager'
        ? `Manager 1:1 · ${up.managerCadence || 'Weekly'}`
        : opts.audience === 'skip'
        ? `Skip-Level · ${up.directorCadence || 'Monthly'}`
        : `${mgr} (${up.managerCadence || 'Weekly'}) & ${dir} (${up.directorCadence || 'Monthly'})`;

    return {
      mode: 'upward',
      audience: opts.audience,
      title,
      fileBase: `1on1-${fileSlug}-${Utils.toISODate(now)}`,
      subtitleParts: [cadenceDesc, `Exported ${Utils.formatLongDate(now)}`],
      options: opts,
      stats: {
        openTopics: opts.includeCurrent ? openTopics.length : 0,
        discussedTopics: opts.includeCompleted ? discussedTopics.length : 0,
        totalDiscussedAvailable: discussedTopics.length,
        pastCheckIns: pastCheckIns.length,
        totalPastAvailable: allPast.length
      },
      sections: {
        openTopics: opts.includeCurrent ? openTopics : [],
        discussedTopics: opts.includeCompleted ? discussedTopics : [],
        pastCheckIns
      }
    };
  }

  function fuMetaParts(fu, completed) {
    const Utils = window.Cadence.Utils;
    const parts = [fu.ownerLabel];
    if (completed && fu.doneDate) parts.push(`completed ${Utils.formatShortDateWithYear(fu.doneDate)}`);
    else if (fu.originDate) parts.push(`from ${Utils.formatShortDateWithYear(fu.originDate)}`);
    if (!completed && fu.dueHint) parts.push(`due ${fu.dueHint}`);
    return parts.join(' · ');
  }

  function toMarkdown(doc) {
    if (!doc) return '';
    const Utils = window.Cadence.Utils;
    const lines = [`# ${doc.title}`, `> ${doc.subtitleParts.join(' · ')}`];
    const hasNoneSelected = (extraLen) => !doc.options.includeCurrent && (!doc.options.includeCompleted || extraLen === 0) && doc.options.historyRange === '0';

    if (doc.mode === 'report') {
      if (doc.focusNote) lines.push(`> **Focus:** ${doc.focusNote}`);

      if (doc.options.includeCurrent) {
        lines.push('', '## Open Follow-ups');
        if (doc.sections.openFollowUps.length) {
          doc.sections.openFollowUps.forEach((fu) => {
            lines.push(`- [ ] ${fu.flagged ? '**[Priority]** ' : ''}${fu.text} *(${fuMetaParts(fu, false)})*`);
            if (fu.note) lines.push(`  - Note: ${fu.note}`);
          });
        } else lines.push('- None open');

        lines.push('', `## Standing Check-ins & Agenda (${doc.weekLabel})`);
        if (doc.sections.agendaItems.length) {
          doc.sections.agendaItems.forEach((it) => {
            const meta = [it.cadenceLabel, it.categoryLabel, it.dueDate ? `Due ${Utils.formatShortDateWithYear(it.dueDate)}` : ''].filter(Boolean).join(' · ');
            lines.push(`- [${it.done ? 'x' : ' '}] **${it.title}** *(${meta})*`);
            if (it.notes) lines.push(`  - ${it.notes}`);
          });
        } else lines.push('- None scheduled this week');
      }

      if (doc.options.includeCompleted && doc.sections.completedFollowUps.length) {
        lines.push('', '## Completed Follow-ups');
        doc.sections.completedFollowUps.forEach((fu) => {
          lines.push(`- [x] ${fu.text} *(${fuMetaParts(fu, true)})*`);
          if (fu.note) lines.push(`  - Note: ${fu.note}`);
        });
      }

      if (doc.options.historyRange !== '0') {
        lines.push('', '## Past 1:1 Check-ins');
        if (doc.sections.pastCheckIns.length) {
          doc.sections.pastCheckIns.forEach((mtg, idx) => {
            if (idx > 0) lines.push('', '---');
            lines.push('', `### ${Utils.formatLongDate(mtg.date)} — ${mtg.sourceLabel}`);
            if (mtg.summary) lines.push('', mtg.summary);
            if (mtg.coveredCadenceTitles.length) {
              lines.push('', '**Agenda Items Covered**', ...mtg.coveredCadenceTitles.map((t) => `- [x] ${t}`));
            }
            if (mtg.linkedFollowUps.length) {
              lines.push('', '**Action Items**');
              mtg.linkedFollowUps.forEach((it) => {
                const meta = [it.ownerLabel, it.dueHint ? `due ${it.dueHint}` : ''].filter(Boolean).join(' · ');
                lines.push(`- [${it.done ? 'x' : ' '}] ${it.flagged && !it.done ? '**[Priority]** ' : ''}${it.text} *(${meta})*`);
                if (it.note) lines.push(`  - Note: ${it.note}`);
              });
            }
            if (doc.options.includeRawNotes && mtg.rawNotes) {
              lines.push('', '**Pasted Gemini Notes**', ...mtg.rawNotes.split(/\r?\n/).map((l) => `> ${l}`));
            }
          });
        } else lines.push('', '_No past 1:1 check-ins in the selected range._');
      }
      if (hasNoneSelected(doc.sections.completedFollowUps.length)) lines.push('', '_No sections selected._');
    } else {
      const audPrefix = (it) => (doc.audience === 'all' ? `[${it.audienceLabel}] ` : '');
      if (doc.options.includeCurrent) {
        lines.push('', '## Topics to Discuss');
        if (doc.sections.openTopics.length) {
          doc.sections.openTopics.forEach((it) => {
            const added = it.addedDate ? ` *(added ${Utils.formatShortDateWithYear(it.addedDate)})*` : '';
            lines.push(`- [ ] ${it.priority ? '**[Priority]** ' : ''}${audPrefix(it)}[${it.categoryLabel}] ${it.text}${added}`);
            if (it.notes) lines.push(`  - ${it.notes}`);
          });
        } else lines.push('- No open topics queued');
      }

      if (doc.options.includeCompleted && doc.sections.discussedTopics.length) {
        lines.push('', '## Discussed This Meeting');
        doc.sections.discussedTopics.forEach((it) => {
          lines.push(`- [x] ${audPrefix(it)}[${it.categoryLabel}] ${it.text}`);
          if (it.notes) lines.push(`  - ${it.notes}`);
        });
      }

      if (doc.options.historyRange !== '0') {
        lines.push('', '## Past Check-ins');
        if (doc.sections.pastCheckIns.length) {
          doc.sections.pastCheckIns.forEach((entry, idx) => {
            if (idx > 0) lines.push('', '---');
            lines.push('', `### ${Utils.formatLongDate(entry.date)} — ${entry.sourceLabel}`);
            entry.items.forEach((it) => {
              lines.push(`- **[${it.categoryLabel}]** ${it.text}`);
              if (it.notes) lines.push(`  - ${it.notes}`);
            });
          });
        } else lines.push('', '_No past check-ins in the selected range._');
      }
      if (hasNoneSelected(doc.sections.discussedTopics.length)) lines.push('', '_No sections selected._');
    }

    return lines.join('\n').trim() + '\n';
  }

  function toRichHtml(doc) {
    if (!doc) return '';
    const Utils = window.Cadence.Utils;
    const esc = Utils.escapeHtml;
    const ul = (items) => `<ul style="${S.ul}">${items.map((x) => `<li style="${S.li}">${x}</li>`).join('')}</ul>`;
    const noteDiv = (n, prefix) => (n ? `<div style="${S.note}">${prefix || ''}${linkDoc(n)}</div>` : '');
    const metaSpan = (m) => `<span style="${S.meta}">(${esc(m)})</span>`;
    const out = [
      `<div style="${S.root}">`,
      `<h1 style="${S.h1}">${esc(doc.title)}</h1>`,
      `<p style="${S.sub}">${esc(doc.subtitleParts.join(' · '))}</p>`
    ];

    if (doc.mode === 'report') {
      if (doc.focusNote) out.push(`<p style="${S.focus}"><strong>Focus:</strong> ${linkDoc(doc.focusNote)}</p>`);

      if (doc.options.includeCurrent) {
        out.push(`<h2 style="${S.h2}">Open Follow-ups</h2>`);
        out.push(
          doc.sections.openFollowUps.length
            ? ul(doc.sections.openFollowUps.map((fu) => `☐ ${fu.flagged ? `<span style="${S.prio}">[Priority] </span>` : ''}${linkDoc(fu.text)} ${metaSpan(fuMetaParts(fu, false))}${noteDiv(fu.note, 'Note: ')}`))
            : `<p style="${S.empty}">No open follow-ups.</p>`
        );

        out.push(`<h2 style="${S.h2}">Standing Check-ins &amp; Agenda (${esc(doc.weekLabel)})</h2>`);
        out.push(
          doc.sections.agendaItems.length
            ? ul(
                doc.sections.agendaItems.map((it) => {
                  const meta = [it.cadenceLabel, it.categoryLabel, it.dueDate ? `Due ${Utils.formatShortDateWithYear(it.dueDate)}` : ''].filter(Boolean).join(' · ');
                  return `${it.done ? '☑' : '☐'} <strong>${esc(it.title)}</strong> ${metaSpan(meta)}${noteDiv(it.notes)}`;
                })
              )
            : `<p style="${S.empty}">No standing check-ins scheduled this week.</p>`
        );
      }

      if (doc.options.includeCompleted && doc.sections.completedFollowUps.length) {
        out.push(`<h2 style="${S.h2}">Completed Follow-ups</h2>`);
        out.push(
          ul(doc.sections.completedFollowUps.map((fu) => `☑ ${linkDoc(fu.text)} ${metaSpan(fuMetaParts(fu, true))}${noteDiv(fu.note, 'Note: ')}`))
        );
      }

      if (doc.options.historyRange !== '0') {
        out.push(`<h2 style="${S.h2}">Past 1:1 Check-ins</h2>`);
        if (doc.sections.pastCheckIns.length) {
          doc.sections.pastCheckIns.forEach((mtg, idx) => {
            const inner = [`<h3 style="${S.h3}">${esc(Utils.formatLongDate(mtg.date))} <span style="${S.badge}">— ${esc(mtg.sourceLabel)}</span></h3>`];
            if (mtg.summary) inner.push(`<p style="margin:4px 0 8px 0;">${linkDoc(mtg.summary, true)}</p>`);
            if (mtg.coveredCadenceTitles.length) {
              inner.push(`<p style="${S.label}">Agenda Items Covered</p>`, ul(mtg.coveredCadenceTitles.map((t) => `☑ ${esc(t)}`)));
            }
            if (mtg.linkedFollowUps.length) {
              inner.push(
                `<p style="${S.label}">Action Items</p>`,
                ul(
                  mtg.linkedFollowUps.map((it) => {
                    const meta = [it.ownerLabel, it.dueHint ? `due ${it.dueHint}` : ''].filter(Boolean).join(' · ');
                    const txt = it.done ? `<span style="text-decoration:line-through;color:#6E685F;">${linkDoc(it.text)}</span>` : linkDoc(it.text);
                    return `${it.done ? '☑' : '☐'} ${it.flagged && !it.done ? `<span style="${S.prio}">[Priority] </span>` : ''}${txt} ${metaSpan(meta)}${noteDiv(it.note, 'Note: ')}`;
                  })
                )
              );
            }
            if (doc.options.includeRawNotes && mtg.rawNotes) {
              inner.push(`<p style="${S.label}">Pasted Gemini Notes</p>`, `<blockquote style="${S.raw}">${linkDoc(mtg.rawNotes, true)}</blockquote>`);
            }
            out.push(`<div style="${idx === doc.sections.pastCheckIns.length - 1 ? S.lastBlock : S.block}">${inner.join('')}</div>`);
          });
        } else out.push(`<p style="${S.empty}">No past 1:1 check-ins in the selected range.</p>`);
      }

      if (!doc.options.includeCurrent && (!doc.options.includeCompleted || !doc.sections.completedFollowUps.length) && doc.options.historyRange === '0') {
        out.push(`<p style="${S.empty}">No sections selected — enable Current agenda, Completed follow-ups, or Past check-ins above.</p>`);
      }
    } else {
      const audBadge = (it) => (doc.audience === 'all' ? `<span style="${S.badge}">[${esc(it.audienceLabel)}] </span>` : '');
      if (doc.options.includeCurrent) {
        out.push(`<h2 style="${S.h2}">Topics to Discuss</h2>`);
        out.push(
          doc.sections.openTopics.length
            ? ul(
                doc.sections.openTopics.map((it) => {
                  const added = it.addedDate ? ` ${metaSpan(`added ${Utils.formatShortDateWithYear(it.addedDate)}`)}` : '';
                  return `☐ ${it.priority ? `<span style="${S.prio}">[Priority] </span>` : ''}${audBadge(it)}<strong>[${esc(it.categoryLabel)}]</strong> ${linkDoc(it.text)}${added}${noteDiv(it.notes)}`;
                })
              )
            : `<p style="${S.empty}">No open topics queued.</p>`
        );
      }

      if (doc.options.includeCompleted && doc.sections.discussedTopics.length) {
        out.push(`<h2 style="${S.h2}">Discussed This Meeting</h2>`);
        out.push(
          ul(doc.sections.discussedTopics.map((it) => `☑ ${audBadge(it)}<strong>[${esc(it.categoryLabel)}]</strong> ${linkDoc(it.text)}${noteDiv(it.notes)}`))
        );
      }

      if (doc.options.historyRange !== '0') {
        out.push(`<h2 style="${S.h2}">Past Check-ins</h2>`);
        if (doc.sections.pastCheckIns.length) {
          doc.sections.pastCheckIns.forEach((entry, idx) => {
            const inner = [
              `<h3 style="${S.h3}">${esc(Utils.formatLongDate(entry.date))} <span style="${S.badge}">— ${esc(entry.sourceLabel)}</span></h3>`,
              entry.items.length ? ul(entry.items.map((it) => `<strong>[${esc(it.categoryLabel)}]</strong> ${linkDoc(it.text)}${noteDiv(it.notes)}`)) : ''
            ];
            out.push(`<div style="${idx === doc.sections.pastCheckIns.length - 1 ? S.lastBlock : S.block}">${inner.join('')}</div>`);
          });
        } else out.push(`<p style="${S.empty}">No past check-ins in the selected range.</p>`);
      }

      if (!doc.options.includeCurrent && (!doc.options.includeCompleted || !doc.sections.discussedTopics.length) && doc.options.historyRange === '0') {
        out.push(`<p style="${S.empty}">No sections selected — enable Current open topics, Discussed items, or Past check-ins above.</p>`);
      }
    }

    out.push('</div>');
    return out.join('\n');
  }

  function wrapStandaloneHtml(doc, isWord) {
    const title = window.Cadence.Utils.escapeHtml(doc.title);
    const open = isWord
      ? '\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">'
      : '<!DOCTYPE html>\n<html lang="en">';
    const extraHead = isWord
      ? '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->'
      : '';
    const css = isWord
      ? '@page{size:letter;margin:0.75in;}body{margin:0;background:#fff;color:#22201C;font-family:Arial,Helvetica,sans-serif;}a{color:#1E5E4A;text-decoration:underline;}'
      : '@page{size:auto;margin:0.65in;}html,body{margin:0;background:#fff;color:#22201C;-webkit-print-color-adjust:exact;print-color-adjust:exact;}body{max-width:740px;margin:0 auto;padding:12px 4px;}a{color:#1E5E4A;text-decoration:underline;}';
    return `${open}\n<head>\n<meta charset="utf-8" />\n<title>${title}</title>\n${extraHead}\n<style>${css}</style>\n</head>\n<body>\n${toRichHtml(doc)}\n</body>\n</html>`;
  }

  const toWordDocHtml = (doc) => wrapStandaloneHtml(doc, true);
  const toPrintableHtml = (doc) => wrapStandaloneHtml(doc, false);

  async function copyForGoogleDocs(doc) {
    const html = toRichHtml(doc);
    const plain = toMarkdown(doc);

    if (navigator.clipboard?.write && typeof ClipboardItem === 'function') {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' })
          })
        ]);
        return 'rich';
      } catch (_) {}
    }

    try {
      const box = document.createElement('div');
      box.setAttribute('contenteditable', 'true');
      box.style.cssText = 'position:fixed;left:-99999px;top:0;opacity:0;';
      box.innerHTML = html;
      document.body.appendChild(box);
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(box);
      sel.removeAllRanges();
      sel.addRange(range);
      const ok = document.execCommand('copy');
      sel.removeAllRanges();
      document.body.removeChild(box);
      if (ok) return 'rich';
    } catch (_) {}

    await window.Cadence.Utils.copyText(plain);
    return 'plain';
  }

  function printDocument(doc) {
    const html = toPrintableHtml(doc);
    try {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);
      const win = iframe.contentWindow;
      win.document.open();
      win.document.write(html);
      win.document.close();
      const cleanup = () => iframe.parentNode && iframe.parentNode.removeChild(iframe);
      win.onafterprint = cleanup;
      setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (_) {
          cleanup();
        }
      }, 120);
      setTimeout(cleanup, 60000);
      return true;
    } catch (_) {
      const popup = window.open('', '_blank');
      if (!popup) return false;
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => popup.print(), 150);
      return true;
    }
  }

  window.Cadence.Exporter = {
    buildReportDocument,
    buildUpwardDocument,
    toMarkdown,
    toRichHtml,
    toWordDocHtml,
    toPrintableHtml,
    copyForGoogleDocs,
    copyMarkdown: (doc) => window.Cadence.Utils.copyText(toMarkdown(doc)),
    downloadMarkdown: (doc) => window.Cadence.Utils.downloadBlob(toMarkdown(doc), `${doc.fileBase}.md`, 'text/markdown;charset=utf-8'),
    downloadWordDoc: (doc) => window.Cadence.Utils.downloadBlob(toWordDocHtml(doc), `${doc.fileBase}.doc`, 'application/msword;charset=utf-8'),
    printDocument
  };
})();
