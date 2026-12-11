(function () {
  window.Cadence = window.Cadence || {};

  const STORAGE_KEY = 'cadence_workspace_v1';
  const JSON_PICKER_OPTS = {
    types: [{ description: 'Cadence Workspace JSON', accept: { 'application/json': ['.json'] } }]
  };
  let fileHandle = null;
  let lastSavedAt = null;
  let fileSyncError = null;
  let writeTimer = null;

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
    } catch (err) {
      console.warn('Cadence: could not read localStorage, falling back to demo data.', err);
    }
    const demo = window.Cadence.Seed.createDemoWorkspace();
    saveLocal(demo);
    return demo;
  }

  function normalizeState(raw) {
    const empty = window.Cadence.Seed.createEmptyWorkspace(false);
    if (!raw || typeof raw !== 'object') return empty;
    const arr = (v) => (Array.isArray(v) ? v : []);
    const up = raw.upward || {};
    return {
      version: 1,
      isDemo: Boolean(raw.isDemo),
      settings: {
        managerName: raw.settings?.managerName || '',
        standupTimeLabel: raw.settings?.standupTimeLabel || 'Daily Standup'
      },
      reports: arr(raw.reports),
      standup: { items: arr(raw.standup?.items), history: arr(raw.standup?.history) },
      cadenceItems: arr(raw.cadenceItems),
      cadenceCompletions:
        raw.cadenceCompletions && typeof raw.cadenceCompletions === 'object' ? raw.cadenceCompletions : {},
      followUps: arr(raw.followUps),
      meetings: arr(raw.meetings),
      reminders: arr(raw.reminders),
      upward: {
        managerName: up.managerName || 'My Manager',
        managerCadence: up.managerCadence || 'Weekly',
        directorName: up.directorName || 'My Director',
        directorCadence: up.directorCadence || 'Monthly',
        items: arr(up.items),
        history: arr(up.history)
      }
    };
  }

  function saveLocal(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      lastSavedAt = new Date();
    } catch (err) {
      console.error('Cadence: localStorage save failed', err);
    }
  }

  function saveState(state, onStatusChange) {
    saveLocal(state);
    if (fileHandle) {
      clearTimeout(writeTimer);
      writeTimer = setTimeout(() => {
        writeToLinkedFile(state).then(() => onStatusChange && onStatusChange());
      }, 280);
    }
    if (onStatusChange) onStatusChange();
  }

  function supportsFileSync() {
    return (
      typeof window !== 'undefined' &&
      window.isSecureContext &&
      'showSaveFilePicker' in window &&
      'showOpenFilePicker' in window
    );
  }

  function assertFileSync() {
    if (!supportsFileSync()) {
      throw new Error('Local file sync requires Chrome/Edge on localhost or HTTPS.');
    }
  }

  async function linkNewFile(state) {
    assertFileSync();
    fileHandle = await window.showSaveFilePicker({ suggestedName: 'cadence-workspace.json', ...JSON_PICKER_OPTS });
    fileSyncError = null;
    await writeToLinkedFile(state);
    return fileHandle.name;
  }

  async function openAndLinkFile() {
    assertFileSync();
    const [handle] = await window.showOpenFilePicker({ multiple: false, ...JSON_PICKER_OPTS });
    const parsed = normalizeState(JSON.parse(await (await handle.getFile()).text()));
    fileHandle = handle;
    fileSyncError = null;
    saveLocal(parsed);
    return { name: handle.name, state: parsed };
  }

  async function writeToLinkedFile(state) {
    if (!fileHandle) return;
    try {
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(state, null, 2));
      await writable.close();
      lastSavedAt = new Date();
      fileSyncError = null;
    } catch (err) {
      fileSyncError = err.message || 'Permission needed to write file';
      console.error('Cadence: file sync write failed', err);
    }
  }

  function unlinkFile() {
    fileHandle = null;
    fileSyncError = null;
  }

  function exportJsonDownload(state) {
    const Utils = window.Cadence.Utils;
    Utils.downloadBlob(
      JSON.stringify(state, null, 2),
      `cadence-backup-${Utils.toISODate(new Date())}.json`,
      'application/json'
    );
  }

  function getSyncStatus() {
    const timeStr = lastSavedAt
      ? lastSavedAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
      : 'Just now';
    if (fileHandle && fileSyncError) {
      return { mode: 'warn', title: `Sync paused · ${fileHandle.name}`, sub: fileSyncError, fileName: fileHandle.name };
    }
    if (fileHandle) {
      return { mode: 'file', title: `Synced · ${fileHandle.name}`, sub: `Auto-saved ${timeStr}`, fileName: fileHandle.name };
    }
    return { mode: 'local', title: 'Saved locally', sub: `Browser storage · ${timeStr}`, fileName: null };
  }

  window.Cadence.Storage = {
    STORAGE_KEY,
    loadState,
    normalizeState,
    saveState,
    supportsFileSync,
    linkNewFile,
    openAndLinkFile,
    writeToLinkedFile,
    unlinkFile,
    exportJsonDownload,
    getSyncStatus
  };
})();
