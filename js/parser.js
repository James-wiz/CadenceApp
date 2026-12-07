(function () {
  window.Cadence = window.Cadence || {};

  const ACTION_HEADING_RE =
    /^(?:#{1,4}\s*)?(?:\*{1,2})?(?:suggested\s+next\s+steps|next\s+steps|action\s+items?|follow[- ]?ups?|to[- ]?dos?|commitments|key\s+actions)(?:\*{1,2})?\s*:?\s*$/i;
  const SUMMARY_HEADING_RE =
    /^(?:#{1,4}\s*)?(?:\*{1,2})?(?:summary|meeting\s+summary|overview|recap|notes\s+summary)(?:\*{1,2})?\s*:?\s*$/i;
  const OTHER_HEADING_RE =
    /^(?:#{1,4}\s*)?(?:\*{1,2})?(?:details|discussion|topics|key\s+points|attendees|participants|transcript|attachments|meeting\s+records)(?:\*{1,2})?\s*:?\s*$/i;

  const BULLET_PREFIX_RE = /^(?:[-*•◦▪▫–—]+|\d+[.)]|\[[ xX]?\]|☐|☑|✓)\s+/;
  const DUE_HINT_RE =
    /\b((?:by|before|on|until)\s+(?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|eod|eow|end of (?:day|week|month)|next (?:week|1:1|biweekly|meeting)|tomorrow|[A-Z][a-z]{2,8}\s+\d{1,2}|\d{1,2}\/\d{1,2})|next\s+(?:week|1:1|biweekly))\b/i;

  const MONTH_NAMES = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11
  };

  function stripMarkdown(line) {
    return line
      .replace(/^\s*(?:[-*•◦▪▫–—]+|\d+[.)])\s+/, '')
      .replace(/^\s*(?:\[[ xX]?\]|☐|☑|✓)\s*/, '')
      .replace(/\(\d{1,2}:\d{2}(?::\d{2})?\)/g, '') // Meet timestamps like (00:14:22)
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractMeetingDate(text) {
    // Look in the first 6 lines for a date like "Nov 25, 2026" or "2026-11-25"
    const head = text.split(/\r?\n/).slice(0, 8).join(' ');
    const isoMatch = head.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (isoMatch) return isoMatch[1];

    const namedMatch = head.match(
      /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?\b/i
    );
    if (namedMatch) {
      const m = MONTH_NAMES[namedMatch[1].toLowerCase()];
      const day = parseInt(namedMatch[2], 10);
      const year = namedMatch[3] ? parseInt(namedMatch[3], 10) : new Date().getFullYear();
      if (m !== undefined && day >= 1 && day <= 31) {
        const d = new Date(year, m, day);
        return window.Cadence.Utils.toISODate(d);
      }
    }
    return null;
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function detectOwner(text, reportName, managerName) {
    const lower = text.toLowerCase();
    const reportTokens = (reportName || '')
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const reportFirst = reportTokens[0] || '';
    const reportFull = (reportName || '').trim();

    const mgrTokens = (managerName || '')
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const mgrFirst = mgrTokens[0] || '';

    const reportMention =
      reportFirst &&
      new RegExp(`\\b${escapeRegex(reportFirst)}\\b`, 'i').test(text);
    const mgrMention =
      (mgrFirst && new RegExp(`\\b${escapeRegex(mgrFirst)}\\b`, 'i').test(text)) ||
      /\b(?:manager|host|me)\b/i.test(text);

    // Explicit "Owner: X" or "Assigned to X"
    const ownerTag = text.match(/(?:owner|assigned to)\s*[:\-]\s*([A-Za-z ]+?)(?:\)|$|\.|,)/i);
    if (ownerTag) {
      const who = ownerTag[1].trim().toLowerCase();
      if (who === 'both' || who === 'shared' || (who.includes('and') && reportFirst && who.includes(reportFirst.toLowerCase()))) {
        return 'both';
      }
      if (who === 'me' || who === 'manager' || (mgrFirst && who.includes(mgrFirst.toLowerCase()))) {
        return 'me';
      }
      if (reportFirst && who.includes(reportFirst.toLowerCase())) {
        return 'report';
      }
    }

    // Joint ownership at start: "Maya and James will..." or "Both will..."
    if (/^(?:both|team|we)\s+(?:will|to|should|need to)\b/i.test(text)) {
      return 'both';
    }
    if (
      reportFirst &&
      new RegExp(`^${escapeRegex(reportFirst)}\\s+(?:and|&)\\s+[A-Z][a-z]+\\s+(?:will|to|should)`, 'i').test(text)
    ) {
      return 'both';
    }
    if (
      mgrFirst &&
      reportFirst &&
      new RegExp(`^${escapeRegex(mgrFirst)}\\s+(?:and|&)\\s+${escapeRegex(reportFirst)}\\b`, 'i').test(text)
    ) {
      return 'both';
    }

    // Subject-led detection (who appears at the start of the action sentence)
    if (
      reportFirst &&
      new RegExp(`^(?:${escapeRegex(reportFull)}|${escapeRegex(reportFirst)})(?:\\s*:|\\s+(?:will|to|should|needs? to|plans? to|is going to))`, 'i').test(text)
    ) {
      return 'report';
    }
    if (
      mgrFirst &&
      new RegExp(`^${escapeRegex(mgrFirst)}(?:\\s*:|\\s+(?:will|to|should|needs? to|plans? to|is going to))`, 'i').test(text)
    ) {
      return 'me';
    }
    if (/^(?:i|me|manager|my action|you)\s*(?::|will|to|should|need to|'ll)/i.test(text)) {
      return 'me';
    }

    // Fallback heuristics when manager name isn't set: "Send Maya..." usually means Manager sends to Maya
    if (
      reportFirst &&
      new RegExp(`^(?:send|share with|connect|introduce|follow up with|check with|provide|grant|approve|schedule with)\\s+${escapeRegex(reportFirst)}\\b`, 'i').test(lower)
    ) {
      return 'me';
    }

    if (mgrMention && !reportMention) return 'me';
    if (reportMention && !mgrMention) return 'report';
    if (reportMention && mgrMention) return 'both';

    return 'report';
  }

  function extractDueHint(text) {
    const m = text.match(DUE_HINT_RE);
    return m ? m[1].trim() : '';
  }

  function parseGeminiNotes(rawText, options) {
    const opts = options || {};
    const reportName = opts.reportName || '';
    const managerName = opts.managerName || '';

    const normalized = String(rawText || '').replace(/\r\n/g, '\n').trim();
    if (!normalized) {
      return {
        detectedDate: null,
        summary: '',
        items: [],
        sectionFound: false
      };
    }

    const lines = normalized.split('\n');
    const detectedDate = extractMeetingDate(normalized);

    let currentSection = 'preamble';
    const summaryLines = [];
    const actionLines = [];
    const fallbackBulletLines = [];
    let foundActionHeading = false;

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i].trim();
      if (!rawLine) continue;

      if (ACTION_HEADING_RE.test(rawLine)) {
        currentSection = 'actions';
        foundActionHeading = true;
        continue;
      }
      if (SUMMARY_HEADING_RE.test(rawLine)) {
        currentSection = 'summary';
        continue;
      }
      if (OTHER_HEADING_RE.test(rawLine)) {
        currentSection = 'other';
        continue;
      }

      // Inline heading like "Suggested next steps: Maya will..."
      const inlineActionMatch = rawLine.match(
        /^(?:\*{1,2})?(?:suggested\s+next\s+steps|next\s+steps|action\s+items?|follow[- ]?ups?)(?:\*{1,2})?\s*:\s*(.+)$/i
      );
      if (inlineActionMatch) {
        currentSection = 'actions';
        foundActionHeading = true;
        actionLines.push(inlineActionMatch[1]);
        continue;
      }

      const inlineSummaryMatch = rawLine.match(/^(?:\*{1,2})?(?:summary|recap)(?:\*{1,2})?\s*:\s*(.+)$/i);
      if (inlineSummaryMatch) {
        currentSection = 'summary';
        summaryLines.push(inlineSummaryMatch[1]);
        continue;
      }

      if (currentSection === 'actions') {
        actionLines.push(rawLine);
      } else if (currentSection === 'summary') {
        summaryLines.push(rawLine);
      } else {
        if (BULLET_PREFIX_RE.test(rawLine)) {
          fallbackBulletLines.push(rawLine);
        }
      }
    }

    // Choose candidate lines: explicit action section > bulleted lines > all non-header lines
    let candidates = [];
    if (foundActionHeading && actionLines.length > 0) {
      candidates = actionLines;
    } else if (fallbackBulletLines.length > 0) {
      candidates = fallbackBulletLines;
    } else {
      candidates = lines
        .map((l) => l.trim())
        .filter((l) => l.length > 8 && !SUMMARY_HEADING_RE.test(l) && !OTHER_HEADING_RE.test(l));
    }

    const seen = new Set();
    const items = [];
    for (const rawLine of candidates) {
      const cleaned = stripMarkdown(rawLine);
      if (!cleaned || cleaned.length < 4) continue;
      // Ignore pure boilerplate from Google Meet notes
      if (/^(?:notes\s+by\s+gemini|gemini\s+can\s+make\s+mistakes|meeting\s+records|no\s+suggested\s+next\s+steps)/i.test(cleaned)) {
        continue;
      }
      const dedupeKey = cleaned.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      items.push({
        id: window.Cadence.Utils.uid('parsed'),
        text: cleaned,
        owner: detectOwner(cleaned, reportName, managerName),
        dueHint: extractDueHint(cleaned),
        flagged: false,
        selected: true
      });
    }

    const summary = summaryLines
      .map((l) => stripMarkdown(l))
      .filter(Boolean)
      .join('\n');

    return {
      detectedDate,
      summary,
      items,
      sectionFound: foundActionHeading
    };
  }

  function getSampleGeminiNotes(reportName, managerName) {
    const rFirst = (reportName || 'Maya Chen').split(/\s+/)[0];
    const mName = (managerName || 'Manager').trim() || 'Manager';
    const todayFormatted = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    return `${reportName || 'Maya Chen'} / ${mName} 1:1 — ${todayFormatted}

Summary
Reviewed weekly KPI trends, queue balance, and upcoming Q4 security compliance training. ${rFirst} flagged a recurring handoff delay with tier-2 escalations and proposed documenting a short checklist.

Details
- SLA attainment stayed above 96% this week despite elevated ticket volume (00:04:18)
- Discussed upcoming annual training deadline and coverage for next Thursday's release (00:11:42)

Suggested next steps
- ${rFirst} will draft a 1-page tier-2 escalation handoff checklist and share it by Friday.
- ${mName} to follow up with engineering lead on the EU webhook alert threshold next week.
- ${rFirst} will complete the annual security training module before next 1:1.
- ${rFirst} and ${mName} will review Q1 growth goals during the next biweekly check-in.`;
  }

  window.Cadence.Parser = {
    parseGeminiNotes,
    getSampleGeminiNotes
  };
})();
