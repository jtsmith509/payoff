/// <reference lib="dom" />
/** A preference can still be changed if the browser refuses access or runs out of space.
 * Keep an unsaved choice in this tab until a later write succeeds. Otherwise follow
 * changes in storage and, before the first choice, the system preference. */
export function browserSwitch(key: string, fallback: () => boolean,
  store: () => Pick<Storage, 'getItem' | 'setItem'> | null = () => localStorage) {
  let pending: boolean | undefined;
  let unreadable = false;
  function on(): boolean {
    if (pending !== undefined) return pending;
    try {
      const storage = store();
      const v = storage?.getItem(key);
      unreadable = !storage;
      if (v === 'on' || v === 'off') return v === 'on';
    } catch { unreadable = true; }
    return fallback();
  }
  function set(choice: boolean): void {
    pending = choice;
    try {
      const storage = store();
      if (!storage) return;
      storage.setItem(key, choice ? 'on' : 'off');
      pending = undefined;
      unreadable = false;
    } catch { /* Keep the local choice even if an older stored value is still readable. */ }
  }
  return { on, set, temporary: () => unreadable || pending !== undefined };
}
