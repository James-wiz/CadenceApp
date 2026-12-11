(function () {
  window.Cadence = window.Cadence || {};

  const AVATAR_PALETTES = [
    { bg: 'hsl(158, 36%, 89%)', fg: 'hsl(162, 54%, 22%)' },
    { bg: 'hsl(35, 62%, 89%)', fg: 'hsl(28, 66%, 28%)' },
    { bg: 'hsl(210, 42%, 90%)', fg: 'hsl(214, 46%, 28%)' },
    { bg: 'hsl(12, 54%, 90%)', fg: 'hsl(10, 56%, 32%)' },
    { bg: 'hsl(190, 38%, 89%)', fg: 'hsl(194, 52%, 24%)' },
    { bg: 'hsl(46, 58%, 88%)', fg: 'hsl(38, 66%, 26%)' }
  ];

  const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const GOOGLE_DOC_LABELS = [
    [/^\/document\b/i, 'Google Doc'],
    [/^\/spreadsheets\b/i, 'Google Sheet'],
    [/^\/presentation\b/i, 'Google Slides'],
    [/^\/forms\b/i, 'Google Form']
  ];
  const HOST_LABELS = {
    'drive.google.com': 'Google Drive',
    'calendar.google.com': 'Google Calendar',
    'mail.google.com': 'Gmail'
  };

  function uid(prefix) {
    return `${prefix || 'id'}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function escapeHtml(str) {
    return str == null ? '' : String(str).replace(/[&<>"']/g, (ch) => HTML_ESC[ch]);
  }

  function shortenUrl(rawHref) {
    const parsed = String(rawHref || '').match(/^https?:\/\/([^/?#:]+)(?::\d+)?([^?#]*)/i);
    if (!parsed) {
      const cleaned = String(rawHref || '').replace(/^https?:\/\/(?:www\.)?/i, '');
      return cleaned.length > 36 ? cleaned.slice(0, 35) + '…' : cleaned;
    }
    const host = parsed[1].replace(/^www\./i, '');
    const path = (parsed[2] || '').replace(/\/+$/, '');
    const lower = host.toLowerCase();

    if (lower === 'docs.google.com') {
      const hit = GOOGLE_DOC_LABELS.find(([re]) => re.test(path));
      if (hit) return hit[1];
    }
    if (HOST_LABELS[lower]) return HOST_LABELS[lower];
    if (lower === 'meet.google.com' && path.length > 1) return `${host}${path}`;

    let m;
    if (lower.endsWith('.zendesk.com') && (m = path.match(/\/tickets\/(\d+)/i))) return `Zendesk #${m[1]}`;
    if (lower.endsWith('.atlassian.net') && (m = path.match(/\/browse\/([A-Z][A-Z0-9]+-\d+)/i))) {
      return `Jira ${m[1].toUpperCase()}`;
    }
    if (lower === 'github.com') {
      if ((m = path.match(/^\/[^/]+\/([^/]+)\/pull\/(\d+)/i))) return `${m[1]} PR #${m[2]}`;
      if ((m = path.match(/^\/[^/]+\/([^/]+)\/issues\/(\d+)/i))) return `${m[1]} #${m[2]}`;
    }
    if (lower === 'linear.app' && (m = path.match(/\/issue\/([A-Z0-9]+-\d+)/i))) return `Linear ${m[1].toUpperCase()}`;
    if (lower.endsWith('.slack.com') && /^\/archives\//i.test(path)) return 'Slack thread';

    if (!path) return host;
    const combined = host + path;
    if (combined.length <= 36) return combined;

    const segments = path.split('/').filter(Boolean);
    const last = segments[segments.length - 1] || '';
    const prefix = segments.length > 1 ? `${host}/…/` : `${host}/`;
    const budget = Math.max(10, 38 - prefix.length);
    return prefix + (last.length > budget ? last.slice(0, budget - 1) + '…' : last);
  }

  function trimTrailingUrlPunct(url) {
    let trimmed = url;
    let suffix = '';
    const unbalanced = (s, open, close) => (s.match(close) || []).length > (s.match(open) || []).length;
    while (trimmed.length > 0) {
      const last = trimmed[trimmed.length - 1];
      if (
        /[.,;:!?'"`]/.test(last) ||
        (last === ')' && unbalanced(trimmed, /\(/g, /\)/g)) ||
        (last === ']' && unbalanced(trimmed, /\[/g, /\]/g))
      ) {
        suffix = last + suffix;
        trimmed = trimmed.slice(0, -1);
      } else {
        break;
      }
    }
    return { url: trimmed, suffix };
  }

  function linkifyText(str, options) {
    if (str == null || str === '') return '';
    const opts = options || {};
    const text = String(str);
    const linkAttrs = opts.linkStyle
      ? `style="${opts.linkStyle}"`
      : 'class="inline-link"';
    const esc = (chunk) => {
      const safe = escapeHtml(chunk);
      return opts.preserveBreaks ? safe.replace(/\r?\n/g, '<br>') : safe;
    };

    const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+|(?<![@\w])www\.[^\s<>"']+)/gi;
    let out = '';
    let lastIndex = 0;
    let match;

    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > lastIndex) out += esc(text.slice(lastIndex, match.index));
      if (match[1] && match[2]) {
        const href = match[2].trim();
        out += `<a ${linkAttrs} href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
          href
        )}">${escapeHtml(match[1].trim())}</a>`;
      } else {
        const { url, suffix } = trimTrailingUrlPunct(match[0]);
        if (url.length > 4) {
          const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
          out += `<a ${linkAttrs} href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
            href
          )}">${escapeHtml(shortenUrl(href))}</a>${esc(suffix)}`;
        } else {
          out += esc(match[0]);
        }
      }
      lastIndex = tokenRe.lastIndex;
    }

    return out + (lastIndex < text.length ? esc(text.slice(lastIndex)) : '');
  }

  function toISODate(date) {
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) return date.trim();
    const d = date ? new Date(date) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function parseISODate(iso) {
    if (!iso) return null;
    const parts = String(iso).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  function getISOWeekInfo(date) {
    const d = new Date(date ? date.getTime() : Date.now());
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const week1 = new Date(d.getFullYear(), 0, 4);
    const week = 1 + Math.round(((d - week1) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
    const year = d.getFullYear();
    return { year, week, key: `${year}-W${String(week).padStart(2, '0')}`, parity: week % 2 };
  }

  function fmtDate(input, opts, fallback) {
    const d = typeof input === 'string' ? parseISODate(input) : new Date(input || Date.now());
    return d && !isNaN(d.getTime()) ? d.toLocaleDateString(undefined, opts) : fallback || '';
  }

  const formatShortDate = (iso) => fmtDate(iso, { month: 'short', day: 'numeric' });
  const formatShortDateWithYear = (iso) => fmtDate(iso, { month: 'short', day: 'numeric', year: 'numeric' });
  const formatDayShort = (iso) => fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric' });
  const formatFullDate = (date) => fmtDate(date || new Date(), { weekday: 'long', month: 'short', day: 'numeric' });
  const formatLongDate = (date) =>
    date ? fmtDate(date, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }, String(date)) : 'Undated';

  function formatStandupDayLabel(iso, todayISO) {
    if (!iso) return 'Today';
    const refToday = todayISO || toISODate(new Date());
    if (iso === refToday) return 'Today';
    const tomorrowISO = toISODate(addDays(parseISODate(refToday) || new Date(), 1));
    if (iso === tomorrowISO) return `Tomorrow · ${formatDayShort(iso)}`;
    return iso < refToday ? `Carried from ${formatDayShort(iso)}` : formatDayShort(iso);
  }

  function diffDaysFromToday(iso) {
    const d = parseISODate(iso);
    if (!d) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.floor((today - d) / 86400000);
  }

  function weeksAgoLabel(iso) {
    const diff = diffDaysFromToday(iso);
    if (diff == null) return '';
    if (diff <= 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    if (diff < 7) return `${diff}d ago`;
    const wks = Math.floor(diff / 7);
    return wks === 1 ? '1 wk ago' : `${wks} wks ago`;
  }

  function getAgeWeeks(iso) {
    const diff = diffDaysFromToday(iso);
    return diff == null ? 0 : Math.max(0, Math.floor(diff / 7));
  }

  function isFromPriorWeek(iso) {
    const d = parseISODate(iso);
    if (!d) return false;
    const itemWk = getISOWeekInfo(d);
    const currWk = getISOWeekInfo(new Date());
    return itemWk.year < currWk.year || (itemWk.year === currWk.year && itemWk.week < currWk.week);
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts.length === 1 ? parts[0].slice(0, 2) : parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function completionKey(item, reportId, weekKey) {
    return `${item.id}::${reportId}::${item.cadence === 'once' ? 'once' : weekKey}`;
  }

  function isCadenceDueInWeek(item, weekInfo) {
    if (!item.active || item.archived) return false;
    return item.cadence !== 'biweekly' || (item.biweeklyParity ?? 0) === weekInfo.parity;
  }

  function getTargetReports(item, reports) {
    const active = reports.filter((r) => !r.archived);
    if (item.scope === 'team') return active;
    const set = new Set(item.targetReportIds || []);
    return active.filter((r) => set.has(r.id));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  function downloadBlob(content, filename, mimeType) {
    const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.Cadence.Utils = {
    AVATAR_PALETTES,
    uid,
    escapeHtml,
    shortenUrl,
    linkifyText,
    toISODate,
    parseISODate,
    addDays,
    getISOWeekInfo,
    formatShortDate,
    formatShortDateWithYear,
    formatDayShort,
    formatStandupDayLabel,
    formatFullDate,
    formatLongDate,
    weeksAgoLabel,
    getAgeWeeks,
    isFromPriorWeek,
    initials,
    completionKey,
    isCadenceDueInWeek,
    getTargetReports,
    copyText,
    downloadBlob
  };
})();
