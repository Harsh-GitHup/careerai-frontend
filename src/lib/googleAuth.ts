interface GoogleCredentialResponse {
  credential?: string;
}

interface GooglePromptNotification {
  isNotDisplayed: () => boolean;
  isSkippedMoment: () => boolean;
}

interface GoogleIdentityAccounts {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: GoogleCredentialResponse) => void;
      cancel_on_tap_outside?: boolean;
    }) => void;
    prompt: (cb?: (notification: GooglePromptNotification) => void) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleIdentityAccounts;
    };
  }
}

export function getGoogleClientId(): string {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();
}

export function ensureGoogleScriptLoaded(): Promise<void> {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  const existing = document.querySelector<HTMLScriptElement>(
    'script[src="https://accounts.google.com/gsi/client"]',
  );
  if (existing) {
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Google Sign-In script")),
        { once: true },
      );
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In script"));
    document.head.appendChild(script);
  });
}

export async function triggerGoogleSignIn(
  onCredential: (token: string) => Promise<void>,
  onUnavailable: (reason: string) => void,
): Promise<void> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    onUnavailable(
      "Google Sign-In is not configured (VITE_GOOGLE_CLIENT_ID is unset). Please use standard login.",
    );
    return;
  }

  try {
    await ensureGoogleScriptLoaded();
  } catch (err) {
    onUnavailable(err instanceof Error ? err.message : "Google Sign-In unavailable.");
    return;
  }

  if (!window.google?.accounts?.id) {
    onUnavailable("Google Sign-In is still initializing. Please try again.");
    return;
  }

  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: (resp) => {
      if (resp.credential) {
        void onCredential(resp.credential);
      } else {
        onUnavailable("Google did not return a valid credential.");
      }
    },
    cancel_on_tap_outside: true,
  });

  window.google.accounts.id.prompt((notification) => {
    if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
      onUnavailable(
        "Google Sign-In prompt could not be displayed. Please try standard login.",
      );
    }
  });
}
