import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getNextLanguage,
  LANGUAGE_META,
  LANGUAGE_ORDER,
  TRANSLATIONS,
} from './languages';
import { PORTFOLIO_WINDOW_ORDER } from '../scene/windowFocus';

test('LANGUAGE_ORDER contains all 8 requested nations starting with UK English', () => {
  assert.deepEqual(LANGUAGE_ORDER, ['en', 'es', 'fr', 'fa', 'tr', 'ja', 'ru', 'zh']);
  for (const code of LANGUAGE_ORDER) {
    assert.ok(LANGUAGE_META[code].nativeName.length > 0);
    assert.ok(TRANSLATIONS[code].cinemaMode.length > 0);
    assert.ok(TRANSLATIONS[code].returnToHall.length > 0);
    assert.ok(TRANSLATIONS[code].bannerHint.length > 0);
    for (const winId of PORTFOLIO_WINDOW_ORDER) {
      assert.ok(
        TRANSLATIONS[code].windows[winId].navLabel.length > 0,
        `${code}.${winId}.navLabel missing`
      );
      assert.ok(
        TRANSLATIONS[code].windows[winId].hoverDesc.length > 0,
        `${code}.${winId}.hoverDesc missing`
      );
      assert.ok(
        TRANSLATIONS[code].windows[winId].focusSubtitle.length > 0,
        `${code}.${winId}.focusSubtitle missing`
      );
    }
  }
  assert.equal(TRANSLATIONS.en.windows.engineering.navLabel, 'Developing');
  for (const code of LANGUAGE_ORDER) {
    assert.ok(TRANSLATIONS[code].windows.design.clickToEnterHint);
    assert.ok(TRANSLATIONS[code].windows.engineering.clickToEnterHint);
    assert.ok(TRANSLATIONS[code].windows.video.clickToEnterHint);
  }
  assert.equal(LANGUAGE_META.fa.dir, 'rtl');
  assert.equal(LANGUAGE_META.en.dir, 'ltr');
});

test('getNextLanguage cycles through all 8 languages and wraps cleanly back to en', () => {
  let current = LANGUAGE_ORDER[0];
  const visited = [current];
  for (let i = 0; i < LANGUAGE_ORDER.length; i++) {
    current = getNextLanguage(current);
    visited.push(current);
  }
  assert.deepEqual(visited, ['en', 'es', 'fr', 'fa', 'tr', 'ja', 'ru', 'zh', 'en']);
});
