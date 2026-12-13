let audio: AudioContext | null = null;

/** Les navigateurs n'autorisent le son qu'après un geste de l'utilisateur. */
export function unlockAudio() {
  if (typeof AudioContext === "undefined") return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}

export function beep() {
  if (!audio || audio.state !== "running") return;
  for (let i = 0; i < 3; i++) {
    const start = audio.currentTime + i * 0.35;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.25);
  }
}

export type Permission = NotificationPermission | "unsupported";

export function notificationPermission(): Permission {
  return typeof Notification === "undefined" ? "unsupported" : Notification.permission;
}

export async function requestNotifications(): Promise<Permission> {
  if (typeof Notification === "undefined") return "unsupported";
  return Notification.requestPermission();
}

export async function showNotification(title: string, body: string) {
  if (notificationPermission() !== "granted") return;
  const options = { body, icon: `${import.meta.env.BASE_URL}icon-192.png` };
  try {
    // Chrome sur Android exige de passer par le service worker.
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    // La notification à l'écran reste affichée dans l'application.
  }
}
