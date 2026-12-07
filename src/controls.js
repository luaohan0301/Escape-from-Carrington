import Phaser from 'phaser';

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
