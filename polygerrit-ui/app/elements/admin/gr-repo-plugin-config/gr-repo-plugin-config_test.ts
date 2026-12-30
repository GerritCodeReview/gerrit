/**
 * @license
 * Copyright 2018 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import {setViewport} from '@web/test-runner-commands';
import './gr-repo-plugin-config';
import {GrRepoPluginConfig} from './gr-repo-plugin-config';
import {PluginParameterToConfigParameterInfoMap} from '../../../types/common';
import {ConfigParameterInfoType} from '../../../constants/constants';
import {
  queryAndAssert,
  stubFlags as stubExperimentFlags,
} from '../../../test/test-utils';
import {GrPluginConfigArrayEditor} from '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdSwitch} from '@material/web/switch/switch';
import {assert, fixture, html} from '@open-wc/testing';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo-plugin-config tests', () => {
  let element: GrRepoPluginConfig;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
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

    test('plugin list uses a Material select and respects permissions', async () => {
      element.pluginData = {
        name: 'Test plugin',
        config: {
          setting: {
            type: ConfigParameterInfoType.LIST,
            display_name: 'Enable integration',
            value: 'true',
            permitted_values: ['true', 'false'],
            inherited_value: 'true',
            editable: true,
          },
        },
      };
      await element.updateComplete;

      const select = queryAndAssert<MdOutlinedSelect>(
        element,
        'md-outlined-select'
      );
      await select.updateComplete;
      assert.equal(select.value, 'true');
      assert.equal(
        queryAndAssert(element, '.inherited').textContent?.trim(),
        '(Inherited: true)'
      );
      assert.equal(getComputedStyle(select).borderRadius, '10px');
      assert.isFalse(select.disabled);

      element.disabled = true;
      await element.updateComplete;
      assert.isTrue(select.disabled);

      element.disabled = false;
      element.pluginData = {
        ...element.pluginData,
        config: {
          setting: {...element.pluginData.config.setting, editable: false},
        },
      };
      await element.updateComplete;
      assert.isTrue(select.disabled);
    });

    test('applies card styles without a repository parent', async () => {
      element.style.setProperty('--border-color', 'rgb(1, 2, 3)');
      element.pluginData = {
        name: 'Test plugin',
        config: {
          setting: {
            type: ConfigParameterInfoType.STRING,
            value: 'test',
          },
        },
      };
      await element.updateComplete;

      const row = queryAndAssert(element, 'section.section');
      const heading = queryAndAssert(element, 'h4');
      assert.equal(getComputedStyle(row).display, 'grid');
      assert.equal(getComputedStyle(row).borderTopWidth, '1px');
      assert.equal(getComputedStyle(row).borderTopColor, 'rgb(1, 2, 3)');
      assert.notEqual(getComputedStyle(heading).display, 'none');

      element.setAttribute('admin-card', '');
      assert.equal(getComputedStyle(heading).display, 'none');
    });

    test('uses the repository card colors when provided', async () => {
      element.style.setProperty('--repo-card-border', 'rgb(4, 5, 6)');
      element.pluginData = {
        name: 'Test plugin',
        config: {
          setting: {
            type: ConfigParameterInfoType.STRING,
            value: 'test',
          },
        },
      };
      await element.updateComplete;

      const row = queryAndAssert(element, 'section.section');
      assert.equal(getComputedStyle(row).borderTopColor, 'rgb(4, 5, 6)');
    });

    test('aligns plugin controls and inherited values on desktop and mobile', async () => {
      const previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      element.pluginData = {
        name: 'Test plugin',
        config: {
          text: {
            type: ConfigParameterInfoType.STRING,
            display_name: 'Text setting',
            value: 'test',
            inherited_value: 'default',
          },
          list: {
            type: ConfigParameterInfoType.LIST,
            display_name: 'List setting',
            value: 'true',
            permitted_values: ['true', 'false'],
            inherited_value: 'true',
          },
        },
      };
      await element.updateComplete;

      try {
        await setViewport({width: 1280, height: 800});
        for (const type of ['STRING', 'LIST']) {
          const row = queryAndAssert(element, `section.${type}`);
          const title = queryAndAssert(row, '.title');
          const value = queryAndAssert(row, '.value');
          const inherited = queryAndAssert(row, '.inherited');
          const titleBounds = title.getBoundingClientRect();
          const valueBounds = value.getBoundingClientRect();

          assert.equal(getComputedStyle(row).columnGap, '24px');
          assert.closeTo(
            titleBounds.top + titleBounds.height / 2,
            valueBounds.top + valueBounds.height / 2,
            1
          );
          assert.closeTo(
            inherited.getBoundingClientRect().left,
            valueBounds.left,
            1
          );
          assert.isAtLeast(
            inherited.getBoundingClientRect().top,
            valueBounds.bottom
          );
        }

        await setViewport({width: 390, height: 800});
        const row = queryAndAssert(element, 'section.STRING');
        const title = queryAndAssert(row, '.title');
        const value = queryAndAssert(row, '.value');
        const inherited = queryAndAssert(row, '.inherited');
        assert.equal(getComputedStyle(row).columnGap, '8px');
        assert.equal(getComputedStyle(row).paddingTop, '14px');
        assert.isAtLeast(
          value.getBoundingClientRect().top,
          title.getBoundingClientRect().bottom
        );
        assert.closeTo(
          value.getBoundingClientRect().left,
          inherited.getBoundingClientRect().left,
          1
        );
      } finally {
        await setViewport(previousViewport);
      }
    });

    test('computePluginConfigOptions', () => {
      assert.deepEqual(
        element.computePluginConfigOptions({
          name: 'testInfo',
          config: {
            testKey: {display_name: 'testInfo plugin', type: 'STRING'},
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
      let changeStub: sinon.SinonStub;
      let buildStub: sinon.SinonStub;

      setup(() => {
        changeStub = sinon.stub(element, 'handleChange');
        buildStub = sinon.stub(element, 'buildConfigChangeInfo');
      });

      test('ARRAY type option', async () => {
        element.pluginData = {
          name: 'testName',
          config: {
            plugin: {
              value: 'test',
              type: 'ARRAY' as ConfigParameterInfoType,
              editable: true,
            },
          },
        };
        await element.updateComplete;

        const editor = queryAndAssert<GrPluginConfigArrayEditor>(
          element,
          'gr-plugin-config-array-editor'
        );
        assert.ok(editor);
        element.handleArrayChange({detail: 'test'} as CustomEvent);
        assert.isTrue(changeStub.called);
        assert.equal(changeStub.lastCall.args[0], 'test');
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
        assert.ok(toggle);
        toggle.click();
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['false', 'plugin']);

        assert.isTrue(changeStub.called);
      });

      test('INT/LONG/STRING type option', async () => {
        element.pluginData = {
          name: 'testName',
          config: {
            plugin: {
              value: 'test',
              type: 'STRING' as ConfigParameterInfoType,
              editable: true,
            },
          },
        };
        await element.updateComplete;

        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          'md-outlined-text-field'
        );
        assert.ok(input);
        input.value = 'newTest';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['newTest', 'plugin']);

        assert.isTrue(changeStub.called);
      });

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

        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          'md-outlined-select'
        );
        await select.updateComplete;
        assert.equal(select.value, 'test');
        assert.isFalse(select.disabled);
        select.value = 'newTest';
        select.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['newTest', 'plugin']);

        assert.isTrue(changeStub.called);
      });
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
  });

  suite('legacy layout', () => {
    let element: GrRepoPluginConfig;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(
        html`<gr-repo-plugin-config></gr-repo-plugin-config>`
      );
    });

    test('keeps the legacy form layout', async () => {
      element.pluginData = {
        name: 'Test plugin',
        config: {
          setting: {
            type: ConfigParameterInfoType.STRING,
            value: 'test',
          },
        },
      };
      await element.updateComplete;

      const row = queryAndAssert(element, 'section.section');
      assert.equal(getComputedStyle(row).display, 'flex');
    });

    test('render', async () => {
      element.pluginData = {
        name: 'testName',
        config: {
          plugin: {type: 'STRING' as ConfigParameterInfoType, value: 'test'},
        },
      };
      await element.updateComplete;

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

    test('computePluginConfigOptions', () => {
      assert.deepEqual(
        element.computePluginConfigOptions({
          name: 'testInfo',
          config: {
            testKey: {display_name: 'testInfo plugin', type: 'STRING'},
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
      let changeStub: sinon.SinonStub;
      let buildStub: sinon.SinonStub;

      setup(() => {
        changeStub = sinon.stub(element, 'handleChange');
        buildStub = sinon.stub(element, 'buildConfigChangeInfo');
      });

      test('ARRAY type option', async () => {
        element.pluginData = {
          name: 'testName',
          config: {
            plugin: {
              value: 'test',
              type: 'ARRAY' as ConfigParameterInfoType,
              editable: true,
            },
          },
        };
        await element.updateComplete;

        const editor = queryAndAssert<GrPluginConfigArrayEditor>(
          element,
          'gr-plugin-config-array-editor'
        );
        assert.ok(editor);
        element.handleArrayChange({detail: 'test'} as CustomEvent);
        assert.isTrue(changeStub.called);
        assert.equal(changeStub.lastCall.args[0], 'test');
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
        assert.ok(toggle);
        toggle.click();
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['false', 'plugin']);

        assert.isTrue(changeStub.called);
      });

      test('INT/LONG/STRING type option', async () => {
        element.pluginData = {
          name: 'testName',
          config: {
            plugin: {
              value: 'test',
              type: 'STRING' as ConfigParameterInfoType,
              editable: true,
            },
          },
        };
        await element.updateComplete;

        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          'md-outlined-text-field'
        );
        assert.ok(input);
        input.value = 'newTest';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['newTest', 'plugin']);

        assert.isTrue(changeStub.called);
      });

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
        assert.ok(select);
        select.value = 'newTest';
        select.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        await element.updateComplete;

        assert.isTrue(buildStub.called);
        assert.deepEqual(buildStub.lastCall.args, ['newTest', 'plugin']);

        assert.isTrue(changeStub.called);
      });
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
  });
});
