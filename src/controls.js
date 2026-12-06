export function createTouchControls(root) {
  const buttons = [...root.querySelectorAll('[data-direction]')];
  const pointers = new Map();

  function refresh() {
    for (const button of buttons) button.classList.toggle('is-held', isHeld(button.dataset.direction));
  }

  function isHeld(direction) {
    return [...pointers.values()].some(button => button.dataset.direction === direction);
  }

  function clear() {
    pointers.clear();
    refresh();
  }

  function release(event) {
    if (pointers.delete(event.pointerId)) refresh();
  }

  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, button);
      refresh();
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(type, release);
    }
    button.addEventListener('contextmenu', event => event.preventDefault());
  }

  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return { isHeld, clear };
}
