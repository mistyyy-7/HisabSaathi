import { db } from "./ledger";
// Preferences follow the selected workspace, just like the IndexedDB ledger.
export const workspaceStorage = {
  getItem(key: string) {
    return (
      window.localStorage.getItem(`${db.name}:${key}`) ??
      (db.name === "HisabSaathi" ? window.localStorage.getItem(key) : null)
    );
  },
  setItem(key: string, value: string) {
    window.localStorage.setItem(`${db.name}:${key}`, value);
  },
  removeItem(key: string) {
    window.localStorage.removeItem(`${db.name}:${key}`);
  },
};
