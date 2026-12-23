import { execFile } from 'child_process';
import { AppSettings } from '../shared/types';

export function getRunningExeNames(): Promise<string[]> {
  return new Promise((resolve) => {
    execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) {
        resolve([]);
        return;
      }
      const set = new Set<string>();
      for (const line of stdout.split(/\r?\n/)) {
        const m = line.match(/^"([^"]+)"/);
        if (m && m[1].toLowerCase().endsWith('.exe')) {
          set.add(m[1]);
        }
      }
      resolve(Array.from(set).sort((a, b) => a.localeCompare(b)));
    });
  });
}

export class GameWatcher {
  private timer: NodeJS.Timeout | null = null;
  private activeGameId: string | null = null;
  private busy = false;

  public start(
    getSettings: () => AppSettings,
    onSwitch: (profileId: string, gameName: string | null) => void,
  ): void {
    this.stop();
    this.timer = setInterval(async () => {
      if (this.busy) return;
      const settings = getSettings();
      if (!settings.linkedGamesEnabled || !settings.linkedGames.length) return;

      const enabledGames = settings.linkedGames.filter((g) => g.enabled);
      if (enabledGames.length === 0) return;

      this.busy = true;
      try {
        const running = await getRunningExeNames();
        const runningLower = new Set(running.map((r) => r.toLowerCase()));

        const matched = enabledGames.find((g) => runningLower.has(g.exeName.toLowerCase()));

        if (matched && matched.id !== this.activeGameId) {
          this.activeGameId = matched.id;
          onSwitch(matched.profileId, matched.name);
        } else if (!matched && this.activeGameId !== null) {
          this.activeGameId = null;
          onSwitch(settings.defaultProfileId, null);
        }
      } finally {
        this.busy = false;
      }
    }, 3500);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
