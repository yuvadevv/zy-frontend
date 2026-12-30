declare module 'firebase/messaging' {
  export function getMessaging(app?: any): any;
  export function getToken(messaging: any, options?: { serviceWorkerRegistration?: ServiceWorkerRegistration; vapidKey?: string }): Promise<string>;
  export function deleteToken(messaging: any): Promise<boolean>;
  export function isSupported(): Promise<boolean>;
  export function onMessage(messaging: any, nextOrObserver: (payload: any) => void): () => void;
  export type Messaging = any;
}
