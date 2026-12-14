/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import '../../../test/common-test-setup';
import './gr-diff-preferences-dialog';
import {GrDiffPreferencesDialog} from './gr-diff-preferences-dialog';
import {createDefaultDiffPrefs} from '../../../constants/constants';
import {
  makePrefixedJSON,
  queryAndAssert,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {DiffPreferencesInfo} from '../../../api/diff';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html} from '@open-wc/testing';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';

suite('gr-diff-preferences-dialog', () => {
  let element: GrDiffPreferencesDialog;
  let originalDiffPrefs: DiffPreferencesInfo;

  suite('standard', () => {
    setup(async () => {
      originalDiffPrefs = {
        ...createDefaultDiffPrefs(),
        responsive_mode: 'FULL_RESPONSIVE',
      };

      stubRestApi('getDiffPreferences').returns(
        Promise.resolve(originalDiffPrefs)
      );
      element = await fixture<GrDiffPreferencesDialog>(html`
        <gr-diff-preferences-dialog></gr-diff-preferences-dialog>
      `);
    });

    test('render', () => {
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <dialog id="diffPrefsModal" tabindex="-1">
            <div aria-labelledby="diffPreferencesTitle" role="dialog">
              <h3 class="diffHeader heading-3" id="diffPreferencesTitle">
                Diff Preferences
              </h3>
              <gr-diff-preferences id="diffPreferences"> </gr-diff-preferences>
              <div class="diffActions">
                <gr-button
                  aria-disabled="false"
                  id="cancelButton"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  Cancel
                </gr-button>
                <gr-button
                  aria-disabled="true"
                  disabled=""
                  id="saveButton"
                  link=""
                  primary=""
                  role="button"
                  tabindex="-1"
                >
                  Save
                </gr-button>
              </div>
            </div>
          </dialog>
        `
      );
    });

    test('changes applies only on save', async () => {
      element.open();
      await element.updateComplete;
      assert.isFalse(element.diffPrefsChanged);
      assert.equal(
        queryAndAssert<MdOutlinedSelect>(
          queryAndAssert(element, '#diffPreferences'),
          '#lineWrappingSelect'
        ).value,
        'FULL_RESPONSIVE'
      );
      const select = queryAndAssert<MdOutlinedSelect>(
        queryAndAssert(element, '#diffPreferences'),
        '#lineWrappingSelect'
      );
      select.value = 'NONE';
      select.dispatchEvent(new Event('change'));
      await element.updateComplete;
      assert.equal(
        queryAndAssert<MdOutlinedSelect>(
          queryAndAssert(element, '#diffPreferences'),
          '#lineWrappingSelect'
        ).value,
        'NONE'
      );
      assert.isTrue(element.diffPrefsChanged);
      assert.equal(originalDiffPrefs.responsive_mode, 'FULL_RESPONSIVE');
      stubRestApi('saveDiffPreferences').resolves(
        new Response(
          makePrefixedJSON({
            ...originalDiffPrefs,
            responsive_mode: 'NONE',
          })
        )
      );
      queryAndAssert<GrButton>(element, '#saveButton').click();
      await element.updateComplete;
      // Original prefs must remains unchanged, dialog must expose a new object
      assert.equal(originalDiffPrefs.responsive_mode, 'FULL_RESPONSIVE');
      await waitUntil(() => element.diffPrefsChanged === false);
    });
  });

  suite('legacy tests', () => {
    let element: GrDiffPreferencesDialog;
    let legacyPrefs: DiffPreferencesInfo;

    setup(async () => {
      legacyPrefs = {
        ...createDefaultDiffPrefs(),
        responsive_mode: undefined,
        line_wrapping: true,
      };
      stubRestApi('getDiffPreferences').returns(Promise.resolve(legacyPrefs));
      element = await fixture<GrDiffPreferencesDialog>(html`
        <gr-diff-preferences-dialog></gr-diff-preferences-dialog>
      `);
    });

    test('legacy changes applies only on save', async () => {
      element.open();
      await element.updateComplete;
      assert.isFalse(element.diffPrefsChanged);
      assert.isTrue(
        queryAndAssert<HTMLInputElement>(
          queryAndAssert(element, '#diffPreferences'),
          '#lineWrappingInput'
        ).checked
      );
      queryAndAssert<HTMLInputElement>(
        queryAndAssert(element, '#diffPreferences'),
        '#lineWrappingInput'
      ).click();
      await element.updateComplete;
      assert.isFalse(
        queryAndAssert<HTMLInputElement>(
          queryAndAssert(element, '#diffPreferences'),
          '#lineWrappingInput'
        ).checked
      );
      assert.isTrue(element.diffPrefsChanged);
      assert.isTrue(legacyPrefs.line_wrapping);
      stubRestApi('saveDiffPreferences').resolves(
        new Response(
          makePrefixedJSON({
            ...legacyPrefs,
            line_wrapping: false,
          })
        )
      );

      queryAndAssert<GrButton>(element, '#saveButton').click();
      await element.updateComplete;
      // Original prefs must remains unchanged, dialog must expose a new object
      assert.isTrue(legacyPrefs.line_wrapping);
      await waitUntil(() => element.diffPrefsChanged === false);
    });
  });
});
