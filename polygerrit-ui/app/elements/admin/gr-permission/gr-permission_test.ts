/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-permission';
import {GrPermission} from './gr-permission';
import {
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitEventLoop,
} from '../../../test/test-utils';
import {GitRef, GroupId, GroupName} from '../../../types/common';
import {PermissionAction} from '../../../constants/constants';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {GrRuleEditor} from '../gr-rule-editor/gr-rule-editor';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html} from '@open-wc/testing';
import {MdSwitch} from '@material/web/switch/switch';
import {AutocompleteCommitEventDetail} from '../../../types/events';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-permission tests', () => {
  let element: GrPermission;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture(html`<gr-permission></gr-permission>`);
      stubRestApi('getSuggestedGroups').returns(
        Promise.resolve({
          Administrators: {
            id: '4c97682e6ce61b7247f3381b6f1789356666de7f' as GroupId,
          },
          'Anonymous Users': {
            id: 'global%3AAnonymous-Users' as GroupId,
          },
        })
      );
    });

    suite('unit tests', () => {
      test('sortPermission', async () => {
        const permission = {
          id: 'submit' as GitRef,
          value: {
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
              },
            },
          },
        };

        const expectedRules = [
          {
            id: '4c97682e6ce6b7247f3381b6f1789356666de7f' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
          {
            id: 'global:Project-Owners' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
        ];

        element.sortPermission(permission);
        await element.updateComplete;
        assert.deepEqual(element.rules, expectedRules);
      });

      test('computeLabel and computeLabelValues', async () => {
        const labels = {
          'Code-Review': {
            default_value: 0,
            values: {
              ' 0': 'No score',
              '-1': 'I would prefer this is not submitted as is',
              '-2': 'This shall not be submitted',
              '+1': 'Looks good to me, but someone else must approve',
              '+2': 'Looks good to me, approved',
            },
          },
        };
        let permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
            },
          },
        };

        const expectedLabelValues = [
          {value: -2, text: 'This shall not be submitted'},
          {value: -1, text: 'I would prefer this is not submitted as is'},
          {value: 0, text: 'No score'},
          {value: 1, text: 'Looks good to me, but someone else must approve'},
          {value: 2, text: 'Looks good to me, approved'},
        ];

        const expectedLabel = {
          name: 'Code-Review',
          values: expectedLabelValues,
        };

        element.permission = permission;
        element.labels = labels;
        await element.updateComplete;

        assert.deepEqual(
          element.computeLabelValues(labels['Code-Review'].values),
          expectedLabelValues
        );

        assert.deepEqual(element.computeLabel(), expectedLabel);

        permission = {
          id: 'label-reviewDB' as GitRef,
          value: {
            label: 'reviewDB',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: 0,
                max: 0,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: 0,
                max: 0,
              },
            },
          },
        };

        element.permission = permission;
        await element.updateComplete;

        assert.isNotOk(element.computeLabel());
      });

      test('computeSectionClass', async () => {
        let deleted = true;
        let editing = false;
        assert.equal(element.computeSectionClass(editing, deleted), 'deleted');

        deleted = false;
        assert.equal(element.computeSectionClass(editing, deleted), '');

        editing = true;
        assert.equal(element.computeSectionClass(editing, deleted), 'editing');

        deleted = true;
        assert.equal(
          element.computeSectionClass(editing, deleted),
          'editing deleted'
        );
      });

      test('computeHelpUrl', async () => {
        element.docsBaseUrl = 'https://docs.com/';

        element.permission = {id: 'abandon' as GitRef, value: {rules: {}}};
        assert.equal(
          element.computeHelpUrl(),
          'https://docs.com/access-control.html#category_abandon'
        );

        element.permission = {id: 'priority' as GitRef, value: {rules: {}}};
        element.section = 'GLOBAL_CAPABILITIES' as GitRef;
        assert.equal(
          element.computeHelpUrl(),
          'https://docs.com/access-control.html#capability_priority'
        );

        element.permission = {id: 'unknown' as GitRef, value: {rules: {}}};
        element.section = 'refs/heads/*' as GitRef;
        assert.isUndefined(element.computeHelpUrl());
      });

      test('computeGroupName', async () => {
        const groups = {
          abc123: {id: '1' as GroupId, name: 'test group' as GroupName},
          bcd234: {id: '1' as GroupId},
        };
        assert.equal(
          element.computeGroupName(groups, 'abc123' as GitRef),
          'test group' as GroupName
        );
        assert.equal(
          element.computeGroupName(groups, 'bcd234' as GitRef),
          'bcd234 (Group is unavailable)' as GroupName
        );
        assert.equal(
          element.computeGroupName(groups, 'cde345' as GitRef),
          'cde345 (Group is unavailable)' as GroupName
        );
      });

      test('computeGroupsWithRules', async () => {
        const rules = [
          {
            id: '4c97682e6ce6b7247f3381b6f1789356666de7f' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
          {
            id: 'global:Project-Owners' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
        ];
        const groupsWithRules = {
          '4c97682e6ce6b7247f3381b6f1789356666de7f': true,
          'global:Project-Owners': true,
        };
        assert.deepEqual(
          element.computeGroupsWithRules(rules),
          groupsWithRules
        );
      });

      test('getGroupSuggestions without existing rules', async () => {
        element.groupsWithRules = {};
        await element.updateComplete;

        const groups = await element.getGroupSuggestions();
        assert.deepEqual(groups, [
          {
            name: 'Administrators',
            value: '4c97682e6ce61b7247f3381b6f1789356666de7f',
          },
          {
            name: 'Anonymous Users',
            value: 'global%3AAnonymous-Users',
          },
        ]);
      });

      test('getGroupSuggestions with existing rules filters them', async () => {
        element.groupsWithRules = {
          '4c97682e6ce61b7247f3381b6f1789356666de7f': true,
        };
        await element.updateComplete;

        const groups = await element.getGroupSuggestions();
        assert.deepEqual(groups, [
          {
            name: 'Anonymous Users',
            value: 'global%3AAnonymous-Users',
          },
        ]);
      });

      test('handleRemovePermission', async () => {
        element.editing = true;
        element.permission = {id: 'test' as GitRef, value: {rules: {}}};
        element.handleRemovePermission();
        await element.updateComplete;

        assert.isTrue(element.deleted);
        assert.isTrue(element.permission.value.deleted);

        element.editing = false;
        await element.updateComplete;
        assert.isFalse(element.deleted);
        assert.isNotOk(element.permission.value.deleted);
      });

      test('handleUndoRemove', async () => {
        element.permission = {
          id: 'test' as GitRef,
          value: {deleted: true, rules: {}},
        };
        element.handleUndoRemove();
        await element.updateComplete;

        assert.isFalse(element.deleted);
        assert.isNotOk(element.permission.value.deleted);
      });

      test('computeHasRange', async () => {
        assert.isTrue(element.computeHasRange('Query Limit'));

        assert.isTrue(element.computeHasRange('Batch Changes Limit'));

        assert.isFalse(element.computeHasRange('test'));
      });
    });

    suite('interactions', () => {
      setup(async () => {
        sinon.spy(element, 'computeLabel');
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.labels = {
          'Code-Review': {
            values: {
              ' 0': 'No score',
              '-1': 'I would prefer this is not submitted as is',
              '-2': 'This shall not be submitted',
              '+1': 'Looks good to me, but someone else must approve',
              '+2': 'Looks good to me, approved',
            },
            default_value: 0,
          },
        };
        element.permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
            },
          },
        };
        element.setupValues();
        await element.updateComplete;
        await waitEventLoop();
        await Promise.all([
          ...Array.from(
            queryAll<GrButton>(element, 'gr-button'),
            button => button.updateComplete
          ),
          queryAndAssert<MdSwitch>(element, '#exclusiveToggle').updateComplete,
          queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete')
            .updateComplete,
        ]);
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <section class="gr-form-styles" id="permission">
              <div id="mainContainer">
                <div class="header">
                  <span class="title">
                    Priority
                    <a
                      aria-label="Permission documentation"
                      href="/Documentation/access-control.html#category_review_labels"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <gr-icon icon="help" title="Help"></gr-icon>
                    </a>
                  </span>
                  <div class="right">
                    <div class="exclusiveControl">
                      <md-switch
                        data-aria-label="Exclusive permission"
                        disabled=""
                        id="exclusiveToggle"
                      ></md-switch>
                      <span>Not Exclusive</span>
                    </div>
                    <gr-button
                      aria-disabled="false"
                      id="removeBtn"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      <span class="buttonContent">
                        <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                        <span>Remove</span>
                      </span>
                    </gr-button>
                  </div>
                </div>
                <div class="rules">
                  <gr-rule-editor compact="" modern-layout=""></gr-rule-editor>
                  <gr-rule-editor compact="" modern-layout=""></gr-rule-editor>
                  <div id="addRule">
                    <div class="addGroupField">
                      <gr-icon icon="group_add" aria-hidden="true"></gr-icon>
                      <gr-autocomplete
                        id="groupAutocomplete"
                        placeholder="Add group"
                      ></gr-autocomplete>
                    </div>
                  </div>
                </div>
              </div>
              <div id="deletedContainer">
                <span class="deletedPermission">
                  <gr-icon icon="delete" aria-hidden="true"></gr-icon>
                  <span> Priority was deleted </span>
                </span>
                <gr-button
                  aria-disabled="false"
                  id="undoRemoveBtn"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  <span class="buttonContent">
                    <gr-icon icon="undo" aria-hidden="true"></gr-icon>
                    <span>Undo</span>
                  </span>
                </gr-button>
              </div>
            </section>
          `
        );
      });

      test('read-only controls and compact rule editors', async () => {
        const toggle = queryAndAssert<MdSwitch>(element, '#exclusiveToggle');
        assert.isTrue(toggle.disabled);
        assert.equal(
          getComputedStyle(queryAndAssert(element, '#addRule')).display,
          'none'
        );
        assert.equal(
          getComputedStyle(queryAndAssert(element, '#removeBtn')).display,
          'none'
        );
        assert.isTrue(
          Array.from(queryAll(element, 'gr-rule-editor')).every(editor =>
            editor.hasAttribute('compact')
          )
        );
        element.editing = true;
        await element.updateComplete;
        await toggle.updateComplete;
        assert.isFalse(toggle.disabled);
        assert.notEqual(
          getComputedStyle(queryAndAssert(element, '#addRule')).display,
          'none'
        );
        assert.notEqual(
          getComputedStyle(queryAndAssert(element, '#removeBtn')).display,
          'none'
        );
        assert.isTrue(
          Array.from(queryAll(element, 'gr-rule-editor')).every(
            editor => !editor.hasAttribute('compact')
          )
        );
      });

      test('add group autocomplete has the configured focus and offset', () => {
        const autocomplete = queryAndAssert<GrAutocomplete>(
          element,
          '#groupAutocomplete'
        );
        assert.isTrue(autocomplete.showBlueFocusBorder);
        assert.equal(autocomplete.verticalOffset, 37);
      });

      test('adding a duplicate encoded group leaves existing rules unchanged', async () => {
        element.editing = true;
        await element.updateComplete;
        const original = structuredClone(element.permission!.value.rules);
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);
        await element.handleAddRuleItem({
          detail: {value: 'global%3AProject-Owners'},
        } as CustomEvent<AutocompleteCommitEventDetail>);
        await element.updateComplete;
        assert.deepEqual(element.permission!.value.rules, original);
        assert.lengthOf(element.rules!, 2);
        assert.isFalse(modifiedHandler.called);
      });

      test('replacement rule values update the permission payload', async () => {
        element.editing = true;
        await element.updateComplete;
        const previous = element.rules![0];
        const other = element.rules![1];
        const value = {
          action: PermissionAction.DENY,
          min: -1,
          max: 1,
          modified: true,
        };
        queryAndAssert<GrRuleEditor>(element, 'gr-rule-editor').dispatchEvent(
          new CustomEvent('rule-changed', {
            detail: {value: {id: previous.id, value}},
            bubbles: true,
            composed: true,
          })
        );
        await element.updateComplete;
        assert.lengthOf(element.rules!, 2);
        assert.strictEqual(element.rules![0].value, value);
        assert.strictEqual(element.permission!.value.rules[previous.id], value);
        assert.strictEqual(element.rules![1], other);
        assert.strictEqual(
          element.permission!.value.rules[other.id],
          other.value
        );
        assert.isTrue(element.groupsWithRules![previous.id]);
      });

      test('ignores a rule change without a replacement value', async () => {
        const original = structuredClone(element.permission!.value.rules);
        queryAndAssert<GrRuleEditor>(element, 'gr-rule-editor').dispatchEvent(
          new CustomEvent('rule-changed', {
            detail: {value: undefined},
            bubbles: true,
            composed: true,
          })
        );
        await element.updateComplete;
        assert.lengthOf(element.rules!, 2);
        assert.deepEqual(element.permission!.value.rules, original);
      });

      test('reverting an originally exclusive permission clears modified', async () => {
        element.permission!.value.exclusive = true;
        element.setupValues();
        element.editing = true;
        await element.updateComplete;
        const toggle = queryAndAssert<MdSwitch>(element, '#exclusiveToggle');
        await toggle.updateComplete;
        assert.isTrue(toggle.selected);
        toggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.modified);
        assert.isFalse(element.permission!.value.exclusive);
        await toggle.updateComplete;
        toggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.exclusive);
        assert.isFalse(element.permission!.value.modified);
      });

      test('adding a rule', async () => {
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.groups = {};
        await element.updateComplete;

        element.editing = true;
        await element.updateComplete;
        queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete').text =
          'ldap/tests te.st';
        const e = {
          detail: {
            value: 'ldap:CN=test+te.st',
          },
        } as CustomEvent<AutocompleteCommitEventDetail>;
        assert.equal(element.rules!.length, 2);
        assert.equal(Object.keys(element.groupsWithRules!).length, 2);
        await element.handleAddRuleItem(e);
        assert.deepEqual(element.groups, {
          'ldap:CN=test te.st': {
            name: 'ldap/tests te.st',
          },
        });
        assert.equal(element.rules!.length, 3);
        assert.equal(Object.keys(element.groupsWithRules!).length, 3);
        assert.deepEqual(
          element.permission!.value.rules['ldap:CN=test te.st'],
          {
            action: PermissionAction.ALLOW,
            min: -2,
            max: 2,
            added: true,
          }
        );
        assert.equal(
          queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete').text,
          ''
        );
        // New rule should be removed if cancel from editing.
        element.editing = false;
        await element.updateComplete;
        assert.equal(element.rules!.length, 2);
        assert.equal(Object.keys(element.permission!.value.rules).length, 2);
      });

      test('removing an added rule', async () => {
        element.editing = true;
        element.groups = {};
        await element.updateComplete;
        const autocomplete = queryAndAssert<GrAutocomplete>(
          element,
          '#groupAutocomplete'
        );
        autocomplete.text = 'Anonymous Users';
        await element.handleAddRuleItem({
          detail: {value: 'global%3AAnonymous-Users'},
        } as CustomEvent<AutocompleteCommitEventDetail>);
        await element.updateComplete;
        assert.lengthOf(element.rules!, 3);
        const groupId = 'global:Anonymous-Users';
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);
        const rule = Array.from(
          queryAll<GrRuleEditor>(element, 'gr-rule-editor')
        ).find(editor => editor.groupId === groupId)!;
        rule.dispatchEvent(
          new CustomEvent('added-rule-removed', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.lengthOf(element.rules!, 2);
        assert.notProperty(element.permission!.value.rules, groupId);
        assert.notProperty(element.groupsWithRules!, groupId);
        assert.isTrue(modifiedHandler.calledOnce);
      });

      test('removing an added permission', async () => {
        const removeStub = sinon.stub();
        element.addEventListener('added-permission-removed', removeStub);
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.permission!.value.added = true;
        await element.updateComplete;
        queryAndAssert<GrButton>(element, '#removeBtn').click();
        await element.updateComplete;
        assert.isTrue(removeStub.calledOnce);
        assert.isTrue(element.deleted);
        assert.isTrue(element.permission!.value.deleted);
        assert.isTrue(modifiedHandler.calledOnce);
        assert.isTrue(removeStub.calledBefore(modifiedHandler));
      });

      test('removing the permission', async () => {
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        await element.updateComplete;

        const removeStub = sinon.stub();
        element.addEventListener('added-permission-removed', removeStub);
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);

        assert.isFalse(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isFalse(element.deleted);
        queryAndAssert<GrButton>(element, '#removeBtn').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isTrue(element.deleted);
        assert.isTrue(element.permission!.value.deleted);
        assert.isTrue(modifiedHandler.calledOnce);
        const undo = queryAndAssert<GrButton>(element, '#undoRemoveBtn');
        await undo.updateComplete;
        undo.click();

        await element.updateComplete;
        assert.isFalse(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isFalse(element.deleted);
        assert.isFalse(removeStub.called);
        assert.notProperty(element.permission!.value, 'deleted');
        assert.isTrue(modifiedHandler.calledTwice);
      });

      test('modify a permission', async () => {
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        await element.updateComplete;

        const exclusiveToggle = queryAndAssert<MdSwitch>(
          element,
          '#exclusiveToggle'
        );
        const rightContainer = queryAndAssert(element, '.right');
        const getRightText = () =>
          rightContainer.textContent?.replace(/\s+/g, ' ').trim();

        assert.isFalse(element.originalExclusiveValue);
        assert.isNotOk(element.permission!.value.modified);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');

        await exclusiveToggle.updateComplete;
        exclusiveToggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.exclusive);
        assert.isTrue(element.permission!.value.modified);
        assert.isFalse(element.originalExclusiveValue);
        assert.isTrue(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Exclusive Remove');

        await exclusiveToggle.updateComplete;
        exclusiveToggle.click();
        await element.updateComplete;
        assert.isFalse(element.permission!.value.exclusive);
        assert.isFalse(element.permission!.value.modified);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');

        await exclusiveToggle.updateComplete;
        exclusiveToggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.exclusive);
        assert.equal(getRightText(), 'Exclusive Remove');

        element.editing = false;
        await element.updateComplete;
        assert.isFalse(element.permission!.value.exclusive);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');
      });

      test('modifying emits access-modified event', async () => {
        const modifiedHandler = sinon.stub();
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.permission = {id: '0' as GitRef, value: {rules: {}}};
        element.addEventListener('access-modified', modifiedHandler);
        await element.updateComplete;
        assert.isNotOk(element.permission.value.modified);
        const toggle = queryAndAssert<MdSwitch>(element, '#exclusiveToggle');
        await toggle.updateComplete;
        toggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission.value.modified);
        assert.isTrue(modifiedHandler.called);
      });

      test('Exclusive hidden for owner permission', async () => {
        queryAndAssert(element, '#exclusiveToggle');

        element.permission!.id = 'owner' as GitRef;
        element.requestUpdate();
        await element.updateComplete;

        assert.notOk(query(element, '#exclusiveToggle'));
      });

      test('Exclusive hidden for any global permissions', async () => {
        queryAndAssert(element, '#exclusiveToggle');

        element.section = 'GLOBAL_CAPABILITIES' as GitRef;
        await element.updateComplete;

        assert.notOk(query(element, '#exclusiveToggle'));
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrPermission;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-permission></gr-permission>`);
      stubRestApi('getSuggestedGroups').returns(
        Promise.resolve({
          Administrators: {
            id: '4c97682e6ce61b7247f3381b6f1789356666de7f' as GroupId,
          },
          'Anonymous Users': {
            id: 'global%3AAnonymous-Users' as GroupId,
          },
        })
      );
    });

    suite('unit tests', () => {
      test('sortPermission', async () => {
        const permission = {
          id: 'submit' as GitRef,
          value: {
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
              },
            },
          },
        };

        const expectedRules = [
          {
            id: '4c97682e6ce6b7247f3381b6f1789356666de7f' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
          {
            id: 'global:Project-Owners' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
        ];

        element.sortPermission(permission);
        await element.updateComplete;
        assert.deepEqual(element.rules, expectedRules);
      });

      test('computeLabel and computeLabelValues', async () => {
        const labels = {
          'Code-Review': {
            default_value: 0,
            values: {
              ' 0': 'No score',
              '-1': 'I would prefer this is not submitted as is',
              '-2': 'This shall not be submitted',
              '+1': 'Looks good to me, but someone else must approve',
              '+2': 'Looks good to me, approved',
            },
          },
        };
        let permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
            },
          },
        };

        const expectedLabelValues = [
          {value: -2, text: 'This shall not be submitted'},
          {value: -1, text: 'I would prefer this is not submitted as is'},
          {value: 0, text: 'No score'},
          {value: 1, text: 'Looks good to me, but someone else must approve'},
          {value: 2, text: 'Looks good to me, approved'},
        ];

        const expectedLabel = {
          name: 'Code-Review',
          values: expectedLabelValues,
        };

        element.permission = permission;
        element.labels = labels;
        await element.updateComplete;

        assert.deepEqual(
          element.legacyComputeLabelValues(labels['Code-Review'].values),
          expectedLabelValues
        );

        assert.deepEqual(element.legacyComputeLabel(), expectedLabel);

        permission = {
          id: 'label-reviewDB' as GitRef,
          value: {
            label: 'reviewDB',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: 0,
                max: 0,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: 0,
                max: 0,
              },
            },
          },
        };

        element.permission = permission;
        await element.updateComplete;

        assert.isNotOk(element.legacyComputeLabel());
      });

      test('legacyComputeSectionClass', async () => {
        let deleted = true;
        let editing = false;
        assert.equal(
          element.legacyComputeSectionClass(editing, deleted),
          'deleted'
        );

        deleted = false;
        assert.equal(element.legacyComputeSectionClass(editing, deleted), '');

        editing = true;
        assert.equal(
          element.legacyComputeSectionClass(editing, deleted),
          'editing'
        );

        deleted = true;
        assert.equal(
          element.legacyComputeSectionClass(editing, deleted),
          'editing deleted'
        );
      });

      test('computeHelpUrl', async () => {
        element.docsBaseUrl = 'https://docs.com/';

        element.permission = {id: 'abandon' as GitRef, value: {rules: {}}};
        assert.equal(
          element.computeHelpUrl(),
          'https://docs.com/access-control.html#category_abandon'
        );

        element.permission = {id: 'priority' as GitRef, value: {rules: {}}};
        element.section = 'GLOBAL_CAPABILITIES' as GitRef;
        assert.equal(
          element.computeHelpUrl(),
          'https://docs.com/access-control.html#capability_priority'
        );

        element.permission = {id: 'unknown' as GitRef, value: {rules: {}}};
        element.section = 'refs/heads/*' as GitRef;
        assert.isUndefined(element.computeHelpUrl());
      });

      test('computeGroupName', async () => {
        const groups = {
          abc123: {id: '1' as GroupId, name: 'test group' as GroupName},
          bcd234: {id: '1' as GroupId},
        };
        assert.equal(
          element.computeGroupName(groups, 'abc123' as GitRef),
          'test group' as GroupName
        );
        assert.equal(
          element.computeGroupName(groups, 'bcd234' as GitRef),
          'bcd234 (Group is unavailable)' as GroupName
        );
        assert.equal(
          element.computeGroupName(groups, 'cde345' as GitRef),
          'cde345 (Group is unavailable)' as GroupName
        );
      });

      test('computeGroupsWithRules', async () => {
        const rules = [
          {
            id: '4c97682e6ce6b7247f3381b6f1789356666de7f' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
          {
            id: 'global:Project-Owners' as GitRef,
            value: {action: PermissionAction.ALLOW, force: false},
          },
        ];
        const groupsWithRules = {
          '4c97682e6ce6b7247f3381b6f1789356666de7f': true,
          'global:Project-Owners': true,
        };
        assert.deepEqual(
          element.computeGroupsWithRules(rules),
          groupsWithRules
        );
      });

      test('getGroupSuggestions without existing rules', async () => {
        element.groupsWithRules = {};
        await element.updateComplete;

        const groups = await element.legacyGetGroupSuggestions();
        assert.deepEqual(groups, [
          {
            name: 'Administrators',
            value: '4c97682e6ce61b7247f3381b6f1789356666de7f',
          },
          {
            name: 'Anonymous Users',
            value: 'global%3AAnonymous-Users',
          },
        ]);
      });

      test('getGroupSuggestions with existing rules filters them', async () => {
        element.groupsWithRules = {
          '4c97682e6ce61b7247f3381b6f1789356666de7f': true,
        };
        await element.updateComplete;

        const groups = await element.legacyGetGroupSuggestions();
        assert.deepEqual(groups, [
          {
            name: 'Anonymous Users',
            value: 'global%3AAnonymous-Users',
          },
        ]);
      });

      test('handleRemovePermission', async () => {
        element.editing = true;
        element.permission = {id: 'test' as GitRef, value: {rules: {}}};
        element.handleRemovePermission();
        await element.updateComplete;

        assert.isTrue(element.deleted);
        assert.isTrue(element.permission.value.deleted);

        element.editing = false;
        await element.updateComplete;
        assert.isFalse(element.deleted);
        assert.isNotOk(element.permission.value.deleted);
      });

      test('handleUndoRemove', async () => {
        element.permission = {
          id: 'test' as GitRef,
          value: {deleted: true, rules: {}},
        };
        element.handleUndoRemove();
        await element.updateComplete;

        assert.isFalse(element.deleted);
        assert.isNotOk(element.permission.value.deleted);
      });

      test('computeHasRange', async () => {
        assert.isTrue(element.computeHasRange('Query Limit'));

        assert.isTrue(element.computeHasRange('Batch Changes Limit'));

        assert.isFalse(element.computeHasRange('test'));
      });
    });

    suite('interactions', () => {
      setup(async () => {
        sinon.spy(element, 'legacyComputeLabel');
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.labels = {
          'Code-Review': {
            values: {
              ' 0': 'No score',
              '-1': 'I would prefer this is not submitted as is',
              '-2': 'This shall not be submitted',
              '+1': 'Looks good to me, but someone else must approve',
              '+2': 'Looks good to me, approved',
            },
            default_value: 0,
          },
        };
        element.permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {
              'global:Project-Owners': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
              '4c97682e6ce6b7247f3381b6f1789356666de7f': {
                action: PermissionAction.ALLOW,
                force: false,
                min: -2,
                max: 2,
              },
            },
          },
        };
        element.setupValues();
        await element.updateComplete;
        await waitEventLoop();
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <section class="gr-form-styles" id="permission">
              <div id="mainContainer">
                <div class="header">
                  <span class="title">
                    Priority
                    <a
                      href="/Documentation/access-control.html#category_review_labels"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      <gr-icon icon="help" title="Help"></gr-icon>
                    </a>
                  </span>
                  <div class="right">
                    <md-switch disabled="" id="exclusiveToggle"> </md-switch>
                    Not Exclusive
                    <gr-button
                      aria-disabled="false"
                      id="removeBtn"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Remove
                    </gr-button>
                  </div>
                </div>
                <div class="rules">
                  <gr-rule-editor> </gr-rule-editor>
                  <gr-rule-editor> </gr-rule-editor>
                  <div id="addRule">
                    <gr-autocomplete
                      id="groupAutocomplete"
                      placeholder="Add group"
                    >
                    </gr-autocomplete>
                  </div>
                </div>
              </div>
              <div id="deletedContainer">
                <span> Priority was deleted </span>
                <gr-button
                  aria-disabled="false"
                  id="undoRemoveBtn"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  Undo
                </gr-button>
              </div>
            </section>
          `
        );
      });

      test('adding a rule', async () => {
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.groups = {};
        await element.updateComplete;

        queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete').text =
          'ldap/tests te.st';
        const e = {
          detail: {
            value: 'ldap:CN=test+te.st',
          },
        } as CustomEvent<AutocompleteCommitEventDetail>;
        element.editing = true;
        assert.equal(element.rules!.length, 2);
        assert.equal(Object.keys(element.groupsWithRules!).length, 2);
        await element.legacyHandleAddRuleItem(e);
        assert.deepEqual(element.groups, {
          'ldap:CN=test te.st': {
            name: 'ldap/tests te.st',
          },
        });
        assert.equal(element.rules!.length, 3);
        assert.equal(Object.keys(element.groupsWithRules!).length, 3);
        assert.deepEqual(
          element.permission!.value.rules['ldap:CN=test te.st'],
          {
            action: PermissionAction.ALLOW,
            min: -2,
            max: 2,
            added: true,
          }
        );
        assert.equal(
          queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete').text,
          ''
        );
        // New rule should be removed if cancel from editing.
        element.editing = false;
        await element.updateComplete;
        assert.equal(element.rules!.length, 2);
        assert.equal(Object.keys(element.permission!.value.rules).length, 2);
      });

      test('removing an added rule', async () => {
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.groups = {};
        await element.updateComplete;
        queryAndAssert<GrAutocomplete>(element, '#groupAutocomplete').text =
          'new group name';
        assert.equal(element.rules!.length, 2);
        queryAndAssert<GrRuleEditor>(element, 'gr-rule-editor').dispatchEvent(
          new CustomEvent('added-rule-removed', {
            composed: true,
            bubbles: true,
          })
        );
        await waitEventLoop();
        assert.equal(element.rules!.length, 1);
      });

      test('removing an added permission', async () => {
        const removeStub = sinon.stub();
        element.addEventListener('added-permission-removed', removeStub);
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.permission!.value.added = true;
        await element.updateComplete;
        queryAndAssert<GrButton>(element, '#removeBtn').click();
        await element.updateComplete;
        assert.isTrue(removeStub.called);
      });

      test('removing the permission', async () => {
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        await element.updateComplete;

        const removeStub = sinon.stub();
        element.addEventListener('added-permission-removed', removeStub);

        assert.isFalse(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isFalse(element.deleted);
        queryAndAssert<GrButton>(element, '#removeBtn').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isTrue(element.deleted);
        queryAndAssert<GrButton>(element, '#undoRemoveBtn').click();

        await element.updateComplete;
        assert.isFalse(
          queryAndAssert(element, '#permission').classList.contains('deleted')
        );
        assert.isFalse(element.deleted);
        assert.isFalse(removeStub.called);
      });

      test('modify a permission', async () => {
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        await element.updateComplete;

        const exclusiveToggle = queryAndAssert<MdSwitch>(
          element,
          '#exclusiveToggle'
        );
        const rightContainer = queryAndAssert(element, '.right');
        const getRightText = () =>
          rightContainer.textContent?.replace(/\s+/g, ' ').trim();

        assert.isFalse(element.originalExclusiveValue);
        assert.isNotOk(element.permission!.value.modified);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');

        exclusiveToggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.exclusive);
        assert.isTrue(element.permission!.value.modified);
        assert.isFalse(element.originalExclusiveValue);
        assert.isTrue(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Exclusive Remove');

        exclusiveToggle.click();
        await element.updateComplete;
        assert.isFalse(element.permission!.value.exclusive);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');

        exclusiveToggle.click();
        await element.updateComplete;
        assert.isTrue(element.permission!.value.exclusive);
        assert.equal(getRightText(), 'Exclusive Remove');

        element.editing = false;
        await element.updateComplete;
        assert.isFalse(element.permission!.value.exclusive);
        assert.isFalse(exclusiveToggle.selected);
        assert.equal(getRightText(), 'Not Exclusive Remove');
      });

      test('modifying emits access-modified event', async () => {
        const modifiedHandler = sinon.stub();
        element.editing = true;
        element.name = 'Priority';
        element.section = 'refs/*' as GitRef;
        element.permission = {id: '0' as GitRef, value: {rules: {}}};
        element.addEventListener('access-modified', modifiedHandler);
        await element.updateComplete;
        assert.isNotOk(element.permission.value.modified);
        queryAndAssert<MdSwitch>(element, '#exclusiveToggle').click();
        await element.updateComplete;
        assert.isTrue(element.permission.value.modified);
        assert.isTrue(modifiedHandler.called);
      });

      test('Exclusive hidden for owner permission', async () => {
        queryAndAssert(element, '#exclusiveToggle');

        element.permission!.id = 'owner' as GitRef;
        element.requestUpdate();
        await element.updateComplete;

        assert.notOk(query(element, '#exclusiveToggle'));
      });

      test('Exclusive hidden for any global permissions', async () => {
        queryAndAssert(element, '#exclusiveToggle');

        element.section = 'GLOBAL_CAPABILITIES' as GitRef;
        await element.updateComplete;

        assert.notOk(query(element, '#exclusiveToggle'));
      });
    });
  });
});
