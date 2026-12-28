'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { LynxView } = require('./load');

/** A stacked view on its note list, 300px wide, with a hand-cranked timer. */
function swipeable({ single = true, translucent = false } = {}) {
  const handlers = {};
  let pending = null;
  const view = {
    single,
    pane: 'list',
    navEl: { style: {} },
    contentEl: {
      addClass() {},
      removeClass() {},
      closest: () => (translucent ? {} : null),
      win: { setTimeout: (fn) => { pending = fn; return 1; }, clearTimeout: () => { pending = null; } },
    },
    showPane(pane) { this.pane = pane; },
    register() {},
    registerDomEvent: (el, type, fn) => { handlers[type] = fn; },
  };
  const list = { style: {}, clientWidth: 300 };
  LynxView.prototype.setupSwipeBack.call(view, list);
  const wheel = (deltaX, deltaY = 0) => {
    const e = { deltaX, deltaY, ctrlKey: false, prevented: false, preventDefault() { this.prevented = true; } };
    handlers.wheel(e);
    return e;
  };
  const pause = () => { const fn = pending; pending = null; fn?.(); };
  return { view, list, wheel, pause };
}

test('a trackpad swipe to the right drags the panes, then goes back', () => {
  const { view, list, wheel } = swipeable();
  assert.equal(wheel(-60).prevented, true);
  assert.equal(list.style.transform, 'translateX(60px)');
  assert.equal(view.navEl.style.transform, 'translateX(-24%)');
  wheel(-60);
  assert.equal(view.pane, 'nav');
  assert.equal(list.style.transform, '');
  assert.equal(wheel(-60).prevented, true); // momentum
});

test('a short swipe springs back, and the next one starts over', () => {
  const { view, list, wheel, pause } = swipeable();
  wheel(-60);
  pause();
  assert.equal(list.style.transform, '');
  wheel(-60);
  assert.equal(list.style.transform, 'translateX(60px)');
  assert.equal(view.pane, 'list');
});

test('scrolling the list never turns into a swipe, however far it drifts', () => {
  const { view, wheel } = swipeable();
  assert.equal(wheel(-2, 30).prevented, false);
  wheel(-200, 0);
  assert.equal(view.pane, 'list');
});

test('side by side, swiping does nothing', () => {
  const { view, wheel } = swipeable({ single: false });
  assert.equal(wheel(-200).prevented, false);
  assert.equal(view.pane, 'list');
});

test('in a translucent window the other pane comes all the way from the side', () => {
  const { view, wheel } = swipeable({ translucent: true });
  wheel(-60);
  assert.equal(view.navEl.style.transform, 'translateX(-80%)');
});
