(function () {
  window.Cadence = window.Cadence || {};

  function slugify(str) {
    const cleaned = String(str || '1on1')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return cleaned || '1on1';
  }

  function formatLongDate(date) {
    if (!date) return 'Undated';
    const Utils = window.Cadence.Utils;
    const d = typeof date === 'string' ? Utils.parseISODate(date) : new Date(date);
    if (!d || isNaN(d.getTime())) return String(date);
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function formatShortDateWithYear(iso) {
    const Utils = window.Cadence.Utils;
    const d = Utils.parseISODate(iso);
    if (!d) return '';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function trimTrailingUrlPunct(url) {
    let trimmed = url;
    let suffix = '';
    while (trimmed.length > 0) {
      const last = trimmed[trimmed.length - 1];
      if (/[.,;:!?'"`]/.test(last)) {
        suffix = last + suffix;
        trimmed = trimmed.slice(0, -1);
      } else if (last === ')') {
        const opens = (trimmed.match(/\(/g) || []).length;
        const closes = (trimmed.match(/\)/g) || []).length;
        if (closes > opens) {
          suffix = last + suffix;
          trimmed = trimmed.slice(0, -1);
        } else {
          break;
        }
      } else if (last === ']') {
        const opens = (trimmed.match(/\[/g) || []).length;
        const closes = (trimmed.match(/\]/g) || []).length;
        if (closes > opens) {
          suffix = last + suffix;
          trimmed = trimmed.slice(0, -1);
        } else {
          break;
        }
      } else {
        break;
      }
    }
    return { url: trimmed, suffix };
  }

  function linkifyForDoc(str, preserveBreaks) {
    const Utils = window.Cadence.Utils;
    if (str == null || str === '') return '';
    const text = String(str);
    const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+|(?<![@\w])www\.[^\s<>"']+)/gi;
    let out = '';
    let lastIndex = 0;
    let match;

    const esc = (chunk) => {
      const escaped = Utils.escapeHtml(chunk);
      return preserveBreaks ? escaped.replace(/\r?\n/g, '<br>') : escaped;
    };

    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out += esc(text.slice(lastIndex, match.index));
      }
      if (match[1] && match[2]) {
        const label = match[1].trim();
        const href = match[2].trim();
        out += `<a href="${Utils.escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="color:#1E5E4A; text-decoration:underline;">${Utils.escapeHtml(label)}</a>`;
      } else {
        const { url, suffix } = trimTrailingUrlPunct(match[0]);
        if (url.length > 4) {
          const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
          const label = Utils.shortenUrl(href);
          out += `<a href="${Utils.escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="color:#1E5E4A; text-decoration:underline;">${Utils.escapeHtml(label)}</a>${esc(suffix)}`;
        } else {
          out += esc(match[0]);
        }
      }
      lastIndex = tokenRe.lastIndex;
    }

    if (lastIndex < text.length) {
      out += esc(text.slice(lastIndex));
    }
    return out;
  }

  function filterAndSortHistory(entries, range, sortOrder) {
    const Utils = window.Cadence.Utils;
    const newestFirst = [...entries].sort((a, b) => {
      const cmp = String(b.date || '').localeCompare(String(a.date || ''));
      if (cmp !== 0) return cmp;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    if (range === '0') return [];

    let selected = newestFirst;
    if (range === '4') {
      selected = newestFirst.slice(0, 4);
    } else if (range === '8') {
      selected = newestFirst.slice(0, 8);
    } else if (range === '30d' || range === '90d') {
      const days = range === '30d' ? 30 : 90;
      const cutoffISO = Utils.toISODate(Utils.addDays(new Date(), -days));
      selected = newestFirst.filter((e) => (e.date || '') >= cutoffISO);
    }

    if (sortOrder === 'oldest') {
      return [...selected].reverse();
    }
    return selected;
  }

  function ownerDisplay(owner, reportFirst) {
    if (owner === 'me') return 'Me';
    if (owner === 'both') return 'Shared';
    return reportFirst || 'Report';
  }

  // =========================================================================
  // DOCUMENT BUILDERS (DIRECT REPORT 1:1 & UPWARD MANAGER/SKIP-LEVEL 1:1)
  // =========================================================================

  function buildReportDocument(state, options) {
    const Utils = window.Cadence.Utils;
    const Render = window.Cadence.Render || {};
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
    const todayISO = Utils.toISODate(now);
    const wk = Utils.getISOWeekInfo(now);
    const reportFirst = report.name.split(/\s+/)[0];
    const followUpsById = new Map((state.followUps || []).map((f) => [f.id, f]));
    const cadenceById = new Map((state.cadenceItems || []).map((c) => [c.id, c]));

    // Follow-ups
    const allReportFollowUps = (state.followUps || []).filter((f) => f.reportId === report.id);
    const openFollowUps = allReportFollowUps
      .filter((f) => !f.done)
      .sort((a, b) => {
        const aPrior = Utils.isFromPriorWeek(a.originDate) ? 1 : 0;
        const bPrior = Utils.isFromPriorWeek(b.originDate) ? 1 : 0;
        if (aPrior !== bPrior) return bPrior - aPrior;
        if (Boolean(a.flagged) !== Boolean(b.flagged)) return Number(Boolean(b.flagged)) - Number(Boolean(a.flagged));
        return String(a.originDate || '').localeCompare(String(b.originDate || ''));
      })
      .map((fu) => ({
        id: fu.id,
        text: fu.text,
        done: false,
        ownerLabel: ownerDisplay(fu.owner, reportFirst),
        originDate: fu.originDate || '',
        dueHint: fu.dueHint || '',
        flagged: Boolean(fu.flagged),
        note: fu.note || ''
      }));

    const completedFollowUps = allReportFollowUps
      .filter((f) => f.done)
      .sort((a, b) => String(b.doneAt || b.originDate || '').localeCompare(String(a.doneAt || a.originDate || '')))
      .map((fu) => ({
        id: fu.id,
        text: fu.text,
        done: true,
        ownerLabel: ownerDisplay(fu.owner, reportFirst),
        originDate: fu.originDate || '',
        doneDate: fu.doneAt ? Utils.toISODate(fu.doneAt) : '',
        dueHint: fu.dueHint || '',
        flagged: Boolean(fu.flagged),
        note: fu.note || ''
      }));

    // Current week standing check-ins & agenda
    const catMeta = Render.CATEGORY_META || {};
    const agendaItems = (state.cadenceItems || [])
      .filter((item) => {
        if (item.archived || !item.active) return false;
        const targeted = item.scope === 'team' || (item.targetReportIds || []).includes(report.id);
        return targeted && Utils.isCadenceDueInWeek(item, wk);
      })
      .map((item) => {
        const key = Utils.completionKey(item, report.id, wk.key);
        const cadenceLabel =
          item.cadence === 'weekly' ? 'Weekly' : item.cadence === 'biweekly' ? 'Biweekly' : 'Upcoming Activity';
        return {
          id: item.id,
          title: item.title,
          notes: item.notes || '',
          done: Boolean(state.cadenceCompletions && state.cadenceCompletions[key]),
          cadenceLabel,
          categoryLabel: (catMeta[item.category] || { label: 'Check-in' }).label,
          scopeLabel: item.scope === 'team' ? 'Whole Team' : 'Individual',
          dueDate: item.dueDate || ''
        };
      });

    // Past 1:1 meetings archive + any unrecorded prior-week standing check-in completions
    const meetingWeekKeys = new Set();
    const meetingEntries = (state.meetings || [])
      .filter((m) => m.reportId === report.id)
      .map((mtg) => {
        const d = Utils.parseISODate(mtg.date);
        if (d) meetingWeekKeys.add(Utils.getISOWeekInfo(d).key);
        const linkedFollowUps = (mtg.createdFollowUpIds || [])
          .map((fid) => followUpsById.get(fid))
          .filter(Boolean)
          .map((fu) => ({
            text: fu.text,
            done: Boolean(fu.done),
            ownerLabel: ownerDisplay(fu.owner, reportFirst),
            dueHint: fu.dueHint || '',
            flagged: Boolean(fu.flagged),
            note: fu.note || ''
          }));
        return {
          id: mtg.id,
          date: mtg.date || '',
          createdAt: mtg.createdAt || '',
          source: mtg.source || 'manual',
          sourceLabel: mtg.source === 'gemini' ? 'Gemini Summary' : '1:1 Snapshot',
          summary: (mtg.summary || '').trim(),
          coveredCadenceTitles: Array.isArray(mtg.coveredCadenceTitles) ? mtg.coveredCadenceTitles : [],
          linkedFollowUps,
          rawNotes: (mtg.rawNotes || '').trim()
        };
      });

    // Gather prior-week standing check-in completions for weeks without a logged meeting record
    const priorWeekCompletions = new Map();
    Object.entries(state.cadenceCompletions || {}).forEach(([key, ts]) => {
      const parts = String(key).split('::');
      if (parts.length !== 3) return;
      const [itemId, repId, period] = parts;
      if (repId !== report.id) return;
      if (!period || period === 'once' || period >= wk.key) return;
      if (meetingWeekKeys.has(period)) return;
      const item = cadenceById.get(itemId);
      if (!item) return;
      if (!priorWeekCompletions.has(period)) {
        priorWeekCompletions.set(period, { titles: [], latestTs: '' });
      }
      const bucket = priorWeekCompletions.get(period);
      if (!bucket.titles.includes(item.title)) bucket.titles.push(item.title);
      if (ts && String(ts) > bucket.latestTs) bucket.latestTs = String(ts);
    });

    const syntheticCheckInEntries = Array.from(priorWeekCompletions.entries()).map(([period, bucket]) => {
      const isoDate = bucket.latestTs ? Utils.toISODate(bucket.latestTs) : '';
      const weekPart = period.split('-')[1] || period;
      return {
        id: `chk_${period}`,
        date: isoDate,
        createdAt: bucket.latestTs || '',
        source: 'checkins',
        sourceLabel: `Standing Check-ins (${weekPart})`,
        summary: '',
        coveredCadenceTitles: bucket.titles,
        linkedFollowUps: [],
        rawNotes: ''
      };
    });

    const allPastCheckIns = [...meetingEntries, ...syntheticCheckInEntries];
    const pastCheckIns = filterAndSortHistory(allPastCheckIns, opts.historyRange, opts.historySort);
    const rawNotesCount = allPastCheckIns.filter((m) => Boolean(m.rawNotes)).length;

    const cadenceSummary = `${report.cadence === 'biweekly' ? 'Biweekly 1:1' : 'Weekly 1:1'}${
      report.meetingDay ? ` · ${report.meetingDay}s` : ''
    }`;
    const subtitleParts = [];
    if (report.role) subtitleParts.push(report.role);
    subtitleParts.push(cadenceSummary);
    if (state.settings && state.settings.managerName) {
      subtitleParts.push(`Manager: ${state.settings.managerName}`);
    }
    subtitleParts.push(`Exported ${formatLongDate(now)}`);

    return {
      mode: 'report',
      title: `1:1 Doc — ${report.name}`,
      subjectName: report.name,
      reportFirst,
      fileBase: `1on1-${slugify(report.name)}-${todayISO}`,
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
        totalPastAvailable: allPastCheckIns.length,
        rawNotesCount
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
    const Render = window.Cadence.Render || {};
    const opts = {
      audience: 'all', // 'all' | 'manager' | 'skip'
      includeCurrent: true,
      includeCompleted: false,
      historyRange: 'all',
      historySort: 'newest',
      ...(options || {})
    };

    const up = state.upward || {
      managerName: 'My Manager',
      managerCadence: 'Weekly',
      directorName: 'My Director',
      directorCadence: 'Monthly',
      items: [],
      history: []
    };
    const managerLabel = up.managerName || 'My Manager';
    const directorLabel = up.directorName || 'My Director';
    const cats = Render.UPWARD_CATEGORIES || {};
    const now = new Date();
    const todayISO = Utils.toISODate(now);

    const matchesAudience = (item) => opts.audience === 'all' || item.audience === opts.audience;
    const allItems = Array.isArray(up.items) ? up.items : [];

    const mapTopic = (item) => ({
      id: item.id,
      text: item.text,
      notes: item.notes || '',
      done: Boolean(item.done),
      priority: Boolean(item.priority),
      audience: item.audience || 'manager',
      audienceLabel: item.audience === 'skip' ? `Skip-Level · ${directorLabel}` : `Manager 1:1 · ${managerLabel}`,
      categoryLabel: (cats[item.category] || { label: 'Discussion' }).label,
      addedDate: item.createdAt ? Utils.toISODate(item.createdAt) : ''
    });

    const openTopics = allItems
      .filter((i) => !i.done && matchesAudience(i))
      .sort((a, b) => {
        if (Boolean(b.priority) !== Boolean(a.priority)) return Number(Boolean(b.priority)) - Number(Boolean(a.priority));
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      })
      .map(mapTopic);

    const discussedTopics = allItems
      .filter((i) => i.done && matchesAudience(i))
      .map(mapTopic);

    const allPast = (Array.isArray(up.history) ? up.history : [])
      .filter((h) => opts.audience === 'all' || h.audience === opts.audience)
      .map((entry) => ({
        id: entry.id,
        date: entry.date || '',
        createdAt: entry.date || '',
        audience: entry.audience || 'manager',
        sourceLabel:
          entry.audience === 'skip'
            ? `Skip-Level · ${entry.audienceLabel || directorLabel}`
            : `Manager 1:1 · ${entry.audienceLabel || managerLabel}`,
        items: (entry.items || []).map((it) => ({
          text: it.text,
          notes: it.notes || '',
          categoryLabel: (cats[it.category] || { label: 'Discussion' }).label
        }))
      }));

    const pastCheckIns = filterAndSortHistory(allPast, opts.historyRange, opts.historySort);

    const title =
      opts.audience === 'manager'
        ? `1:1 Doc — ${managerLabel}`
        : opts.audience === 'skip'
        ? `Skip-Level 1:1 Doc — ${directorLabel}`
        : 'Manager & Skip-Level 1:1 Doc';

    const fileSlug =
      opts.audience === 'manager'
        ? slugify(managerLabel)
        : opts.audience === 'skip'
        ? `skip-level-${slugify(directorLabel)}`
        : 'manager-skip-level';

    const subtitleParts = [];
    if (opts.audience === 'manager') {
      subtitleParts.push(`Manager 1:1 · ${up.managerCadence || 'Weekly'}`);
    } else if (opts.audience === 'skip') {
      subtitleParts.push(`Skip-Level · ${up.directorCadence || 'Monthly'}`);
    } else {
      subtitleParts.push(`${managerLabel} (${up.managerCadence || 'Weekly'}) & ${directorLabel} (${up.directorCadence || 'Monthly'})`);
    }
    subtitleParts.push(`Exported ${formatLongDate(now)}`);

    return {
      mode: 'upward',
      audience: opts.audience,
      title,
      subjectName: opts.audience === 'skip' ? directorLabel : opts.audience === 'manager' ? managerLabel : 'Manager & Skip-Level',
      fileBase: `1on1-${fileSlug}-${todayISO}`,
      subtitleParts,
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

  // =========================================================================
  // FORMATTERS: MARKDOWN, RICH HTML (GOOGLE DOCS / PREVIEW), .DOC, PRINT PDF
  // =========================================================================

  function toMarkdown(doc) {
    if (!doc) return '';
    const lines = [`# ${doc.title}`, `> ${doc.subtitleParts.join(' · ')}`];

    if (doc.mode === 'report') {
      if (doc.focusNote) {
        lines.push(`> **Focus:** ${doc.focusNote}`);
      }

      if (doc.options.includeCurrent) {
        lines.push('', '## Open Follow-ups');
        if (doc.sections.openFollowUps.length > 0) {
          doc.sections.openFollowUps.forEach((fu) => {
            const meta = [fu.ownerLabel];
            if (fu.originDate) meta.push(`from ${formatShortDateWithYear(fu.originDate)}`);
            if (fu.dueHint) meta.push(`due ${fu.dueHint}`);
            const prio = fu.flagged ? '**[Priority]** ' : '';
            lines.push(`- [ ] ${prio}${fu.text} *(${meta.join(' · ')})*`);
            if (fu.note) lines.push(`  - Note: ${fu.note}`);
          });
        } else {
          lines.push('- None open');
        }

        lines.push('', `## Standing Check-ins & Agenda (${doc.weekLabel})`);
        if (doc.sections.agendaItems.length > 0) {
          doc.sections.agendaItems.forEach((item) => {
            const mark = item.done ? 'x' : ' ';
            const meta = [item.cadenceLabel, item.categoryLabel];
            if (item.dueDate) meta.push(`Due ${formatShortDateWithYear(item.dueDate)}`);
            lines.push(`- [${mark}] **${item.title}** *(${meta.join(' · ')})*`);
            if (item.notes) lines.push(`  - ${item.notes}`);
          });
        } else {
          lines.push('- None scheduled this week');
        }
      }

      if (doc.options.includeCompleted && doc.sections.completedFollowUps.length > 0) {
        lines.push('', '## Completed Follow-ups');
        doc.sections.completedFollowUps.forEach((fu) => {
          const meta = [fu.ownerLabel];
          if (fu.doneDate) meta.push(`completed ${formatShortDateWithYear(fu.doneDate)}`);
          else if (fu.originDate) meta.push(`from ${formatShortDateWithYear(fu.originDate)}`);
          lines.push(`- [x] ${fu.text} *(${meta.join(' · ')})*`);
          if (fu.note) lines.push(`  - Note: ${fu.note}`);
        });
      }

      if (doc.options.historyRange !== '0') {
        lines.push('', '## Past 1:1 Check-ins');
        if (doc.sections.pastCheckIns.length > 0) {
          doc.sections.pastCheckIns.forEach((mtg, idx) => {
            if (idx > 0) lines.push('', '---');
            lines.push('', `### ${formatLongDate(mtg.date)} — ${mtg.sourceLabel}`);
            if (mtg.summary) {
              lines.push('', mtg.summary);
            }
            if (mtg.coveredCadenceTitles && mtg.coveredCadenceTitles.length > 0) {
              lines.push('', '**Agenda Items Covered**');
              mtg.coveredCadenceTitles.forEach((t) => {
                lines.push(`- [x] ${t}`);
              });
            }
            if (mtg.linkedFollowUps && mtg.linkedFollowUps.length > 0) {
              lines.push('', '**Action Items**');
              mtg.linkedFollowUps.forEach((it) => {
                const mark = it.done ? 'x' : ' ';
                const meta = [it.ownerLabel];
                if (it.dueHint) meta.push(`due ${it.dueHint}`);
                const prio = it.flagged && !it.done ? '**[Priority]** ' : '';
                lines.push(`- [${mark}] ${prio}${it.text} *(${meta.join(' · ')})*`);
                if (it.note) lines.push(`  - Note: ${it.note}`);
              });
            }
            if (doc.options.includeRawNotes && mtg.rawNotes) {
              lines.push('', '**Pasted Gemini Notes**');
              mtg.rawNotes.split(/\r?\n/).forEach((line) => {
                lines.push(`> ${line}`);
              });
            }
          });
        } else {
          lines.push('', '_No past 1:1 check-ins in the selected range._');
        }
      }

      if (
        !doc.options.includeCurrent &&
        (!doc.options.includeCompleted || doc.sections.completedFollowUps.length === 0) &&
        doc.options.historyRange === '0'
      ) {
        lines.push('', '_No sections selected._');
      }
    } else {
      // Upward 1:1 Markdown
      if (doc.options.includeCurrent) {
        lines.push('', '## Topics to Discuss');
        if (doc.sections.openTopics.length > 0) {
          doc.sections.openTopics.forEach((it) => {
            const prio = it.priority ? '**[Priority]** ' : '';
            const aud = doc.audience === 'all' ? `[${it.audienceLabel}] ` : '';
            const added = it.addedDate ? ` *(added ${formatShortDateWithYear(it.addedDate)})*` : '';
            lines.push(`- [ ] ${prio}${aud}[${it.categoryLabel}] ${it.text}${added}`);
            if (it.notes) lines.push(`  - ${it.notes}`);
          });
        } else {
          lines.push('- No open topics queued');
        }
      }

      if (doc.options.includeCompleted && doc.sections.discussedTopics.length > 0) {
        lines.push('', '## Discussed This Meeting');
        doc.sections.discussedTopics.forEach((it) => {
          const aud = doc.audience === 'all' ? `[${it.audienceLabel}] ` : '';
          lines.push(`- [x] ${aud}[${it.categoryLabel}] ${it.text}`);
          if (it.notes) lines.push(`  - ${it.notes}`);
        });
      }

      if (doc.options.historyRange !== '0') {
        lines.push('', '## Past Check-ins');
        if (doc.sections.pastCheckIns.length > 0) {
          doc.sections.pastCheckIns.forEach((entry, idx) => {
            if (idx > 0) lines.push('', '---');
            lines.push('', `### ${formatLongDate(entry.date)} — ${entry.sourceLabel}`);
            if (entry.items && entry.items.length > 0) {
              entry.items.forEach((it) => {
                lines.push(`- **[${it.categoryLabel}]** ${it.text}`);
                if (it.notes) lines.push(`  - ${it.notes}`);
              });
            }
          });
        } else {
          lines.push('', '_No past check-ins in the selected range._');
        }
      }

      if (
        !doc.options.includeCurrent &&
        (!doc.options.includeCompleted || doc.sections.discussedTopics.length === 0) &&
        doc.options.historyRange === '0'
      ) {
        lines.push('', '_No sections selected._');
      }
    }

    return lines.join('\n').trim() + '\n';
  }

  function toRichHtml(doc) {
    if (!doc) return '';
    const Utils = window.Cadence.Utils;

    const styles = {
      root: "font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; color: #22201C; font-size: 13.5px; line-height: 1.55;",
      h1: 'font-size: 22px; font-weight: 700; color: #191815; margin: 0 0 4px 0; line-height: 1.25;',
      subtitle: 'font-size: 12.5px; color: #635E56; margin: 0 0 12px 0;',
      focus: 'font-size: 13px; color: #3D3933; margin: 0 0 14px 0; padding: 8px 12px; border-left: 3px solid #1E5E4A; background: #F4F7F5;',
      h2: 'font-size: 15px; font-weight: 700; color: #1E5E4A; margin: 20px 0 8px 0; padding-bottom: 4px; border-bottom: 1px solid #DFDAD2;',
      h3: 'font-size: 14px; font-weight: 700; color: #191815; margin: 16px 0 6px 0;',
      sublabel: 'font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #635E56; margin: 10px 0 4px 0;',
      ul: 'margin: 4px 0 10px 0; padding-left: 20px;',
      li: 'margin: 0 0 6px 0;',
      meta: 'color: #6E685F; font-size: 12px;',
      note: 'color: #555049; font-size: 12.5px; margin: 2px 0 0 0;',
      prio: 'color: #B43822; font-weight: 700;',
      badge: 'font-size: 11.5px; font-weight: 600; color: #1E5E4A;',
      empty: 'color: #7A746B; font-style: italic; margin: 4px 0 10px 0;',
      checkinBlock: 'margin: 0 0 14px 0; padding-bottom: 12px; border-bottom: 1px solid #ECE8E1; page-break-inside: avoid; break-inside: avoid;',
      rawBox: 'margin: 6px 0 0 0; padding: 8px 12px; border-left: 3px solid #D4CEC4; background: #FAF8F5; color: #4A4640; font-size: 12px; line-height: 1.5;'
    };

    const parts = [];
    parts.push(`<div style="${styles.root}">`);
    parts.push(`<h1 style="${styles.h1}">${Utils.escapeHtml(doc.title)}</h1>`);
    parts.push(`<p style="${styles.subtitle}">${Utils.escapeHtml(doc.subtitleParts.join(' · '))}</p>`);

    if (doc.mode === 'report') {
      if (doc.focusNote) {
        parts.push(`<p style="${styles.focus}"><strong>Focus:</strong> ${linkifyForDoc(doc.focusNote, false)}</p>`);
      }

      if (doc.options.includeCurrent) {
        parts.push(`<h2 style="${styles.h2}">Open Follow-ups</h2>`);
        if (doc.sections.openFollowUps.length > 0) {
          parts.push(`<ul style="${styles.ul}">`);
          doc.sections.openFollowUps.forEach((fu) => {
            const meta = [fu.ownerLabel];
            if (fu.originDate) meta.push(`from ${formatShortDateWithYear(fu.originDate)}`);
            if (fu.dueHint) meta.push(`due ${fu.dueHint}`);
            const prio = fu.flagged ? `<span style="${styles.prio}">[Priority] </span>` : '';
            const noteHtml = fu.note ? `<div style="${styles.note}">Note: ${linkifyForDoc(fu.note, false)}</div>` : '';
            parts.push(
              `<li style="${styles.li}">☐ ${prio}${linkifyForDoc(fu.text, false)} <span style="${styles.meta}">(${Utils.escapeHtml(meta.join(' · '))})</span>${noteHtml}</li>`
            );
          });
          parts.push('</ul>');
        } else {
          parts.push(`<p style="${styles.empty}">No open follow-ups.</p>`);
        }

        parts.push(`<h2 style="${styles.h2}">Standing Check-ins &amp; Agenda (${Utils.escapeHtml(doc.weekLabel)})</h2>`);
        if (doc.sections.agendaItems.length > 0) {
          parts.push(`<ul style="${styles.ul}">`);
          doc.sections.agendaItems.forEach((item) => {
            const check = item.done ? '☑' : '☐';
            const meta = [item.cadenceLabel, item.categoryLabel];
            if (item.dueDate) meta.push(`Due ${formatShortDateWithYear(item.dueDate)}`);
            const noteHtml = item.notes ? `<div style="${styles.note}">${linkifyForDoc(item.notes, false)}</div>` : '';
            parts.push(
              `<li style="${styles.li}">${check} <strong>${Utils.escapeHtml(item.title)}</strong> <span style="${styles.meta}">(${Utils.escapeHtml(meta.join(' · '))})</span>${noteHtml}</li>`
            );
          });
          parts.push('</ul>');
        } else {
          parts.push(`<p style="${styles.empty}">No standing check-ins scheduled this week.</p>`);
        }
      }

      if (doc.options.includeCompleted && doc.sections.completedFollowUps.length > 0) {
        parts.push(`<h2 style="${styles.h2}">Completed Follow-ups</h2>`);
        parts.push(`<ul style="${styles.ul}">`);
        doc.sections.completedFollowUps.forEach((fu) => {
          const meta = [fu.ownerLabel];
          if (fu.doneDate) meta.push(`completed ${formatShortDateWithYear(fu.doneDate)}`);
          else if (fu.originDate) meta.push(`from ${formatShortDateWithYear(fu.originDate)}`);
          const noteHtml = fu.note ? `<div style="${styles.note}">Note: ${linkifyForDoc(fu.note, false)}</div>` : '';
          parts.push(
            `<li style="${styles.li}">☑ ${linkifyForDoc(fu.text, false)} <span style="${styles.meta}">(${Utils.escapeHtml(meta.join(' · '))})</span>${noteHtml}</li>`
          );
        });
        parts.push('</ul>');
      }

      if (doc.options.historyRange !== '0') {
        parts.push(`<h2 style="${styles.h2}">Past 1:1 Check-ins</h2>`);
        if (doc.sections.pastCheckIns.length > 0) {
          doc.sections.pastCheckIns.forEach((mtg, idx) => {
            const isLast = idx === doc.sections.pastCheckIns.length - 1;
            const blockStyle = isLast
              ? 'margin: 0; padding-bottom: 4px; page-break-inside: avoid; break-inside: avoid;'
              : styles.checkinBlock;
            parts.push(`<div style="${blockStyle}">`);
            parts.push(
              `<h3 style="${styles.h3}">${Utils.escapeHtml(formatLongDate(mtg.date))} <span style="${styles.badge}">— ${Utils.escapeHtml(mtg.sourceLabel)}</span></h3>`
            );
            if (mtg.summary) {
              parts.push(`<p style="margin: 4px 0 8px 0;">${linkifyForDoc(mtg.summary, true)}</p>`);
            }
            if (mtg.coveredCadenceTitles && mtg.coveredCadenceTitles.length > 0) {
              parts.push(`<p style="${styles.sublabel}">Agenda Items Covered</p>`);
              parts.push(`<ul style="${styles.ul}">`);
              mtg.coveredCadenceTitles.forEach((t) => {
                parts.push(`<li style="${styles.li}">☑ ${Utils.escapeHtml(t)}</li>`);
              });
              parts.push('</ul>');
            }
            if (mtg.linkedFollowUps && mtg.linkedFollowUps.length > 0) {
              parts.push(`<p style="${styles.sublabel}">Action Items</p>`);
              parts.push(`<ul style="${styles.ul}">`);
              mtg.linkedFollowUps.forEach((it) => {
                const check = it.done ? '☑' : '☐';
                const meta = [it.ownerLabel];
                if (it.dueHint) meta.push(`due ${it.dueHint}`);
                const prio = it.flagged && !it.done ? `<span style="${styles.prio}">[Priority] </span>` : '';
                const textStyle = it.done ? 'text-decoration: line-through; color: #6E685F;' : '';
                const noteHtml = it.note ? `<div style="${styles.note}">Note: ${linkifyForDoc(it.note, false)}</div>` : '';
                parts.push(
                  `<li style="${styles.li}">${check} ${prio}<span style="${textStyle}">${linkifyForDoc(it.text, false)}</span> <span style="${styles.meta}">(${Utils.escapeHtml(meta.join(' · '))})</span>${noteHtml}</li>`
                );
              });
              parts.push('</ul>');
            }
            if (doc.options.includeRawNotes && mtg.rawNotes) {
              parts.push(`<p style="${styles.sublabel}">Pasted Gemini Notes</p>`);
              parts.push(`<blockquote style="${styles.rawBox}">${linkifyForDoc(mtg.rawNotes, true)}</blockquote>`);
            }
            parts.push('</div>');
          });
        } else {
          parts.push(`<p style="${styles.empty}">No past 1:1 check-ins in the selected range.</p>`);
        }
      }

      if (
        !doc.options.includeCurrent &&
        (!doc.options.includeCompleted || doc.sections.completedFollowUps.length === 0) &&
        doc.options.historyRange === '0'
      ) {
        parts.push(`<p style="${styles.empty}">No sections selected — enable Current agenda, Completed follow-ups, or Past check-ins above.</p>`);
      }
    } else {
      // Upward 1:1 Rich HTML
      if (doc.options.includeCurrent) {
        parts.push(`<h2 style="${styles.h2}">Topics to Discuss</h2>`);
        if (doc.sections.openTopics.length > 0) {
          parts.push(`<ul style="${styles.ul}">`);
          doc.sections.openTopics.forEach((it) => {
            const prio = it.priority ? `<span style="${styles.prio}">[Priority] </span>` : '';
            const aud = doc.audience === 'all' ? `<span style="${styles.badge}">[${Utils.escapeHtml(it.audienceLabel)}] </span>` : '';
            const added = it.addedDate ? ` <span style="${styles.meta}">(added ${Utils.escapeHtml(formatShortDateWithYear(it.addedDate))})</span>` : '';
            const noteHtml = it.notes ? `<div style="${styles.note}">${linkifyForDoc(it.notes, false)}</div>` : '';
            parts.push(
              `<li style="${styles.li}">☐ ${prio}${aud}<strong>[${Utils.escapeHtml(it.categoryLabel)}]</strong> ${linkifyForDoc(it.text, false)}${added}${noteHtml}</li>`
            );
          });
          parts.push('</ul>');
        } else {
          parts.push(`<p style="${styles.empty}">No open topics queued.</p>`);
        }
      }

      if (doc.options.includeCompleted && doc.sections.discussedTopics.length > 0) {
        parts.push(`<h2 style="${styles.h2}">Discussed This Meeting</h2>`);
        parts.push(`<ul style="${styles.ul}">`);
        doc.sections.discussedTopics.forEach((it) => {
          const aud = doc.audience === 'all' ? `<span style="${styles.badge}">[${Utils.escapeHtml(it.audienceLabel)}] </span>` : '';
          const noteHtml = it.notes ? `<div style="${styles.note}">${linkifyForDoc(it.notes, false)}</div>` : '';
          parts.push(
            `<li style="${styles.li}">☑ ${aud}<strong>[${Utils.escapeHtml(it.categoryLabel)}]</strong> ${linkifyForDoc(it.text, false)}${noteHtml}</li>`
          );
        });
        parts.push('</ul>');
      }

      if (doc.options.historyRange !== '0') {
        parts.push(`<h2 style="${styles.h2}">Past Check-ins</h2>`);
        if (doc.sections.pastCheckIns.length > 0) {
          doc.sections.pastCheckIns.forEach((entry, idx) => {
            const isLast = idx === doc.sections.pastCheckIns.length - 1;
            const blockStyle = isLast
              ? 'margin: 0; padding-bottom: 4px; page-break-inside: avoid; break-inside: avoid;'
              : styles.checkinBlock;
            parts.push(`<div style="${blockStyle}">`);
            parts.push(
              `<h3 style="${styles.h3}">${Utils.escapeHtml(formatLongDate(entry.date))} <span style="${styles.badge}">— ${Utils.escapeHtml(entry.sourceLabel)}</span></h3>`
            );
            if (entry.items && entry.items.length > 0) {
              parts.push(`<ul style="${styles.ul}">`);
              entry.items.forEach((it) => {
                const noteHtml = it.notes ? `<div style="${styles.note}">${linkifyForDoc(it.notes, false)}</div>` : '';
                parts.push(
                  `<li style="${styles.li}"><strong>[${Utils.escapeHtml(it.categoryLabel)}]</strong> ${linkifyForDoc(it.text, false)}${noteHtml}</li>`
                );
              });
              parts.push('</ul>');
            }
            parts.push('</div>');
          });
        } else {
          parts.push(`<p style="${styles.empty}">No past check-ins in the selected range.</p>`);
        }
      }

      if (
        !doc.options.includeCurrent &&
        (!doc.options.includeCompleted || doc.sections.discussedTopics.length === 0) &&
        doc.options.historyRange === '0'
      ) {
        parts.push(`<p style="${styles.empty}">No sections selected — enable Current open topics, Discussed items, or Past check-ins above.</p>`);
      }
    }

    parts.push('</div>');
    return parts.join('\n');
  }

  function toWordDocHtml(doc) {
    const Utils = window.Cadence.Utils;
    return [
      '\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">',
      '<head>',
      '<meta charset="utf-8" />',
      `<title>${Utils.escapeHtml(doc.title)}</title>`,
      '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->',
      '<style>',
      '@page { size: letter; margin: 0.75in; }',
      'body { margin: 0; padding: 0; background: #FFFFFF; color: #22201C; font-family: Arial, Helvetica, sans-serif; }',
      'a { color: #1E5E4A; text-decoration: underline; }',
      '</style>',
      '</head>',
      '<body>',
      toRichHtml(doc),
      '</body>',
      '</html>'
    ].join('\n');
  }

  function toPrintableHtml(doc) {
    const Utils = window.Cadence.Utils;
    return [
      '<!DOCTYPE html>',
      '<html lang="en">',
      '<head>',
      '<meta charset="utf-8" />',
      `<title>${Utils.escapeHtml(doc.title)}</title>`,
      '<style>',
      '@page { size: auto; margin: 0.65in; }',
      'html, body { margin: 0; padding: 0; background: #FFFFFF; color: #22201C; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
      'body { max-width: 740px; margin: 0 auto; padding: 12px 4px; }',
      'a { color: #1E5E4A; text-decoration: underline; }',
      '</style>',
      '</head>',
      '<body>',
      toRichHtml(doc),
      '</body>',
      '</html>'
    ].join('\n');
  }

  // =========================================================================
  // EXPORT ACTIONS (CLIPBOARD, DOWNLOAD, PRINT / PDF)
  // =========================================================================

  async function copyForGoogleDocs(doc) {
    const html = toRichHtml(doc);
    const plain = toMarkdown(doc);

    if (navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
      try {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plain], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
        return 'rich';
      } catch (err) {
        // Fall through to selection-based rich copy (e.g. non-secure context or Safari restriction)
      }
    }

    // Selection-based rich HTML copy fallback (works on file:// too)
    try {
      const container = document.createElement('div');
      container.setAttribute('contenteditable', 'true');
      container.style.position = 'fixed';
      container.style.left = '-99999px';
      container.style.top = '0';
      container.style.opacity = '0';
      container.innerHTML = html;
      document.body.appendChild(container);

      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(container);
      selection.removeAllRanges();
      selection.addRange(range);
      const ok = document.execCommand('copy');
      selection.removeAllRanges();
      document.body.removeChild(container);
      if (ok) return 'rich';
    } catch (_) {
      // Fall back to plain markdown copy
    }

    await window.Cadence.Utils.copyText(plain);
    return 'plain';
  }

  function copyMarkdown(doc) {
    return window.Cadence.Utils.copyText(toMarkdown(doc));
  }

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadMarkdown(doc) {
    triggerDownload(toMarkdown(doc), `${doc.fileBase}.md`, 'text/markdown;charset=utf-8');
  }

  function downloadWordDoc(doc) {
    triggerDownload(toWordDocHtml(doc), `${doc.fileBase}.doc`, 'application/msword;charset=utf-8');
  }

  function printDocument(doc) {
    const html = toPrintableHtml(doc);
    try {
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.setAttribute('aria-hidden', 'true');
      document.body.appendChild(iframe);

      const win = iframe.contentWindow;
      const docRef = win.document;
      docRef.open();
      docRef.write(html);
      docRef.close();

      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      };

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
    copyMarkdown,
    downloadMarkdown,
    downloadWordDoc,
    printDocument
  };
})();
