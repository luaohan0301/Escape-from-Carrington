import Phaser from 'phaser';

export function createTouchControls(root) {
  const buttons = [...root.querySelectorAll('[data-direction]')];
  const held = new Map();
  const usesTouchEvents = 'ontouchstart' in window;

  function refresh() {
    for (const button of buttons) button.classList.toggle('is-held', isHeld(button.dataset.direction));
  }

  function isHeld(direction) {
    for (const button of held.values()) {
      if (button.dataset.direction === direction) return true;
    }
    return false;
  }

  function clear() {
    held.clear();
    refresh();
  }

  function releasePointer(event) {
    if (held.delete('pointer:' + event.pointerId)) refresh();
  }

  if (usesTouchEvents) {
    // A second finger may start on a different button while the first is held.
    root.addEventListener('touchstart', event => {
      let handled = false;
      for (const { identifier, target } of Array.from(event.changedTouches)) {
        const button = target.closest?.('button[data-direction]');
        if (!button || button.disabled || !root.contains(button)) continue;
        held.set('touch:' + identifier, button);
        handled = true;
      }
      if (!handled) return;
      if (event.cancelable) event.preventDefault();
      refresh();
    }, { passive: false });

    function releaseTouches(event) {
      for (const { identifier } of Array.from(event.changedTouches)) held.delete('touch:' + identifier);
      refresh();
    }
    for (const type of ['touchend', 'touchcancel']) {
      document.addEventListener(type, releaseTouches, { capture: true, passive: true });
    }
  }

  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (button.disabled || (usesTouchEvents && event.pointerType === 'touch')) return;
      if (event.pointerType !== 'touch' && event.button !== 0) return;
      event.preventDefault();
      held.set('pointer:' + event.pointerId, button);
      refresh();
    });
    button.addEventListener('contextmenu', event => event.preventDefault());
  }
  for (const type of ['pointerup', 'pointercancel']) {
    document.addEventListener(type, releasePointer, { capture: true });
  }

  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return { isHeld, clear };
}

export function createPlayerControls(scene, touch, actions, { driving = false } = {}) {
  const keyboard = scene.input.keyboard;
  const keys = keyboard.addKeys('W,A,S,D,LEFT,RIGHT,UP,DOWN,SHIFT');
  const space = driving ? keyboard.addKey('SPACE') : null;
  if (driving) scene.events.once('shutdown', () => keyboard.removeCapture('SPACE'));

  // Use DOM events for one-shot commands so each physical press is handled once.
  function handleCommand(event) {
    if (event.repeat || event.defaultPrevented || event.target instanceof HTMLSelectElement ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === 'e') actions.interact();
    if (key === 'p') actions.togglePause();
    if (key === 'f') actions.skill?.();
    if (/^[1-5]$/.test(key)) actions.tile?.(Number(key) - 1);
  }
  if (!driving) {
    window.addEventListener('keydown', handleCommand);
    scene.events.once('shutdown', () => window.removeEventListener('keydown', handleCommand));
  }

  const direction = new Phaser.Math.Vector2();
  return {
    read() {
      const left = keys.LEFT.isDown || keys.A.isDown || touch.isHeld('left');
      const right = keys.RIGHT.isDown || keys.D.isDown || touch.isHeld('right');
      const up = keys.UP.isDown || keys.W.isDown || touch.isHeld('up');
      const down = keys.DOWN.isDown || keys.S.isDown || touch.isHeld('down');
      direction.set(Number(right) - Number(left), Number(down) - Number(up));
      return direction;
    },
    sprintHeld() {
      return keys.SHIFT.isDown || touch.isHeld('sprint');
    },
    brakeHeld() {
      return space?.isDown || keys.SHIFT.isDown || touch.isHeld('sprint');
    },
    clear() {
      touch.clear();
      keyboard.resetKeys();
    },
  };
}
