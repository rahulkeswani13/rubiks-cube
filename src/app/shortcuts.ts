type ShortcutListener = (open: boolean) => void;

const listeners = new Set<ShortcutListener>();

export function openShortcuts(): void {
  listeners.forEach((listener) => listener(true));
}

export function closeShortcuts(): void {
  listeners.forEach((listener) => listener(false));
}

export function subscribeShortcuts(listener: ShortcutListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function closeOpenLayers(): void {
  document.querySelectorAll("dialog").forEach((node) => {
    if (node instanceof HTMLDialogElement && node.open) {
      node.close();
    }
  });
  document.querySelectorAll("[popover]").forEach((node) => {
    if (node instanceof HTMLElement && node.matches(":popover-open")) {
      node.hidePopover();
    }
  });
}
