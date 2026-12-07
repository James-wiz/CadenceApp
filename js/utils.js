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

  function uid(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + rand;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function shortenUrl(rawHref) {
    try {
      let host = '';
      let path = '';
      if (typeof URL === 'function') {
        const u = new URL(rawHref);
        host = u.hostname;
        path = u.pathname || '';
      } else {
        const m = String(rawHref || '').match(/^https?:\/\/([^/?#:]+)(?::\d+)?([^?#]*)/i);
        if (!m) throw new Error('Not a URL');
        host = m[1];
        path = m[2] || '';
      }
      host = host.replace(/^www\./i, '');
      path = path.replace(/\/+$/, '');
      const lowerHost = host.toLowerCase();

      // Workplace & productivity service shortcuts
      if (lowerHost === 'docs.google.com') {
        if (/^\/document\b/i.test(path)) return 'Google Doc';
        if (/^\/spreadsheets\b/i.test(path)) return 'Google Sheet';
        if (/^\/presentation\b/i.test(path)) return 'Google Slides';
        if (/^\/forms\b/i.test(path)) return 'Google Form';
      }
      if (lowerHost === 'drive.google.com') return 'Google Drive';
      if (lowerHost === 'calendar.google.com') return 'Google Calendar';
      if (lowerHost === 'mail.google.com') return 'Gmail';
      if (lowerHost === 'meet.google.com' && path.length > 1) return `${host}${path}`;

      const zdMatch = path.match(/\/tickets\/(\d+)/i);
      if (lowerHost.endsWith('.zendesk.com') && zdMatch) return `Zendesk #${zdMatch[1]}`;

      const jiraMatch = path.match(/\/browse\/([A-Z][A-Z0-9]+-\d+)/i);
      if (lowerHost.endsWith('.atlassian.net') && jiraMatch) return `Jira ${jiraMatch[1].toUpperCase()}`;

      const bugMatch = path.match(/\/issues\/(\d+)/i);
      if ((lowerHost === 'b.corp.google.com' || lowerHost === 'issuetracker.google.com') && bugMatch) {
        return `Bug #${bugMatch[1]}`;
      }

      if (lowerHost === 'github.com') {
        const prMatch = path.match(/^\/[^/]+\/([^/]+)\/pull\/(\d+)/i);
        if (prMatch) return `${prMatch[1]} PR #${prMatch[2]}`;
        const issueMatch = path.match(/^\/[^/]+\/([^/]+)\/issues\/(\d+)/i);
        if (issueMatch) return `${issueMatch[1]} #${issueMatch[2]}`;
      }

      if (lowerHost === 'linear.app') {
        const linMatch = path.match(/\/issue\/([A-Z0-9]+-\d+)/i);
        if (linMatch) return `Linear ${linMatch[1].toUpperCase()}`;
      }

      if (lowerHost.endsWith('.slack.com') && /^\/archives\//i.test(path)) {
        return 'Slack thread';
      }

      // Generic clean shortening: drop query/hash and compact long paths
      if (!path) return host;
      const combined = host + path;
      if (combined.length <= 36) return combined;

      const segments = path.split('/').filter(Boolean);
      const last = segments[segments.length - 1] || '';
      const prefix = segments.length > 1 ? `${host}/…/` : `${host}/`;
      const budget = Math.max(10, 38 - prefix.length);
      const clippedLast = last.length > budget ? last.slice(0, budget - 1) + '…' : last;
      return prefix + clippedLast;
    } catch (_) {
      const cleaned = String(rawHref || '').replace(/^https?:\/\/(?:www\.)?/i, '');
      return cleaned.length > 36 ? cleaned.slice(0, 35) + '…' : cleaned;
    }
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

  function linkifyText(str) {
    if (str == null || str === '') return '';
    const text = String(str);
    // Match either Markdown [Label](https://...) or bare https:// / http:// / www. URLs
    const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>"']+|(?<![@\w])www\.[^\s<>"']+)/gi;
    let out = '';
    let lastIndex = 0;
    let match;

    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > lastIndex) {
        out += escapeHtml(text.slice(lastIndex, match.index));
      }

      if (match[1] && match[2]) {
        const label = match[1].trim();
        const href = match[2].trim();
        out += `<a class="inline-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
          href
        )}">${escapeHtml(label)}</a>`;
      } else {
        const { url, suffix } = trimTrailingUrlPunct(match[0]);
        if (url.length > 4) {
          const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
          const label = shortenUrl(href);
          out += `<a class="inline-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(
            href
          )}">${escapeHtml(label)}</a>${escapeHtml(suffix)}`;
        } else {
          out += escapeHtml(match[0]);
        }
      }
      lastIndex = tokenRe.lastIndex;
    }

    if (lastIndex < text.length) {
      out += escapeHtml(text.slice(lastIndex));
    }
    return out;
  }

  function toISODate(date) {
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      return date.trim();
    }
    const d = date ? new Date(date) : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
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
    // Thursday in current week decides the year.
    d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
    const week1 = new Date(d.getFullYear(), 0, 4);
    const weekNum =
      1 +
      Math.round(
        ((d.getTime() - week1.getTime()) / 86400000 -
          3 +
          ((week1.getDay() + 6) % 7)) /
          7
      );
    const year = d.getFullYear();
    return {
      year,
      week: weekNum,
      key: `${year}-W${String(weekNum).padStart(2, '0')}`,
      parity: weekNum % 2
    };
  }

  function formatShortDate(iso) {
    const d = parseISODate(iso);
    if (!d) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatDayShort(iso) {
    const d = parseISODate(iso);
    if (!d) return '';
    return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function formatStandupDayLabel(iso, todayISO) {
    if (!iso) return 'Today';
    const refToday = todayISO || toISODate(new Date());
    if (iso === refToday) return 'Today';
    const tomorrowISO = toISODate(addDays(parseISODate(refToday) || new Date(), 1));
    if (iso === tomorrowISO) return `Tomorrow · ${formatDayShort(iso)}`;
    if (iso < refToday) return `Carried from ${formatDayShort(iso)}`;
    return formatDayShort(iso);
  }

  function formatFullDate(date) {
    const d = typeof date === 'string' ? parseISODate(date) : new Date(date || Date.now());
    if (!d) return '';
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
  }

  function weeksAgoLabel(iso) {
    const d = parseISODate(iso);
    if (!d) return '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((today.getTime() - d.getTime()) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    const wks = Math.floor(diffDays / 7);
    if (wks === 1) return '1 wk ago';
    return `${wks} wks ago`;
  }

  function getAgeWeeks(iso) {
    const d = parseISODate(iso);
    if (!d) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((today.getTime() - d.getTime()) / 86400000);
    return Math.max(0, Math.floor(diffDays / 7));
  }

  function isFromPriorWeek(iso) {
    const d = parseISODate(iso);
    if (!d) return false;
    const itemWk = getISOWeekInfo(d);
    const currWk = getISOWeekInfo(new Date());
    return itemWk.year < currWk.year || (itemWk.year === currWk.year && itemWk.week < currWk.week);
  }

  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function getPalette(index) {
    const i = Math.abs(Number(index) || 0) % AVATAR_PALETTES.length;
    return AVATAR_PALETTES[i];
  }

  function completionKey(item, reportId, weekKey) {
    if (item.cadence === 'once') {
      return `${item.id}::${reportId}::once`;
    }
    return `${item.id}::${reportId}::${weekKey}`;
  }

  function isCadenceDueInWeek(item, weekInfo) {
    if (!item.active || item.archived) return false;
    if (item.cadence === 'weekly' || item.cadence === 'once') return true;
    if (item.cadence === 'biweekly') {
      return (item.biweeklyParity ?? 0) === weekInfo.parity;
    }
    return true;
  }

  function getTargetReports(item, reports) {
    const activeReports = reports.filter((r) => !r.archived);
    if (item.scope === 'team') return activeReports;
    const set = new Set(item.targetReportIds || []);
    return activeReports.filter((r) => set.has(r.id));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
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
    formatDayShort,
    formatStandupDayLabel,
    formatFullDate,
    weeksAgoLabel,
    getAgeWeeks,
    isFromPriorWeek,
    initials,
    getPalette,
    completionKey,
    isCadenceDueInWeek,
    getTargetReports,
    copyText
  };
})();
