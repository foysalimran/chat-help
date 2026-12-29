/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useRef, useState } from "react";

/**
 * Lets a route (e.g. SettingsPage) publish its primary action buttons — Save /
 * Reset with their loading & disabled states — up into the persistent AppHeader,
 * so the buttons live in the header and stay visible while navigating between
 * settings pages. The header reads the published state; the page owns the logic.
 *
 * Shape: either a settings-style action set
 *   { kind: "save", save, reset, saving, saved, dirty }
 * or a list page's own primary buttons
 *   { kind: "buttons", buttons: [{ key, label, Icon, onClick }] }
 * or null (no header actions).
 */
const HeaderActionsContext = createContext(null);

export function HeaderActionsProvider({ children }) {
  const [actions, setActions] = useState(null);
  return (
    <HeaderActionsContext.Provider value={{ actions, setActions }}>
      {children}
    </HeaderActionsContext.Provider>
  );
}

/** Header side: read the currently-published action state (or null). */
export function useHeaderActions() {
  return useContext(HeaderActionsContext)?.actions ?? null;
}

/**
 * Page side: publish action state to the header while `active` is true, and
 * clear it on unmount / when inactive. The handlers are kept in refs so the
 * header always calls the latest closures without the context churning on every
 * keystroke — only the display state (saving/saved/dirty) drives re-publishing.
 */
export function usePublishHeaderActions({
  active,
  save,
  reset,
  saving,
  saved,
  dirty,
}) {
  const ctx = useContext(HeaderActionsContext);
  const setActions = ctx?.setActions;
  const saveRef = useRef(save);
  const resetRef = useRef(reset);
  saveRef.current = save;
  resetRef.current = reset;

  useEffect(() => {
    if (!setActions) return undefined;
    if (!active) {
      setActions(null);
      return undefined;
    }
    setActions({
      kind: "save",
      save: () => saveRef.current?.(),
      reset: () => resetRef.current?.(),
      saving,
      saved,
      dirty,
    });
    return () => setActions(null);
  }, [setActions, active, saving, saved, dirty]);
}

/**
 * Page side, list-page flavour: publish a page's own primary buttons (e.g.
 * "Add Chat") into the header/sub-tab row, so a list needs no title bar of its
 * own just to carry them. `buttons` is read through a ref for the same reason
 * as the handlers above — the array is rebuilt on every render, and depending
 * on it directly would republish (and so re-render the header) on every
 * keystroke in the page's search box.
 */
export function usePublishHeaderButtons({ active, buttons }) {
  const ctx = useContext(HeaderActionsContext);
  const setActions = ctx?.setActions;
  const buttonsRef = useRef(buttons);
  buttonsRef.current = buttons;

  // Only the identity of the buttons matters for republishing — their labels
  // and handlers are read live from the ref when the header renders them.
  const signature = buttons.map((b) => b.key).join("|");

  useEffect(() => {
    if (!setActions) return undefined;
    if (!active) {
      setActions(null);
      return undefined;
    }
    setActions({
      kind: "buttons",
      buttons: buttonsRef.current.map((b) => ({
        key: b.key,
        label: b.label,
        Icon: b.Icon,
        onClick: () => buttonsRef.current.find((x) => x.key === b.key)?.onClick?.(),
      })),
    });
    return () => setActions(null);
  }, [setActions, active, signature]);
}
