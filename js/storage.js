(function () {
  window.Cadence = window.Cadence || {};

  const STORAGE_KEY = 'cadence_workspace_v1';
  let fileHandle = null;
  let lastSavedAt = null;
  let fileSyncError = null;
  let writeTimer = null;

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return normalizeState(parsed);
      }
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
    return {
      version: 1,
      isDemo: Boolean(raw.isDemo),
      settings: {
        managerName: (raw.settings && raw.settings.managerName) || '',
        standupTimeLabel: (raw.settings && raw.settings.standupTimeLabel) || 'Daily Standup'
      },
      reports: Array.isArray(raw.reports) ? raw.reports : [],
      standup: {
        items: raw.standup && Array.isArray(raw.standup.items) ? raw.standup.items : [],
        history: raw.standup && Array.isArray(raw.standup.history) ? raw.standup.history : []
      },
      cadenceItems: Array.isArray(raw.cadenceItems) ? raw.cadenceItems : [],
      cadenceCompletions:
        raw.cadenceCompletions && typeof raw.cadenceCompletions === 'object'
          ? raw.cadenceCompletions
          : {},
      followUps: Array.isArray(raw.followUps) ? raw.followUps : [],
      meetings: Array.isArray(raw.meetings) ? raw.meetings : [],
      reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
      upward: {
        managerName: (raw.upward && raw.upward.managerName) || 'My Manager',
        managerCadence: (raw.upward && raw.upward.managerCadence) || 'Weekly',
        directorName: (raw.upward && raw.upward.directorName) || 'My Director',
        directorCadence: (raw.upward && raw.upward.directorCadence) || 'Monthly',
        items: raw.upward && Array.isArray(raw.upward.items) ? raw.upward.items : [],
        history: raw.upward && Array.isArray(raw.upward.history) ? raw.upward.history : []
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
        writeToLinkedFile(state).then(() => {
          if (onStatusChange) onStatusChange();
        });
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

  async function linkNewFile(state) {
    if (!supportsFileSync()) {
      throw new Error('Local file sync requires Chrome/Edge on localhost or HTTPS.');
    }
    const handle = await window.showSaveFilePicker({
      suggestedName: 'cadence-workspace.json',
      types: [
        {
          description: 'Cadence Workspace JSON',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });
    fileHandle = handle;
    fileSyncError = null;
    await writeToLinkedFile(state);
    return handle.name;
  }

  async function openAndLinkFile() {
    if (!supportsFileSync()) {
      throw new Error('Local file sync requires Chrome/Edge on localhost or HTTPS.');
    }
    const [handle] = await window.showOpenFilePicker({
      multiple: false,
      types: [
        {
          description: 'Cadence Workspace JSON',
          accept: { 'application/json': ['.json'] }
        }
      ]
    });
    const file = await handle.getFile();
    const text = await file.text();
    const parsed = normalizeState(JSON.parse(text));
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
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadence-backup-${window.Cadence.Utils.toISODate(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function getSyncStatus() {
    const timeStr = lastSavedAt
      ? lastSavedAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
      : 'Just now';

    if (fileHandle && fileSyncError) {
      return {
        mode: 'warn',
        title: `Sync paused · ${fileHandle.name}`,
        sub: fileSyncError,
        fileName: fileHandle.name
      };
    }
    if (fileHandle) {
      return {
        mode: 'file',
        title: `Synced · ${fileHandle.name}`,
        sub: `Auto-saved ${timeStr}`,
        fileName: fileHandle.name
      };
    }
    return {
      mode: 'local',
      title: 'Saved locally',
      sub: `Browser storage · ${timeStr}`,
      fileName: null
    };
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
