/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-plugin-config';
import {GrRepoPluginConfig, PluginData} from './gr-repo-plugin-config';
import {PluginParameterToConfigParameterInfoMap} from '../../../types/common';
import {ConfigParameterInfoType} from '../../../constants/constants';
import {queryAll, queryAndAssert} from '../../../test/test-utils';
import {GrPluginConfigArrayEditor} from '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {MdSwitch} from '@material/web/switch/switch';
import {assert, fixture, html} from '@open-wc/testing';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';

suite('gr-repo-plugin-config tests', () => {
  let element: GrRepoPluginConfig;

  setup(async () => {
    element = await fixture(
      html`<gr-repo-plugin-config></gr-repo-plugin-config>`
    );
  });

  test('render', async () => {
    element.pluginData = {
      name: 'testName',
      config: {
        plugin: {type: 'STRING' as ConfigParameterInfoType, value: 'test'},
      },
    };
    await element.updateComplete;

    await queryAndAssert<MdOutlinedTextField>(element, 'md-outlined-text-field')
      .updateComplete;

    // prettier-ignore
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <fieldset>
            <h4>testName</h4>
            <section class="STRING section">
              <span class="title">
                <span> </span>
              </span>
              <span class="value">
                <md-outlined-text-field
                  autocomplete=""
                  class="showBlueFocusBorder"
                  data-option-key="plugin"
                  disabled=""
                  inputmode=""
                  type="text"
                >
                </md-outlined-text-field>
              </span>
            </section>
          </fieldset>
        </div>
      `
    );
  });

  test('render without plugin data', () => {
    assert.shadowDom.equal(
      element,
      /* HTML */ `
        <div class="gr-form-styles">
          <fieldset>
            <h4></h4>
          </fieldset>
        </div>
      `
    );
  });

  test('computePluginConfigOptions', () => {
    assert.deepEqual(
      element.computePluginConfigOptions({
        name: 'testInfo',
        config: {
          testKey: {display_name: 'testInfo plugin', type: 'STRING'},
          anotherKey: {type: ConfigParameterInfoType.BOOLEAN, value: 'true'},
        } as PluginParameterToConfigParameterInfoMap,
      }),
      [
        {
          _key: 'testKey',
          info: {
            display_name: 'testInfo plugin',
            type: 'STRING' as ConfigParameterInfoType,
          },
        },
        {
          _key: 'anotherKey',
          info: {type: ConfigParameterInfoType.BOOLEAN, value: 'true'},
        },
      ]
    );
  });

  test('handleChange', () => {
    const eventStub = sinon.stub(element, 'dispatchEvent');
    element.pluginData = {
      name: 'testName',
      config: {
        plugin: {type: 'STRING' as ConfigParameterInfoType, value: 'test'},
      },
    };
    element.handleChange({
      _key: 'plugin',
      info: {type: 'STRING' as ConfigParameterInfoType, value: 'newTest'},
    });

    assert.isTrue(eventStub.called);

    const {detail} = eventStub.lastCall.args[0] as CustomEvent;
    assert.equal(detail.name, 'testName');
    assert.deepEqual(detail.config, {
      plugin: {type: 'STRING' as ConfigParameterInfoType, value: 'newTest'},
    });
  });

  suite('option types', () => {
    let changeSpy: sinon.SinonSpy;
    let buildSpy: sinon.SinonSpy;

    setup(() => {
      changeSpy = sinon.spy(element, 'handleChange');
      buildSpy = sinon.spy(element, 'buildConfigChangeInfo');
    });

    test('ARRAY type option', async () => {
      element.pluginData = {
        name: 'testName',
        config: {
          plugin: {
            values: ['test'],
            type: ConfigParameterInfoType.ARRAY,
            editable: true,
          },
        },
      };
      await element.updateComplete;

      const editor = queryAndAssert<GrPluginConfigArrayEditor>(
        element,
        'gr-plugin-config-array-editor'
      );
      await editor.updateComplete;
      assert.isFalse(editor.disabled);
      assert.deepEqual(editor.pluginOption.info.values, ['test']);
      const listener = sinon.spy();
      element.addEventListener('plugin-config-changed', listener);
      editor.dispatchChanged(['test', 'newTest']);
      assert.isTrue(changeSpy.calledOnce);
      assert.isFalse(buildSpy.called);
      assert.deepEqual(changeSpy.firstCall.args[0], {
        _key: 'plugin',
        info: {
          type: ConfigParameterInfoType.ARRAY,
          editable: true,
          values: ['test', 'newTest'],
        },
        notifyPath: 'plugin.values',
      });
      assert.isTrue(listener.calledOnce);
      assert.deepEqual(listener.firstCall.args[0].detail, {
        name: 'testName',
        config: {
          plugin: {
            type: ConfigParameterInfoType.ARRAY,
            editable: true,
            values: ['test', 'newTest'],
          },
        },
      });
    });

    test('BOOLEAN type option', async () => {
      element.pluginData = {
        name: 'testName',
        config: {
          plugin: {
            value: 'true',
            type: 'BOOLEAN' as ConfigParameterInfoType,
            editable: true,
          },
        },
      };
      await element.updateComplete;

      const toggle = queryAndAssert<MdSwitch>(element, 'md-switch');
      await toggle.updateComplete;
      assert.isTrue(toggle.selected);
      assert.isFalse(toggle.disabled);
      toggle.selected = false;
      toggle.dispatchEvent(new Event('change', {bubbles: true}));
      await element.updateComplete;

      assert.isTrue(buildSpy.calledOnce);
      assert.deepEqual(buildSpy.lastCall.args, ['false', 'plugin']);

      assert.isTrue(changeSpy.calledOnce);
    });

    for (const {type, value, newValue} of [
      {
        type: ConfigParameterInfoType.STRING,
        value: 'test',
        newValue: 'newTest',
      },
      {type: ConfigParameterInfoType.INT, value: '12', newValue: '-42'},
      {
        type: ConfigParameterInfoType.LONG,
        value: '123',
        newValue: '9223372036854775807',
      },
    ]) {
      test(`${type} type option`, async () => {
        element.pluginData = {
          name: 'testName',
          config: {plugin: {type, value, editable: true}},
        };
        await element.updateComplete;

        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          'md-outlined-text-field'
        );
        await input.updateComplete;
        assert.equal(input.value, value);
        assert.isFalse(input.disabled);
        const listener = sinon.spy();
        element.addEventListener('plugin-config-changed', listener);
        input.value = newValue;
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;

        assert.isTrue(buildSpy.calledOnceWithExactly(newValue, 'plugin'));
        assert.isTrue(changeSpy.calledOnce);
        assert.isTrue(listener.calledOnce);
        assert.deepEqual(listener.firstCall.args[0].detail, {
          name: 'testName',
          config: {plugin: {type, value: newValue, editable: true}},
        });
      });
    }

    test('LIST type option', async () => {
      const permitted_values = ['test', 'newTest'];
      element.pluginData = {
        name: 'testName',
        config: {
          plugin: {
            value: 'test',
            type: 'LIST' as ConfigParameterInfoType,
            editable: true,
            permitted_values,
          },
        },
      };
      await element.updateComplete;

      const select = queryAndAssert<HTMLSelectElement>(element, 'select');
      assert.isFalse(select.disabled);
      assert.equal(select.value, 'test');
      assert.deepEqual(
        Array.from(select.options, option => option.value),
        permitted_values
      );
      select.value = 'newTest';
      select.dispatchEvent(
        new Event('change', {bubbles: true, composed: true})
      );
      await element.updateComplete;

      assert.isTrue(buildSpy.calledOnce);
      assert.deepEqual(buildSpy.lastCall.args, ['newTest', 'plugin']);

      assert.isTrue(changeSpy.calledOnce);
    });
  });

  test('renders inherited values and option descriptions', async () => {
    element.pluginData = {
      name: 'testName',
      config: {
        first: {
          type: ConfigParameterInfoType.STRING,
          display_name: 'First setting',
          description: 'Help for the first setting',
          inherited_value: 'parent value',
          editable: true,
        },
        second: {
          type: ConfigParameterInfoType.STRING,
          display_name: 'Second setting',
        },
      },
    };
    await element.updateComplete;

    const tooltip = queryAndAssert(element, 'gr-tooltip-content');
    assert.equal(tooltip.getAttribute('title'), 'Help for the first setting');
    assert.isTrue(tooltip.hasAttribute('has-tooltip'));
    assert.isTrue(tooltip.hasAttribute('show-icon'));
    assert.equal(tooltip.textContent?.trim(), 'First setting');
    const inherited = queryAll(element, '.inherited');
    assert.lengthOf(inherited, 1);
    assert.equal(inherited[0].textContent?.trim(), '(Inherited: parent value)');
    const input = queryAndAssert<MdOutlinedTextField>(
      element,
      '[data-option-key="first"]'
    );
    await input.updateComplete;
    assert.equal(input.value, '');
  });

  test('admin card hides the duplicate plugin heading', async () => {
    element.pluginData = {name: 'testName', config: {}};
    await element.updateComplete;
    const heading = queryAndAssert(element, 'h4');
    assert.equal(heading.textContent?.trim(), 'testName');
    assert.notEqual(getComputedStyle(heading).display, 'none');
    element.setAttribute('admin-card', '');
    assert.equal(getComputedStyle(heading).display, 'none');
    element.removeAttribute('admin-card');
    assert.notEqual(getComputedStyle(heading).display, 'none');
  });

  suite('permissions', () => {
    function pluginData(editable: boolean): PluginData {
      return {
        name: 'testName',
        config: {
          array: {
            type: ConfigParameterInfoType.ARRAY,
            values: ['one'],
            editable,
          },
          boolean: {
            type: ConfigParameterInfoType.BOOLEAN,
            value: 'true',
            editable,
          },
          list: {
            type: ConfigParameterInfoType.LIST,
            permitted_values: ['one'],
            value: 'one',
            editable,
          },
          string: {
            type: ConfigParameterInfoType.STRING,
            value: 'one',
            editable,
          },
          int: {type: ConfigParameterInfoType.INT, value: '1', editable},
          long: {type: ConfigParameterInfoType.LONG, value: '1', editable},
        },
      };
    }

    async function assertControlsDisabled(disabled: boolean) {
      await element.updateComplete;
      const controls = queryAll<
        | GrPluginConfigArrayEditor
        | MdSwitch
        | HTMLSelectElement
        | MdOutlinedTextField
      >(
        element,
        'gr-plugin-config-array-editor, md-switch, select, md-outlined-text-field'
      );
      assert.lengthOf(controls, 6);
      for (const control of controls) {
        if ('updateComplete' in control) await control.updateComplete;
        assert.equal(control.disabled, disabled);
      }
    }

    test('disables every option when the plugin is read-only', async () => {
      element.pluginData = pluginData(true);
      await assertControlsDisabled(false);
      element.disabled = true;
      await assertControlsDisabled(true);
      element.disabled = false;
      await assertControlsDisabled(false);
    });

    test('disables non-editable options even when the plugin is editable', async () => {
      element.pluginData = pluginData(false);
      await assertControlsDisabled(true);
      element.disabled = true;
      await assertControlsDisabled(true);
      element.disabled = false;
      await assertControlsDisabled(true);
    });
  });

  test('renders a list without permitted values', async () => {
    element.pluginData = {
      name: 'testName',
      config: {plugin: {type: ConfigParameterInfoType.LIST, editable: true}},
    };
    await element.updateComplete;
    const select = queryAndAssert<HTMLSelectElement>(element, 'select');
    assert.lengthOf(select.options, 0);
    assert.equal(select.value, '');
  });

  test('defaults an unset boolean option to false', async () => {
    element.pluginData = {
      name: 'testName',
      config: {plugin: {type: ConfigParameterInfoType.BOOLEAN, editable: true}},
    };
    await element.updateComplete;
    const toggle = queryAndAssert<MdSwitch>(element, 'md-switch');
    await toggle.updateComplete;
    assert.isFalse(toggle.selected);
  });

  test('buildConfigChangeInfo', () => {
    element.pluginData = {
      name: 'testName',
      config: {
        plugin: {type: 'STRING' as ConfigParameterInfoType, value: 'test'},
      },
    };
    const detail = element.buildConfigChangeInfo('newTest', 'plugin');
    assert.equal(detail._key, 'plugin');
    assert.deepEqual(detail.info, {
      type: 'STRING' as ConfigParameterInfoType,
      value: 'newTest',
    });
  });

  test('buildConfigChangeInfo clears null values but preserves empty strings', () => {
    element.pluginData = {
      name: 'testName',
      config: {plugin: {type: ConfigParameterInfoType.STRING, value: 'test'}},
    };
    assert.isUndefined(
      element.buildConfigChangeInfo(null, 'plugin').info.value
    );
    assert.strictEqual(
      element.buildConfigChangeInfo('', 'plugin').info.value,
      ''
    );
    assert.isUndefined(
      element.buildConfigChangeInfo(undefined, 'plugin').info.value
    );
  });
});
