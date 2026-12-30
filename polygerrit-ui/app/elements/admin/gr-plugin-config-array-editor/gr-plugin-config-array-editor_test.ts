/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {ConfigParameterInfoType} from '../../../constants/constants';
import '../../../test/common-test-setup';
import './gr-plugin-config-array-editor';
import {GrPluginConfigArrayEditor} from './gr-plugin-config-array-editor';
import {
  pressKey,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
} from '../../../test/test-utils';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html} from '@open-wc/testing';
import {Key} from '../../../utils/dom-util';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-plugin-config-array-editor tests', () => {
  let element: GrPluginConfigArrayEditor;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture<GrPluginConfigArrayEditor>(html`
        <gr-plugin-config-array-editor></gr-plugin-config-array-editor>
      `);
      element.pluginOption = {
        _key: 'test-key',
        info: {
          type: ConfigParameterInfoType.ARRAY,
          values: [],
        },
      };
      await settle();
    });

    function input() {
      return queryAndAssert<MdOutlinedTextField>(element, '#input');
    }

    function addButton() {
      return queryAndAssert<GrButton>(element, '#addButton');
    }

    async function settle() {
      await element.updateComplete;
      await input().updateComplete;
      await Promise.all(
        Array.from(queryAll<GrButton>(element, 'gr-button')).map(
          button => button.updateComplete
        )
      );
    }

    async function enterValue(value: string) {
      input().value = value;
      input().dispatchEvent(
        new InputEvent('input', {bubbles: true, composed: true})
      );
      await settle();
    }

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="gr-form-styles wrapper">
            <div class="placeholder row">None configured.</div>
            <div class="row">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="input"
                inputmode=""
                type="text"
              >
              </md-outlined-text-field>
              <gr-button
                aria-disabled="true"
                disabled=""
                id="addButton"
                link=""
                role="button"
                tabindex="-1"
              >
                Add
              </gr-button>
            </div>
          </div>
        `
      );
    });

    test('keeps long values and remove controls inside the editor', async () => {
      element.style.width = '240px';
      element.pluginOption = {
        _key: 'test-key',
        info: {
          type: ConfigParameterInfoType.ARRAY,
          values: ['a-long-plugin-config-value'.repeat(8)],
        },
      };
      await settle();

      const row = queryAndAssert(element, '.existingItems .row');
      const value = queryAndAssert<HTMLElement>(row, 'span');
      const button = queryAndAssert(row, 'gr-button');
      const rowBounds = row.getBoundingClientRect();
      const valueBounds = value.getBoundingClientRect();
      const buttonBounds = button.getBoundingClientRect();

      assert.isAtMost(valueBounds.right, buttonBounds.left + 1);
      assert.isAtMost(value.scrollWidth, value.clientWidth + 1);
      assert.isAbove(buttonBounds.width, 0);
      assert.isAtMost(buttonBounds.right, rowBounds.right + 1);
    });

    suite('adding', () => {
      let dispatchStub: sinon.SinonStub;

      setup(() => {
        dispatchStub = sinon.stub(element, 'dispatchChanged');
      });

      test('with enter', async () => {
        pressKey(input(), Key.ENTER);
        await settle();
        assert.isFalse(dispatchStub.called);
        assert.isFalse(input().disabled);

        await enterValue('test');
        pressKey(input(), Key.ENTER);
        await settle();

        assert.isTrue(dispatchStub.calledOnce);
        assert.deepEqual(dispatchStub.firstCall.args[0], ['test']);
        assert.equal(element.newValue, '');
        assert.equal(input().value, '');
        assert.isTrue(addButton().disabled);
      });

      test('with add btn', async () => {
        assert.isTrue(addButton().disabled);
        addButton().click();
        await settle();
        assert.isFalse(dispatchStub.called);

        await enterValue('test');
        assert.isFalse(addButton().disabled);
        addButton().click();
        await settle();

        assert.isTrue(dispatchStub.calledOnce);
        assert.deepEqual(dispatchStub.firstCall.args[0], ['test']);
        assert.equal(element.newValue, '');
        assert.equal(input().value, '');
        assert.isTrue(addButton().disabled);
      });

      test('input changes enable and disable the add button', async () => {
        await enterValue('new value');
        assert.equal(element.newValue, 'new value');
        assert.isFalse(addButton().disabled);

        await enterValue('');
        assert.equal(element.newValue, '');
        assert.isTrue(addButton().disabled);
        assert.isFalse(dispatchStub.called);
      });

      test('appends a value without modifying existing values', async () => {
        const values = ['first', 'second'];
        element.pluginOption = {
          ...element.pluginOption,
          info: {...element.pluginOption.info, values},
        };
        await settle();
        await enterValue('third');
        addButton().click();
        await settle();

        assert.isTrue(dispatchStub.calledOnce);
        assert.deepEqual(dispatchStub.firstCall.args[0], [
          'first',
          'second',
          'third',
        ]);
        assert.deepEqual(values, ['first', 'second']);
        assert.strictEqual(element.pluginOption.info.values, values);
      });

      test('does not add on other keys', async () => {
        await enterValue('test');
        input().dispatchEvent(
          new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
        );
        await settle();

        assert.isFalse(dispatchStub.called);
        assert.equal(element.newValue, 'test');
      });

      test('does not add when disabled, even with a pending value', async () => {
        await enterValue('test');
        element.disabled = true;
        await settle();

        assert.isTrue(input().disabled);
        const row = queryAndAssert(element, '.row.hide');
        assert.isTrue(row.contains(input()));
        assert.equal(getComputedStyle(row).display, 'none');
        // Deliver synthetic events to exercise the handlers even though the
        // input is disabled and the add row is hidden.
        input().dispatchEvent(
          new KeyboardEvent('keydown', {key: 'Enter', cancelable: true})
        );
        addButton().dispatchEvent(new MouseEvent('click', {cancelable: true}));
        await settle();

        assert.isFalse(dispatchStub.called);
        assert.equal(element.newValue, 'test');

        element.disabled = false;
        await settle();
        assert.isFalse(input().disabled);
        addButton().click();
        await settle();
        assert.isTrue(dispatchStub.calledOnce);
        assert.deepEqual(dispatchStub.firstCall.args[0], ['test']);
      });
    });

    test('deleting', async () => {
      const dispatchStub = sinon.stub(element, 'dispatchChanged');
      const values = ['test', 'test2'];
      element.pluginOption = {
        _key: '',
        info: {type: ConfigParameterInfoType.ARRAY, values},
      };
      element.disabled = true;
      await settle();

      assert.lengthOf(queryAll(element, '.existingItems .row'), 2);
      const buttons = queryAll<GrButton>(element, '.existingItems gr-button');
      assert.isTrue(buttons[0].disabled);
      assert.isTrue(buttons[1].disabled);

      buttons[0].click();
      buttons[0].dispatchEvent(new MouseEvent('click', {cancelable: true}));
      await settle();
      assert.isFalse(dispatchStub.called);

      element.disabled = false;
      await settle();
      assert.isFalse(buttons[0].disabled);
      buttons[0].click();
      await settle();

      assert.isTrue(dispatchStub.calledOnce);
      assert.deepEqual(dispatchStub.firstCall.args[0], ['test2']);
      assert.deepEqual(values, ['test', 'test2']);
    });

    test('deleting a value removes all identical entries', async () => {
      const dispatchStub = sinon.stub(element, 'dispatchChanged');
      element.pluginOption = {
        ...element.pluginOption,
        info: {...element.pluginOption.info, values: ['test', 'test2', 'test']},
      };
      await settle();

      queryAndAssert<GrButton>(element, '.existingItems gr-button').click();
      await settle();

      assert.isTrue(dispatchStub.calledOnce);
      assert.deepEqual(dispatchStub.firstCall.args[0], ['test2']);
    });

    test('renders updated values supplied by the parent', async () => {
      element.pluginOption = {
        ...element.pluginOption,
        info: {...element.pluginOption.info, values: ['one', 'two']},
      };
      await settle();

      assert.deepEqual(
        Array.from(queryAll(element, '.existingItems .row > span')).map(
          span => span.textContent
        ),
        ['one', 'two']
      );
      assert.lengthOf(queryAll(element, '.placeholder'), 0);

      element.pluginOption = {
        ...element.pluginOption,
        info: {...element.pluginOption.info, values: []},
      };
      await settle();
      assert.lengthOf(queryAll(element, '.existingItems'), 0);
      assert.equal(
        queryAndAssert(element, '.placeholder').textContent,
        'None configured.'
      );
    });

    test('dispatchChanged', () => {
      const originalInfo = element.pluginOption.info;
      const eventStub = sinon.stub(element, 'dispatchEvent');
      element.dispatchChanged(['new-test-value']);

      assert.isTrue(eventStub.calledOnce);
      const event = eventStub.firstCall.args[0] as CustomEvent;
      assert.equal(event.type, 'plugin-config-option-changed');
      assert.isFalse(event.bubbles);
      assert.isFalse(event.composed);
      const {detail} = event;
      assert.equal(detail._key, 'test-key');
      assert.deepEqual(detail.info, {
        type: 'ARRAY',
        values: ['new-test-value'],
      });
      assert.equal(detail.notifyPath, 'test-key.values');
      assert.notStrictEqual(detail.info, originalInfo);
      assert.deepEqual(originalInfo.values, []);
    });
  });

  suite('legacy layout', () => {
    let element: GrPluginConfigArrayEditor;

    let dispatchStub: sinon.SinonStub;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture<GrPluginConfigArrayEditor>(html`
        <gr-plugin-config-array-editor></gr-plugin-config-array-editor>
      `);
      element.pluginOption = {
        _key: 'test-key',
        info: {
          type: ConfigParameterInfoType.ARRAY,
          values: [],
        },
      };
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="gr-form-styles wrapper">
            <div class="placeholder row">None configured.</div>
            <div class="row">
              <md-outlined-text-field
                autocomplete=""
                class="showBlueFocusBorder"
                id="input"
                inputmode=""
                type="text"
              >
              </md-outlined-text-field>
              <gr-button
                aria-disabled="true"
                disabled=""
                id="addButton"
                link=""
                role="button"
                tabindex="-1"
              >
                Add
              </gr-button>
            </div>
          </div>
        `
      );
    });

    suite('adding', () => {
      setup(() => {
        dispatchStub = sinon.stub(element, 'dispatchChanged');
      });

      test('with enter', async () => {
        element.newValue = '';
        await element.updateComplete;
        pressKey(
          queryAndAssert<HTMLInputElement>(element, '#input'),
          Key.ENTER
        );
        await element.updateComplete;
        assert.isFalse(
          queryAndAssert<HTMLInputElement>(element, '#input').hasAttribute(
            'disabled'
          )
        );
        await element.updateComplete;

        assert.isFalse(dispatchStub.called);
        element.newValue = 'test';
        await element.updateComplete;

        pressKey(
          queryAndAssert<HTMLInputElement>(element, '#input'),
          Key.ENTER
        );
        await element.updateComplete;
        assert.isFalse(
          queryAndAssert<HTMLInputElement>(element, '#input').hasAttribute(
            'disabled'
          )
        );
        await element.updateComplete;

        assert.isTrue(dispatchStub.called);
        assert.equal(dispatchStub.lastCall.args[0], 'test');
        assert.equal(element.newValue, '');
      });

      test('with add btn', async () => {
        element.newValue = '';
        queryAndAssert<GrButton>(element, '#addButton').click();
        await element.updateComplete;

        assert.isFalse(dispatchStub.called);

        element.newValue = 'test';
        await element.updateComplete;

        queryAndAssert<GrButton>(element, '#addButton').click();
        await element.updateComplete;

        assert.isTrue(dispatchStub.called);
        assert.equal(dispatchStub.lastCall.args[0], 'test');
        assert.equal(element.newValue, '');
      });
    });

    test('deleting', async () => {
      dispatchStub = sinon.stub(element, 'dispatchChanged');
      element.pluginOption = {
        _key: '',
        info: {type: ConfigParameterInfoType.ARRAY, values: ['test', 'test2']},
      };
      element.disabled = true;
      await element.updateComplete;

      const rows = queryAll(element, '.existingItems .row');
      assert.equal(rows.length, 2);
      const button = queryAndAssert<GrButton>(rows[0], 'gr-button');

      button.click();
      await element.updateComplete;

      assert.isFalse(dispatchStub.called);
      element.disabled = false;
      await element.updateComplete;

      button.click();
      await element.updateComplete;

      assert.isTrue(dispatchStub.called);
      assert.deepEqual(dispatchStub.lastCall.args[0], ['test2']);
    });

    test('dispatchChanged', () => {
      const eventStub = sinon.stub(element, 'dispatchEvent');
      element.dispatchChanged(['new-test-value']);

      assert.isTrue(eventStub.called);
      const {detail} = eventStub.lastCall.args[0] as CustomEvent;
      assert.equal(detail._key, 'test-key');
      assert.deepEqual(detail.info, {
        type: 'ARRAY',
        values: ['new-test-value'],
      });
      assert.equal(detail.notifyPath, 'test-key.values');
    });
  });
});
