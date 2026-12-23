export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
}

export interface PwaInstallState {
  canInstall: boolean;
  installed: boolean;
}

const isRunningStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let snapshot: PwaInstallState = {
  canInstall: false,
  installed: typeof window !== 'undefined' && isRunningStandalone(),
};

const subscribers = new Set<() => void>();

const updateSnapshot = () => {
  snapshot = {
    canInstall: Boolean(deferredPrompt) && !snapshot.installed,
    installed: snapshot.installed || isRunningStandalone(),
  };
  subscribers.forEach((subscriber) => subscriber());
};

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    if (snapshot.installed) return;
    deferredPrompt = event as BeforeInstallPromptEvent;
    updateSnapshot();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    snapshot = { canInstall: false, installed: true };
    subscribers.forEach((subscriber) => subscriber());
  });

  const displayMode = window.matchMedia('(display-mode: standalone)');
  displayMode.addEventListener('change', updateSnapshot);
}

export const subscribeToInstallState = (subscriber: () => void) => {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
};

export const getInstallState = () => snapshot;

export const requestPwaInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
  const prompt = deferredPrompt;
  if (!prompt || snapshot.installed) return 'unavailable';

  deferredPrompt = null;
  updateSnapshot();

  await prompt.prompt();
  const choice = await prompt.userChoice;
  if (choice.outcome === 'accepted') {
    snapshot = { canInstall: false, installed: true };
    subscribers.forEach((subscriber) => subscriber());
  }
  return choice.outcome;
};
