// "Install" button: Chrome (Chromebooks especially) can add Clatterworks as an app that works offline.
// Chrome fires beforeinstallprompt only when installing is possible, sometimes before the game has
// finished loading, so this module is imported first and keeps the event until the button is tapped.

type InstallPrompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let deferred: InstallPrompt | null = null;
let changed = () => {};

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as InstallPrompt;
  changed();
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  changed();
});

const installedNow = () => matchMedia('(display-mode: standalone)').matches;

/** Shows the button only while installing is possible (hidden in browsers without it, and once installed). */
export function bindInstallButton(b: HTMLButtonElement) {
  changed = () => { b.hidden = !deferred || installedNow(); };
  changed();
  b.onclick = async () => {
    const d = deferred;
    if (!d) return;
    deferred = null; // a prompt can only be shown once; Chrome sends a fresh event if it's dismissed
    changed();
    await d.prompt();
    await d.userChoice;
  };
}
