// Page-wide double-click protection for plain buttons and forms (Btn has its own, stronger
// guard). A second click on the same button, or a second submit of the same form, within
// a moment of the first is ignored before any handler sees it.
const REPEAT_MS = 400;

export function installDoubleClickGuard(root = document) {
  if (root.__proctrDoubleClickGuard) return;
  root.__proctrDoubleClickGuard = true;
  const last = new WeakMap();

  const tooSoon = element => {
    const now = Date.now();
    const previous = last.get(element) || 0;
    last.set(element, now);
    return now - previous < REPEAT_MS;
  };

  root.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button, [role="button"], input[type="submit"]') : null;
    if (button && tooSoon(button)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  root.addEventListener('submit', event => {
    if (event.target instanceof HTMLFormElement && tooSoon(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
}
