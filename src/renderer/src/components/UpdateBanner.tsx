import { useEffect, useState } from 'react';
import packageJson from '../../../../package.json';

interface DesktopUpdate {
  current: string;
  latest: string;
  available: boolean;
  portable: boolean;
  notes: string;
  releaseUrl: string;
  setupUrl: string | null;
  portableUrl: string | null;
}

export function UpdateBanner({ manualCheck, onVersion }: { manualCheck: number; onVersion?: (version: string) => void }) {
  const [version, setVersion] = useState(packageJson.version);
  const [update, setUpdate] = useState<DesktopUpdate | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [webReload, setWebReload] = useState(false);

  useEffect(() => {
    if (window.mythwright) {
      void window.mythwright.appVersion().then((next) => {
        setVersion(next);
        onVersion?.(next);
      });
    } else {
      onVersion?.(version);
    }
  }, []);

  useEffect(() => {
    if (!window.mythwright) return;
    return window.mythwright.onUpdateProgress(({ received, total }) => {
      if (total > 0) setProgress(`Downloading update… ${Math.round((received / total) * 100)}%`);
      else setProgress(`Downloading update… ${Math.round(received / 1024 / 1024)} MB`);
    });
  }, []);

  const check = async (quiet: boolean) => {
    if (!window.mythwright) return;
    const result = await window.mythwright.checkForUpdate();
    if (!result.ok || !result.update) {
      if (!quiet) setStatus(result.error ?? 'Could not check for updates.');
      return;
    }
    if (result.update.available) {
      setDismissed(false);
      setUpdate(result.update);
      setStatus(null);
      return;
    }
    setUpdate(null);
    if (!quiet) setStatus(`Battle Wizard DM Desk ${result.update.current} is up to date.`);
  };

  useEffect(() => {
    void check(true);
  }, []);

  useEffect(() => {
    if (manualCheck > 0) void check(false);
  }, [manualCheck]);

  useEffect(() => {
    if (window.mythwright || !('serviceWorker' in navigator)) return;
    let cancelled = false;
    const watch = (registration: ServiceWorkerRegistration) => {
      if (registration.waiting && navigator.serviceWorker.controller) setWebReload(true);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (!cancelled && worker.state === 'installed' && navigator.serviceWorker.controller) setWebReload(true);
        });
      });
    };
    void navigator.serviceWorker.getRegistration().then((registration) => {
      if (registration && !cancelled) watch(registration);
    });
    const timer = window.setInterval(() => {
      void navigator.serviceWorker.getRegistration().then((registration) => registration?.update());
    }, 60 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const install = async () => {
    if (!update || !window.mythwright) return;
    const url = update.portable ? update.portableUrl : update.setupUrl;
    if (!url) {
      setStatus('The release page has the download for this build.');
      return;
    }
    setProgress('Downloading update…');
    const result = await window.mythwright.installUpdate({ url, version: update.latest, portable: update.portable });
    setProgress(null);
    if (!result.ok) {
      setStatus(result.error ?? 'Could not download the update.');
      return;
    }
    if (result.portable) setStatus(`The new Portable app was saved to ${result.path}. Close this copy and open that file.`);
  };

  const reloadWeb = async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    window.location.reload();
  };

  return (
    <>
      {webReload ? (
        <div className="update-banner" data-testid="web-update">
          <p>Update available — Reload to use the new Battle Wizard DM Desk.</p>
          <button type="button" className="btn brass small" onClick={() => void reloadWeb()}>
            Reload
          </button>
        </div>
      ) : null}
      {update && !dismissed ? (
        <div className="update-banner" data-testid="desktop-update">
          <div>
            <strong>Version {update.latest} is available.</strong>
            <p>{update.notes || 'A newer Battle Wizard DM Desk release is ready.'}</p>
            {update.portable ? <p>This is the Portable app. Update Now downloads the new Portable file. It does not replace the file you launched.</p> : null}
            {progress ? <p>{progress}</p> : null}
          </div>
          <div className="update-actions">
            <button type="button" className="btn brass small" onClick={() => void install()}>
              Update Now
            </button>
            <button type="button" className="btn leather small" onClick={() => void window.mythwright?.openReleasePage(update.releaseUrl)}>
              Release notes
            </button>
            <button type="button" className="btn leather small" onClick={() => setDismissed(true)}>
              Later
            </button>
          </div>
        </div>
      ) : null}
      {status ? <p className="update-status">{status}</p> : null}
    </>
  );
}
