/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdTextButton} from '@material/web/button/text-button';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-access-section';
import {
  AccessPermissions,
  toSortedPermissionsArray,
} from '../../../utils/access-util';
import {GrAccessSection} from './gr-access-section';
import {GitRef} from '../../../types/common';
import {PermissionAction} from '../../../constants/constants';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {type MdMenu} from '@material/web/menu/menu';
import {GrPermission} from '../gr-permission/gr-permission';
import {queryAndAssert} from '../../../utils/common-util';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html, oneEvent} from '@open-wc/testing';
import {KnownExperimentId} from '../../../services/flags/flags';
import {stubFlags as stubExperimentFlags} from '../../../test/test-utils';

suite('gr-access-section tests', () => {
  let element: GrAccessSection;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      element = await fixture<GrAccessSection>(html`
        <gr-access-section></gr-access-section>
      `);
    });

    test('handles an unset section', () => {
      element.updateSection();
      element.handleAccessSaved();
      element.handleValueChange();
      assert.deepEqual(element.computePermissions(), []);
      assert.shadowDom.equal(element, '');
    });

    suite('unit tests', () => {
      setup(async () => {
        element.section = {
          id: 'refs/*' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };
        element.capabilities = {
          accessDatabase: {
            id: 'accessDatabase',
            name: 'Access Database',
          },
          administrateServer: {
            id: 'administrateServer',
            name: 'Administrate Server',
          },
          batchChangesLimit: {
            id: 'batchChangesLimit',
            name: 'Batch Changes Limit',
          },
          createAccount: {
            id: 'createAccount',
            name: 'Create Account',
          },
        };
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
        element.updateSection();
        await element.updateComplete;
      });

      test('render', () => {
        // prettier-ignore
        assert.shadowDom.equal(
          element,
          /* HTML */ `
          <fieldset class="compact gr-form-styles" id="section">
            <div id="mainContainer">
              <div class="header">
                <div class="name">
                  <md-text-button
                    data-aria-controls="sectionContent"
                    data-aria-expanded="true"
                    class="referenceToggle"
                    value=""
                  >
                    <span class="referenceToggleContent">
                      <gr-icon aria-hidden="true" icon="expand_more"></gr-icon>
                      <span class="referenceTitle">
                        <span class="referenceName"><gr-icon aria-hidden="true" icon="alt_route"></gr-icon><span>Reference: refs/*</span></span>
                        <span class="referenceSummary">1 permission · 0 rules</span>
                      </span>
                    </span>
                  </md-text-button>
                  <gr-button
                    aria-disabled="false"
                    aria-label="Edit reference"
                    id="editBtn"
                    link=""
                    role="button"
                    tabindex="0"
                  >
                    <gr-icon filled="" icon="edit" id="icon" small="">
                    </gr-icon>
                  </gr-button>
                </div>
                <md-outlined-text-field
                  autocomplete=""
                  class="editRefInput showBlueFocusBorder"
                  data-aria-label="Reference"
                  inputmode=""
                  type="text"
                >
                </md-outlined-text-field>
                <gr-button
                  aria-disabled="false"
                  aria-label="Cancel editing reference"
                  id="cancelEditBtn"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  <span class="buttonContent">
                    <gr-icon aria-hidden="true" icon="close"></gr-icon>
                    <span>Cancel</span>
                  </span>
                </gr-button>
                <gr-button
                  aria-disabled="false"
                  id="deleteBtn"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  <span class="buttonContent"><gr-icon aria-hidden="true" icon="delete"></gr-icon><span>Remove</span></span>
                </gr-button>
              </div>
              <div class="sectionContent" id="sectionContent">
                <gr-permission compact="" modern-layout=""></gr-permission>
                <div id="addPermission">
                  <span class="addPermissionLabel">Add permission</span>
                  <md-outlined-select
                    clamp-menu-width=""
                    data-aria-label="Permission to add"
                    id="permissionSelect"
                    menu-positioning="absolute"
                    value="label-Code-Review"
                  >
                    <md-select-option md-menu-item="" value="label-Code-Review">
                      <div slot="headline">Label Code-Review</div>
                    </md-select-option>
                    <md-select-option
                      md-menu-item=""
                      value="labelAs-Code-Review"
                    >
                      <div slot="headline">
                        Label Code-Review (On Behalf Of)
                      </div>
                    </md-select-option>
                    <md-select-option
                      md-menu-item=""
                      value="removeLabel-Code-Review"
                    >
                      <div slot="headline">Remove Label Code-Review</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="abandon">
                      <div slot="headline">Abandon</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="addPatchSet">
                      <div slot="headline">Add Patch Set</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="aiReview">
                      <div slot="headline">AI Review</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="create">
                      <div slot="headline">Create Reference</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="createSignedTag">
                      <div slot="headline">Create Signed Tag</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="createTag">
                      <div slot="headline">Create Annotated Tag</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="delete">
                      <div slot="headline">Delete Reference</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="deleteChanges">
                      <div slot="headline">Delete Changes</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="deleteOwnChanges">
                      <div slot="headline">Delete Own Changes</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="editHashtags">
                      <div slot="headline">Edit Hashtags</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="editTopicName">
                      <div slot="headline">Edit Topic Name</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="forgeAuthor">
                      <div slot="headline">Forge Author Identity</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="forgeCommitter">
                      <div slot="headline">Forge Committer Identity</div>
                    </md-select-option>
                    <md-select-option
                      md-menu-item=""
                      value="forgeServerAsCommitter"
                    >
                      <div slot="headline">Forge Server Identity</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="owner">
                      <div slot="headline">Owner</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="push">
                      <div slot="headline">Push</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="pushMerge">
                      <div slot="headline">Push Merge Commit</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="rebase">
                      <div slot="headline">Rebase</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="removeReviewer">
                      <div slot="headline">Remove Reviewer</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="revert">
                      <div slot="headline">Revert</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="submit">
                      <div slot="headline">Submit</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="submitAs">
                      <div slot="headline">Submit (On Behalf Of)</div>
                    </md-select-option>
                    <md-select-option md-menu-item="" value="toggleWipState">
                      <div slot="headline">Toggle Work In Progress State</div>
                    </md-select-option>
                    <md-select-option
                      md-menu-item=""
                      value="viewPrivateChanges"
                    >
                      <div slot="headline">View Private Changes</div>
                    </md-select-option>
                  </md-outlined-select>
                  <gr-button
                    aria-disabled="false"
                    id="addBtn"
                    link=""
                    role="button"
                    tabindex="0"
                  >
                    <span class="buttonContent"><gr-icon aria-hidden="true" icon="add"></gr-icon><span>Add</span></span>
                  </gr-button>
                </div>
              </div>
            </div>
            <div id="deletedContainer">
              <span> Reference: refs/* was deleted </span>
              <gr-button
                aria-disabled="false"
                id="undoRemoveBtn"
                link=""
                role="button"
                tabindex="0"
              >
                <span class="buttonContent"><gr-icon aria-hidden="true" icon="undo"></gr-icon><span>Undo</span></span>
              </gr-button>
            </div>
          </fieldset>
        `,
          {
            ignoreAttributes: [
              {
                tags: ['md-text-button'],
                attributes: [
                  'aria-controls',
                  'data-aria-controls',
                  'has-icon',
                ],
              },
            ],
          }
        );
      });

      test('reference toggle asks the parent to collapse and expand', async () => {
        const toggle = queryAndAssert<MdTextButton>(
          element,
          '.referenceToggle'
        );
        const content = queryAndAssert<HTMLElement>(element, '#sectionContent');
        const permission = queryAndAssert<GrPermission>(
          element,
          'gr-permission'
        );
        const onToggle = sinon.spy(() => {
          element.collapsed = !element.collapsed;
        });
        element.addEventListener('reference-toggle', onToggle);

        assert.equal(toggle.ariaExpanded, 'true');
        assert.isFalse(content.hidden);
        toggle.click();
        await element.updateComplete;
        assert.isTrue(onToggle.calledOnce);
        assert.isTrue(element.collapsed);
        assert.equal(toggle.ariaExpanded, 'false');
        assert.isTrue(content.hidden);
        assert.isTrue(
          queryAndAssert(element, '#section').classList.contains('collapsed')
        );
        assert.strictEqual(
          queryAndAssert<GrPermission>(element, 'gr-permission'),
          permission
        );

        toggle.click();
        await element.updateComplete;
        assert.isTrue(onToggle.calledTwice);
        assert.isFalse(content.hidden);
        assert.equal(toggle.ariaExpanded, 'true');
      });

      test('editing a collapsed reference requests expansion', async () => {
        element.canUpload = true;
        element.editing = true;
        element.collapsed = true;
        await element.updateComplete;
        const onToggle = sinon.spy(() => {
          element.collapsed = false;
        });
        element.addEventListener('reference-toggle', onToggle);
        element.editReference();
        await element.updateComplete;
        assert.isTrue(onToggle.calledOnce);
        assert.isTrue(element.editingRef);
        assert.isFalse(element.collapsed);
        assert.isFalse(
          queryAndAssert<HTMLElement>(element, '#sectionContent').hidden
        );
      });

      test('uses compact permission cards only outside edit mode', async () => {
        const section = queryAndAssert(element, '#section');
        const permission = queryAndAssert<GrPermission>(
          element,
          'gr-permission'
        );
        assert.isTrue(section.classList.contains('compact'));
        assert.isTrue(permission.hasAttribute('compact'));
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        assert.isFalse(section.classList.contains('compact'));
        assert.isFalse(permission.hasAttribute('compact'));
        element.editing = false;
        await element.updateComplete;
        assert.isTrue(section.classList.contains('compact'));
        assert.isTrue(permission.hasAttribute('compact'));
      });

      test('reference summary excludes deleted permissions and rules', async () => {
        element.section = {
          id: 'refs/*' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {
                  group1: {action: PermissionAction.ALLOW},
                  group2: {action: PermissionAction.DENY, deleted: true},
                },
              },
              owner: {
                deleted: true,
                rules: {group1: {action: PermissionAction.ALLOW}},
              },
            },
          },
        };
        await element.updateComplete;
        const summary = queryAndAssert(element, '.referenceSummary');
        assert.equal(summary.textContent?.trim(), '1 permission · 1 rule');
        const permissions = element.section.value.permissions;
        delete permissions.read.rules.group2.deleted;
        delete permissions.owner.deleted;
        element.dispatchEvent(new CustomEvent('access-modified'));
        await element.updateComplete;
        assert.equal(summary.textContent?.trim(), '2 permissions · 3 rules');
        permissions.read.deleted = true;
        permissions.owner.deleted = true;
        element.dispatchEvent(new CustomEvent('access-modified'));
        await element.updateComplete;
        assert.equal(summary.textContent?.trim(), '0 permissions · 0 rules');
      });

      test('reveals the whole selected permission when the menu opens', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#permissionSelect'
        );
        await select.updateComplete;
        assert.isAbove(
          select.getBoundingClientRect().height,
          0,
          'The permission dropdown must be visible in edit mode'
        );
        select.value =
          select.options[Math.floor(select.options.length / 2)].value;
        await select.updateComplete;
        const menu = queryAndAssert<MdMenu>(select, 'md-menu[part="menu"]');
        const field = queryAndAssert<HTMLElement>(select, '#field');
        const opened = oneEvent(select, 'opened');
        field.click();
        await opened;
        try {
          const items = queryAndAssert<HTMLElement>(menu, '.items');
          const option = select.selectedOptions[0];
          assert.isDefined(option);
          const bounds = option.getBoundingClientRect();
          const viewport = items.getBoundingClientRect();
          assert.isAtLeast(bounds.top, viewport.top - 0.5);
          assert.isAtMost(bounds.bottom, viewport.bottom + 0.5);
        } finally {
          const closed = oneEvent(select, 'closed');
          menu.close();
          await closed;
        }
      });

      test('outlines the opened permission menu surface', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#permissionSelect'
        );
        await select.updateComplete;
        const menu = queryAndAssert<MdMenu>(select, 'md-menu[part="menu"]');
        const field = queryAndAssert<HTMLElement>(select, '#field');
        const opened = oneEvent(select, 'opened');
        field.click();
        await opened;
        try {
          const surface = queryAndAssert<HTMLElement>(menu, '.menu');
          const style = getComputedStyle(surface);
          assert.equal(style.outlineStyle, 'solid');
          assert.equal(style.outlineWidth, '2px');
          assert.notEqual(style.outlineColor, 'rgba(0, 0, 0, 0)');
          select.style.setProperty('--access-menu-outline-color', '#406080');
          select.style.setProperty('--access-menu-outline-width', '3px');
          assert.equal(getComputedStyle(surface).outlineWidth, '3px');
          assert.equal(getComputedStyle(surface).outlineStyle, 'solid');
          if (!matchMedia('(forced-colors: active)').matches) {
            assert.equal(
              getComputedStyle(surface).outlineColor,
              'rgb(64, 96, 128)'
            );
          }
          select.style.removeProperty('--access-menu-outline-width');
          select.style.removeProperty('--access-menu-outline-color');
          assert.equal(getComputedStyle(surface).outlineWidth, '2px');
          assert.equal(getComputedStyle(surface).outlineStyle, 'solid');
        } finally {
          const closed = oneEvent(select, 'closed');
          menu.close();
          await closed;
        }
      });

      test('dismisses the permission menu on an outside click', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#permissionSelect'
        );
        await select.updateComplete;
        const menu = queryAndAssert<MdMenu>(select, 'md-menu[part="menu"]');
        const field = queryAndAssert<HTMLElement>(select, '#field');
        const opened = oneEvent(select, 'opened');
        field.click();
        await opened;
        try {
          assert.isTrue(menu.open);
          const closed = oneEvent(select, 'closed');
          document.body.click();
          await closed;
          assert.isFalse(menu.open);
        } finally {
          if (menu.open) {
            const closed = oneEvent(select, 'closed');
            menu.close();
            await closed;
          }
        }
      });

      test('does not add a duplicate permission', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#permissionSelect'
        );
        await select.updateComplete;
        select.value = 'label-Code-Review';
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);
        // Call twice before the select has rendered the remaining options.
        element.handleAddPermission();
        element.handleAddPermission();
        await element.updateComplete;
        assert.lengthOf(element.permissions!, 2);
        assert.lengthOf(Object.keys(element.section!.value.permissions), 2);
        assert.isFalse(modifiedHandler.called);
      });

      test('disables adding when no permissions remain', async () => {
        element.section = {
          id: 'GLOBAL_CAPABILITIES' as GitRef,
          value: {permissions: {accessDatabase: {rules: {}}}},
        };
        element.capabilities = {
          accessDatabase: {id: 'accessDatabase', name: 'Access Database'},
        };
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#permissionSelect'
        );
        const add = queryAndAssert<GrButton>(element, '#addBtn');
        await select.updateComplete;
        await add.updateComplete;
        assert.isTrue(select.disabled);
        assert.isTrue(add.disabled);
        assert.lengthOf(element.computePermissions(), 0);
        const modifiedHandler = sinon.stub();
        element.addEventListener('access-modified', modifiedHandler);
        add.click();
        await element.updateComplete;
        assert.lengthOf(element.permissions!, 1);
        assert.isFalse(modifiedHandler.called);
      });

      test('updateSection', () => {
        // updateSection was called in setup, so just make assertions.
        const expectedPermissions = [
          {
            id: 'read' as GitRef,
            value: {
              rules: {},
            },
          },
        ];
        assert.deepEqual(element.permissions, expectedPermissions);
        assert.equal(element.originalId, element.section!.id);
      });

      test('computeLabelOptions', () => {
        const expectedLabelOptions = [
          {
            id: 'label-Code-Review',
            value: {
              name: 'Label Code-Review',
              id: 'label-Code-Review',
            },
          },
          {
            id: 'labelAs-Code-Review',
            value: {
              name: 'Label Code-Review (On Behalf Of)',
              id: 'labelAs-Code-Review',
            },
          },
          {
            id: 'removeLabel-Code-Review',
            value: {
              name: 'Remove Label Code-Review',
              id: 'removeLabel-Code-Review',
            },
          },
        ];

        assert.deepEqual(element.computeLabelOptions(), expectedLabelOptions);
      });

      test('handleAccessSaved', () => {
        assert.equal(element.originalId, 'refs/*' as GitRef);
        element.section!.id = 'refs/for/bar' as GitRef;
        element.handleAccessSaved();
        assert.equal(element.originalId, 'refs/for/bar' as GitRef);
      });

      test('computePermissions', () => {
        const capabilities = {
          push: {
            id: '',
            name: '',
            rules: {},
          },
          read: {
            id: '',
            name: '',
            rules: {},
          },
        };

        const expectedPermissions = [
          {
            id: 'push',
            value: {
              id: '',
              name: '',
              rules: {},
            },
          },
        ];
        const labelOptions = [
          {
            id: 'label-Code-Review',
            value: {
              name: 'Label Code-Review',
              id: 'label-Code-Review',
            },
          },
          {
            id: 'labelAs-Code-Review',
            value: {
              name: 'Label Code-Review (On Behalf Of)',
              id: 'labelAs-Code-Review',
            },
          },
          {
            id: 'removeLabel-Code-Review',
            value: {
              name: 'Remove Label Code-Review',
              id: 'removeLabel-Code-Review',
            },
          },
        ];

        element.section = {
          id: 'refs/*' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };

        // For global capabilities, just return the sorted array filtered by
        // existing permissions.
        element.section = {
          id: 'GLOBAL_CAPABILITIES' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };
        element.capabilities = capabilities;
        assert.deepEqual(element.computePermissions(), expectedPermissions);

        // For everything else, include possible label values before filtering.
        element.section.id = 'refs/for/*' as GitRef;
        assert.deepEqual(
          element.computePermissions(),
          labelOptions
            .concat(toSortedPermissionsArray(AccessPermissions))
            .filter(permission => permission.id !== 'read')
        );
      });

      test('computePermissionName', () => {
        element.section = {
          id: 'GLOBAL_CAPABILITIES' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };

        let permission;

        permission = {
          id: 'administrateServer' as GitRef,
          value: {rules: {}},
        };
        assert.equal(
          element.computePermissionName(permission),
          element.capabilities![permission.id].name
        );

        permission = {
          id: 'non-existent' as GitRef,
          value: {rules: {}},
        };
        assert.isUndefined(element.computePermissionName(permission));

        element.section.id = 'refs/for/*' as GitRef;
        permission = {
          id: 'abandon' as GitRef,
          value: {rules: {}},
        };

        assert.equal(
          element.computePermissionName(permission),
          AccessPermissions[permission.id].name
        );

        element.section.id = 'refs/for/*' as GitRef;
        permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.computePermissionName(permission),
          'Label Code-Review'
        );

        permission = {
          id: 'labelAs-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.computePermissionName(permission),
          'Label Code-Review (On Behalf Of)'
        );

        permission = {
          id: 'removeLabel-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.computePermissionName(permission),
          'Remove Label Code-Review'
        );
      });

      test('computeSectionName', () => {
        // When computing the section name for an undefined name, it means a
        // new section is being added. In this case, it should default to
        // 'refs/heads/*'.
        element.editingRef = false;
        element.section!.id = '' as GitRef;
        assert.equal(element.computeSectionName(), 'Reference: refs/heads/*');
        assert.isTrue(element.editingRef);
        assert.equal(element.section!.id, 'refs/heads/*');

        // Reset editing to false.
        element.editingRef = false;
        element.section!.id = 'GLOBAL_CAPABILITIES' as GitRef;
        assert.equal(element.computeSectionName(), 'Global Capabilities');
        assert.isFalse(element.editingRef);

        element.section!.id = 'refs/for/*' as GitRef;
        assert.equal(element.computeSectionName(), 'Reference: refs/for/*');
        assert.isFalse(element.editingRef);
      });

      test('editReference', async () => {
        element.editReference();
        await element.updateComplete;
        assert.isTrue(element.editingRef);
      });

      test('computeSectionClass', () => {
        element.editingRef = false;
        element.canUpload = false;
        element.ownerOf = [];
        element.editing = false;
        element.deleted = false;
        assert.equal(element.computeSectionClass(), '');

        element.editing = true;
        assert.equal(element.computeSectionClass(), '');

        element.ownerOf = ['refs/*' as GitRef];
        assert.equal(element.computeSectionClass(), 'editing');

        // Adding a reference does not bypass the ownership check.
        element.ownerOf = ['refs/heads/*' as GitRef];
        assert.equal(element.computeSectionClass(), '');
        element.section!.value.added = true;
        assert.equal(element.computeSectionClass(), '');
        element.ownerOf = [];
        assert.equal(element.computeSectionClass(), '');
        delete element.section!.value.added;

        element.ownerOf = [];
        element.canUpload = true;
        assert.equal(element.computeSectionClass(), 'editing');

        element.editingRef = true;
        assert.equal(element.computeSectionClass(), 'editing editingRef');

        element.deleted = true;
        assert.equal(
          element.computeSectionClass(),
          'editing editingRef deleted'
        );

        element.editingRef = false;
        assert.equal(element.computeSectionClass(), 'editing deleted');
      });
    });

    suite('interactive tests', () => {
      setup(() => {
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
      });
      suite('Global section', () => {
        setup(async () => {
          element.section = {
            id: 'GLOBAL_CAPABILITIES' as GitRef,
            value: {
              permissions: {
                accessDatabase: {
                  rules: {},
                },
              },
            },
          };
          element.capabilities = {
            accessDatabase: {
              id: 'accessDatabase',
              name: 'Access Database',
            },
            administrateServer: {
              id: 'administrateServer',
              name: 'Administrate Server',
            },
            batchChangesLimit: {
              id: 'batchChangesLimit',
              name: 'Batch Changes Limit',
            },
            createAccount: {
              id: 'createAccount',
              name: 'Create Account',
            },
          };
          element.updateSection();
          await element.updateComplete;
        });

        test('classes are assigned correctly', async () => {
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isTrue(
            queryAndAssert<GrButton>(element, '#editBtn').classList.contains(
              'global'
            )
          );
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          await element.updateComplete;
          assert.equal(
            getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
              .display,
            'none'
          );
        });
      });

      suite('Non-global section', () => {
        setup(async () => {
          element.section = {
            id: 'refs/*' as GitRef,
            value: {
              permissions: {
                read: {
                  rules: {},
                },
              },
            },
          };
          element.capabilities = {};
          element.updateSection();
          await element.updateComplete;
        });

        test('classes are assigned correctly', async () => {
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#editBtn').classList.contains(
              'global'
            )
          );
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          await element.updateComplete;
          assert.notEqual(
            getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
              .display,
            'none'
          );
        });

        test('add permission', async () => {
          element.canUpload = true;
          element.editing = true;
          await element.updateComplete;
          const modifiedHandler = sinon.stub();
          element.addEventListener('access-modified', modifiedHandler);
          let permissionSelect = queryAndAssert<MdOutlinedSelect>(
            element,
            '#permissionSelect'
          );
          await permissionSelect.updateComplete;
          permissionSelect.value = 'label-Code-Review';
          permissionSelect.dispatchEvent(
            new CustomEvent('change', {
              composed: true,
              bubbles: true,
            })
          );
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            1
          );
          queryAndAssert<GrButton>(element, '#addBtn').click();
          await element.updateComplete;

          // The permission is added to both the permissions array and also
          // the section's permission object.
          assert.equal(element.permissions!.length, 2);
          let permission;

          permission = {
            id: 'label-Code-Review' as GitRef,
            value: {
              added: true,
              label: 'Code-Review',
              rules: {},
            },
          };
          assert.equal(element.permissions!.length, 2);
          assert.deepEqual(element.permissions![1], permission);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            2
          );
          assert.deepEqual(
            element.section!.value.permissions['label-Code-Review'],
            permission.value
          );

          permissionSelect = queryAndAssert<MdOutlinedSelect>(
            element,
            '#permissionSelect'
          );
          await permissionSelect.updateComplete;
          permissionSelect.value = 'abandon';
          permissionSelect.dispatchEvent(
            new CustomEvent('change', {
              composed: true,
              bubbles: true,
            })
          );
          await element.updateComplete;
          queryAndAssert<GrButton>(element, '#addBtn').click();
          await element.updateComplete;

          permission = {
            id: 'abandon' as GitRef,
            value: {
              added: true,
              rules: {},
            },
          };

          assert.equal(element.permissions!.length, 3);
          assert.deepEqual(element.permissions![2], permission);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            3
          );
          assert.deepEqual(
            element.section!.value.permissions['abandon'],
            permission.value
          );

          assert.isFalse(modifiedHandler.called);

          // Unsaved changes are discarded when editing is cancelled.
          element.editing = false;
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            1
          );
        });

        test('edit section reference', async () => {
          element.canUpload = true;
          element.ownerOf = [];
          element.section = {
            id: 'refs/for/bar' as GitRef,
            value: {permissions: {}},
          };
          await element.updateComplete;
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          element.editing = true;
          await element.updateComplete;
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(element.editingRef);
          queryAndAssert<GrButton>(element, '#editBtn').click();
          await element.updateComplete;
          await element.editRefInput().updateComplete;
          element.editRefInput().value = 'new/ref';
          element
            .editRefInput()
            .dispatchEvent(new Event('input', {bubbles: true, composed: true}));
          await element.updateComplete;
          assert.equal(element.section.id, 'new/ref');
          assert.isTrue(element.editingRef);
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editingRef')
          );
          element.editing = false;
          await element.updateComplete;
          assert.isFalse(element.editingRef);
          assert.equal(element.section.id, 'refs/for/bar');
        });

        test('handleValueChange', async () => {
          // For an existing section.
          const modifiedHandler = sinon.stub();
          element.section = {
            id: 'refs/for/bar' as GitRef,
            value: {permissions: {}},
          };
          await element.updateComplete;
          assert.notOk(element.section.value.updatedId);
          element.section.id = 'refs/for/baz' as GitRef;
          await element.updateComplete;
          element.addEventListener('access-modified', modifiedHandler);
          assert.isNotOk(element.section.value.modified);
          element.handleValueChange();
          assert.equal(element.section.value.updatedId, 'refs/for/baz');
          assert.isTrue(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 1);
          element.section.id = 'refs/for/bar' as GitRef;
          await element.updateComplete;
          element.handleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 2);

          // A newly added reference does not notify the parent when renamed.
          element.section.value.added = true;
          element.section.id = 'refs/for/new' as GitRef;
          await element.updateComplete;
          element.handleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(element.section.value.updatedId, 'refs/for/new');
          assert.equal(modifiedHandler.callCount, 2);
          element.section.id = 'refs/for/bar' as GitRef;
          await element.updateComplete;
          element.handleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(element.section.value.updatedId, 'refs/for/bar');
          assert.equal(modifiedHandler.callCount, 2);
        });

        test('remove section', async () => {
          const modifiedHandler = sinon.stub();
          element.addEventListener('access-modified', modifiedHandler);
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);
          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(element.deleted);
          assert.isTrue(element.section!.value.deleted);
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isTrue(element.section!.value.deleted);

          queryAndAssert<GrButton>(element, '#undoRemoveBtn').click();
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);
          assert.equal(modifiedHandler.callCount, 2);

          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(element.deleted);
          assert.isTrue(element.section!.value.deleted);
          element.editing = false;
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);
        });

        test('removing an added permission', async () => {
          element.canUpload = true;
          element.editing = true;
          element.section!.value.permissions.read.added = true;
          const modifiedHandler = sinon.stub();
          element.addEventListener('access-modified', modifiedHandler);
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          const permission = queryAndAssert<GrPermission>(
            element,
            'gr-permission'
          );
          permission.handleRemovePermission();
          await element.updateComplete;
          assert.equal(element.permissions!.length, 0);
          assert.notProperty(element.section!.value.permissions, 'read');
          assert.isTrue(permission.deleted);
          assert.isTrue(permission.permission!.value.deleted);
          assert.isTrue(modifiedHandler.calledTwice);
        });

        test('remove an added section', async () => {
          const removeStub = sinon.stub();
          const modifiedHandler = sinon.stub();
          element.addEventListener('added-section-removed', removeStub);
          element.addEventListener('access-modified', modifiedHandler);
          element.canUpload = true;
          element.editing = true;
          element.section!.value.added = true;
          await element.updateComplete;
          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(removeStub.calledOnce);
          assert.isTrue(element.deleted);
          assert.isTrue(element.section!.value.deleted);
          assert.isTrue(modifiedHandler.calledOnce);
        });
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrAccessSection;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture<GrAccessSection>(html`
        <gr-access-section></gr-access-section>
      `);
    });

    suite('unit tests', () => {
      setup(async () => {
        element.section = {
          id: 'refs/*' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };
        element.capabilities = {
          accessDatabase: {
            id: 'accessDatabase',
            name: 'Access Database',
          },
          administrateServer: {
            id: 'administrateServer',
            name: 'Administrate Server',
          },
          batchChangesLimit: {
            id: 'batchChangesLimit',
            name: 'Batch Changes Limit',
          },
          createAccount: {
            id: 'createAccount',
            name: 'Create Account',
          },
        };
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
        element.legacyUpdateSection();
        await element.updateComplete;
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <fieldset class="gr-form-styles" id="section">
              <div id="mainContainer">
                <div class="header">
                  <div class="name">
                    <h3 class="heading-3">Reference: refs/*</h3>
                    <gr-button
                      aria-disabled="false"
                      id="editBtn"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      <gr-icon filled="" icon="edit" id="icon" small="">
                      </gr-icon>
                    </gr-button>
                  </div>
                  <md-outlined-text-field
                    autocomplete=""
                    class="editRefInput showBlueFocusBorder"
                    inputmode=""
                    type="text"
                  >
                  </md-outlined-text-field>
                  <gr-button
                    aria-disabled="false"
                    id="deleteBtn"
                    link=""
                    role="button"
                    tabindex="0"
                  >
                    Remove
                  </gr-button>
                </div>
                <div class="sectionContent">
                  <gr-permission> </gr-permission>
                  <div id="addPermission">
                    Add permission:
                    <md-outlined-select
                      id="permissionSelect"
                      value="label-Code-Review"
                    >
                      <md-select-option
                        md-menu-item=""
                        value="label-Code-Review"
                      >
                        <div slot="headline">Label Code-Review</div>
                      </md-select-option>
                      <md-select-option
                        md-menu-item=""
                        value="labelAs-Code-Review"
                      >
                        <div slot="headline">
                          Label Code-Review (On Behalf Of)
                        </div>
                      </md-select-option>
                      <md-select-option
                        md-menu-item=""
                        value="removeLabel-Code-Review"
                      >
                        <div slot="headline">Remove Label Code-Review</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="abandon">
                        <div slot="headline">Abandon</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="addPatchSet">
                        <div slot="headline">Add Patch Set</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="aiReview">
                        <div slot="headline">AI Review</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="create">
                        <div slot="headline">Create Reference</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="createSignedTag">
                        <div slot="headline">Create Signed Tag</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="createTag">
                        <div slot="headline">Create Annotated Tag</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="delete">
                        <div slot="headline">Delete Reference</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="deleteChanges">
                        <div slot="headline">Delete Changes</div>
                      </md-select-option>
                      <md-select-option
                        md-menu-item=""
                        value="deleteOwnChanges"
                      >
                        <div slot="headline">Delete Own Changes</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="editHashtags">
                        <div slot="headline">Edit Hashtags</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="editTopicName">
                        <div slot="headline">Edit Topic Name</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="forgeAuthor">
                        <div slot="headline">Forge Author Identity</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="forgeCommitter">
                        <div slot="headline">Forge Committer Identity</div>
                      </md-select-option>
                      <md-select-option
                        md-menu-item=""
                        value="forgeServerAsCommitter"
                      >
                        <div slot="headline">Forge Server Identity</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="owner">
                        <div slot="headline">Owner</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="push">
                        <div slot="headline">Push</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="pushMerge">
                        <div slot="headline">Push Merge Commit</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="rebase">
                        <div slot="headline">Rebase</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="removeReviewer">
                        <div slot="headline">Remove Reviewer</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="revert">
                        <div slot="headline">Revert</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="submit">
                        <div slot="headline">Submit</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="submitAs">
                        <div slot="headline">Submit (On Behalf Of)</div>
                      </md-select-option>
                      <md-select-option md-menu-item="" value="toggleWipState">
                        <div slot="headline">Toggle Work In Progress State</div>
                      </md-select-option>
                      <md-select-option
                        md-menu-item=""
                        value="viewPrivateChanges"
                      >
                        <div slot="headline">View Private Changes</div>
                      </md-select-option>
                    </md-outlined-select>
                    <gr-button
                      aria-disabled="false"
                      id="addBtn"
                      link=""
                      role="button"
                      tabindex="0"
                    >
                      Add
                    </gr-button>
                  </div>
                </div>
              </div>
              <div id="deletedContainer">
                <span> Reference: refs/* was deleted </span>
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
            </fieldset>
          `
        );
      });

      test('legacyUpdateSection', () => {
        // updateSection was called in setup, so just make assertions.
        const expectedPermissions = [
          {
            id: 'read' as GitRef,
            value: {
              rules: {},
            },
          },
        ];
        assert.deepEqual(element.permissions, expectedPermissions);
        assert.equal(element.originalId, element.section!.id);
      });

      test('legacyComputeLabelOptions', () => {
        const expectedLabelOptions = [
          {
            id: 'label-Code-Review',
            value: {
              name: 'Label Code-Review',
              id: 'label-Code-Review',
            },
          },
          {
            id: 'labelAs-Code-Review',
            value: {
              name: 'Label Code-Review (On Behalf Of)',
              id: 'labelAs-Code-Review',
            },
          },
          {
            id: 'removeLabel-Code-Review',
            value: {
              name: 'Remove Label Code-Review',
              id: 'removeLabel-Code-Review',
            },
          },
        ];

        assert.deepEqual(
          element.legacyComputeLabelOptions(),
          expectedLabelOptions
        );
      });

      test('handleAccessSaved', () => {
        assert.equal(element.originalId, 'refs/*' as GitRef);
        element.section!.id = 'refs/for/bar' as GitRef;
        element.handleAccessSaved();
        assert.equal(element.originalId, 'refs/for/bar' as GitRef);
      });

      test('legacyComputePermissions', () => {
        const capabilities = {
          push: {
            id: '',
            name: '',
            rules: {},
          },
          read: {
            id: '',
            name: '',
            rules: {},
          },
        };

        const expectedPermissions = [
          {
            id: 'push',
            value: {
              id: '',
              name: '',
              rules: {},
            },
          },
        ];
        const labelOptions = [
          {
            id: 'label-Code-Review',
            value: {
              name: 'Label Code-Review',
              id: 'label-Code-Review',
            },
          },
          {
            id: 'labelAs-Code-Review',
            value: {
              name: 'Label Code-Review (On Behalf Of)',
              id: 'labelAs-Code-Review',
            },
          },
          {
            id: 'removeLabel-Code-Review',
            value: {
              name: 'Remove Label Code-Review',
              id: 'removeLabel-Code-Review',
            },
          },
        ];

        element.section = {
          id: 'refs/*' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };

        // For global capabilities, just return the sorted array filtered by
        // existing permissions.
        element.section = {
          id: 'GLOBAL_CAPABILITIES' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };
        element.capabilities = capabilities;
        assert.deepEqual(
          element.legacyComputePermissions(),
          expectedPermissions
        );

        // For everything else, include possible label values before filtering.
        element.section.id = 'refs/for/*' as GitRef;
        assert.deepEqual(
          element.legacyComputePermissions(),
          labelOptions
            .concat(toSortedPermissionsArray(AccessPermissions))
            .filter(permission => permission.id !== 'read')
        );
      });

      test('legacyComputePermissionName', () => {
        element.section = {
          id: 'GLOBAL_CAPABILITIES' as GitRef,
          value: {
            permissions: {
              read: {
                rules: {},
              },
            },
          },
        };

        let permission;

        permission = {
          id: 'administrateServer' as GitRef,
          value: {rules: {}},
        };
        assert.equal(
          element.legacyComputePermissionName(permission),
          element.capabilities![permission.id].name
        );

        permission = {
          id: 'non-existent' as GitRef,
          value: {rules: {}},
        };
        assert.isUndefined(element.legacyComputePermissionName(permission));

        element.section.id = 'refs/for/*' as GitRef;
        permission = {
          id: 'abandon' as GitRef,
          value: {rules: {}},
        };

        assert.equal(
          element.legacyComputePermissionName(permission),
          AccessPermissions[permission.id].name
        );

        element.section.id = 'refs/for/*' as GitRef;
        permission = {
          id: 'label-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.legacyComputePermissionName(permission),
          'Label Code-Review'
        );

        permission = {
          id: 'labelAs-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.legacyComputePermissionName(permission),
          'Label Code-Review (On Behalf Of)'
        );

        permission = {
          id: 'removeLabel-Code-Review' as GitRef,
          value: {
            label: 'Code-Review',
            rules: {},
          },
        };

        assert.equal(
          element.legacyComputePermissionName(permission),
          'Remove Label Code-Review'
        );
      });

      test('computeSectionName', () => {
        // When computing the section name for an undefined name, it means a
        // new section is being added. In this case, it should default to
        // 'refs/heads/*'.
        element.editingRef = false;
        element.section!.id = '' as GitRef;
        assert.equal(element.computeSectionName(), 'Reference: refs/heads/*');
        assert.isTrue(element.editingRef);
        assert.equal(element.section!.id, 'refs/heads/*');

        // Reset editing to false.
        element.editingRef = false;
        element.section!.id = 'GLOBAL_CAPABILITIES' as GitRef;
        assert.equal(element.computeSectionName(), 'Global Capabilities');
        assert.isFalse(element.editingRef);

        element.section!.id = 'refs/for/*' as GitRef;
        assert.equal(element.computeSectionName(), 'Reference: refs/for/*');
        assert.isFalse(element.editingRef);
      });

      test('legacyEditReference', () => {
        element.legacyEditReference();
        assert.isTrue(element.editingRef);
      });

      test('legacyComputeSectionClass', () => {
        element.editingRef = false;
        element.canUpload = false;
        element.ownerOf = [];
        element.editing = false;
        element.deleted = false;
        assert.equal(element.legacyComputeSectionClass(), '');

        element.editing = true;
        assert.equal(element.legacyComputeSectionClass(), '');

        element.ownerOf = ['refs/*' as GitRef];
        assert.equal(element.legacyComputeSectionClass(), 'editing');

        element.ownerOf = [];
        element.canUpload = true;
        assert.equal(element.legacyComputeSectionClass(), 'editing');

        element.editingRef = true;
        assert.equal(element.legacyComputeSectionClass(), 'editing editingRef');

        element.deleted = true;
        assert.equal(
          element.legacyComputeSectionClass(),
          'editing editingRef deleted'
        );

        element.editingRef = false;
        assert.equal(element.legacyComputeSectionClass(), 'editing deleted');
      });
    });

    suite('interactive tests', () => {
      setup(() => {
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
      });
      suite('Global section', () => {
        setup(async () => {
          element.section = {
            id: 'GLOBAL_CAPABILITIES' as GitRef,
            value: {
              permissions: {
                accessDatabase: {
                  rules: {},
                },
              },
            },
          };
          element.capabilities = {
            accessDatabase: {
              id: 'accessDatabase',
              name: 'Access Database',
            },
            administrateServer: {
              id: 'administrateServer',
              name: 'Administrate Server',
            },
            batchChangesLimit: {
              id: 'batchChangesLimit',
              name: 'Batch Changes Limit',
            },
            createAccount: {
              id: 'createAccount',
              name: 'Create Account',
            },
          };
          element.legacyUpdateSection();
          await element.updateComplete;
        });

        test('classes are assigned correctly', () => {
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isTrue(
            queryAndAssert<GrButton>(element, '#editBtn').classList.contains(
              'global'
            )
          );
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          assert.equal(
            getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
              .display,
            'none'
          );
        });
      });

      suite('Non-global section', () => {
        setup(async () => {
          element.section = {
            id: 'refs/*' as GitRef,
            value: {
              permissions: {
                read: {
                  rules: {},
                },
              },
            },
          };
          element.capabilities = {};
          element.legacyUpdateSection();
          await element.updateComplete;
        });

        test('classes are assigned correctly', async () => {
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#editBtn').classList.contains(
              'global'
            )
          );
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          await element.updateComplete;
          assert.notEqual(
            getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
              .display,
            'none'
          );
        });

        test('add permission', async () => {
          element.editing = true;
          let permissionSelect = queryAndAssert<HTMLSelectElement>(
            element,
            '#permissionSelect'
          );
          permissionSelect.value = 'label-Code-Review';
          permissionSelect.dispatchEvent(
            new CustomEvent('change', {
              composed: true,
              bubbles: true,
            })
          );
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            1
          );
          queryAndAssert<GrButton>(element, '#addBtn').click();
          await element.updateComplete;

          // The permission is added to both the permissions array and also
          // the section's permission object.
          assert.equal(element.permissions!.length, 2);
          let permission;

          permission = {
            id: 'label-Code-Review' as GitRef,
            value: {
              added: true,
              label: 'Code-Review',
              rules: {},
            },
          };
          assert.equal(element.permissions!.length, 2);
          assert.deepEqual(element.permissions![1], permission);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            2
          );
          assert.deepEqual(
            element.section!.value.permissions['label-Code-Review'],
            permission.value
          );

          permissionSelect = queryAndAssert<HTMLSelectElement>(
            element,
            '#permissionSelect'
          );
          permissionSelect.value = 'abandon';
          permissionSelect.dispatchEvent(
            new CustomEvent('change', {
              composed: true,
              bubbles: true,
            })
          );
          await element.updateComplete;
          queryAndAssert<GrButton>(element, '#addBtn').click();
          await element.updateComplete;

          permission = {
            id: 'abandon' as GitRef,
            value: {
              added: true,
              rules: {},
            },
          };

          assert.equal(element.permissions!.length, 3);
          assert.deepEqual(element.permissions![2], permission);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            3
          );
          assert.deepEqual(
            element.section!.value.permissions['abandon'],
            permission.value
          );

          // Unsaved changes are discarded when editing is cancelled.
          element.editing = false;
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          assert.equal(
            Object.keys(element.section!.value.permissions).length,
            1
          );
        });

        test('edit section reference', async () => {
          element.canUpload = true;
          element.ownerOf = [];
          element.section = {
            id: 'refs/for/bar' as GitRef,
            value: {permissions: {}},
          };
          await element.updateComplete;
          assert.isFalse(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          element.editing = true;
          await element.updateComplete;
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editing')
          );
          assert.isFalse(element.editingRef);
          queryAndAssert<GrButton>(element, '#editBtn').click();
          element.editRefInput().value = 'new/ref';
          element
            .editRefInput()
            .dispatchEvent(new Event('input', {bubbles: true, composed: true}));
          await element.updateComplete;
          assert.equal(element.section.id, 'new/ref');
          assert.isTrue(element.editingRef);
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('editingRef')
          );
          element.editing = false;
          await element.updateComplete;
          assert.isFalse(element.editingRef);
          assert.equal(element.section.id, 'refs/for/bar');
        });

        test('legacyHandleValueChange', async () => {
          // For an existing section.
          const modifiedHandler = sinon.stub();
          element.section = {
            id: 'refs/for/bar' as GitRef,
            value: {permissions: {}},
          };
          await element.updateComplete;
          assert.notOk(element.section.value.updatedId);
          element.section.id = 'refs/for/baz' as GitRef;
          await element.updateComplete;
          element.addEventListener('access-modified', modifiedHandler);
          assert.isNotOk(element.section.value.modified);
          element.legacyHandleValueChange();
          assert.equal(element.section.value.updatedId, 'refs/for/baz');
          assert.isTrue(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 1);
          element.section.id = 'refs/for/bar' as GitRef;
          await element.updateComplete;
          element.legacyHandleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 2);

          // For a new section.
          element.section.value.added = true;
          await element.updateComplete;
          element.legacyHandleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 2);
          element.section.id = 'refs/for/bar' as GitRef;
          await element.updateComplete;
          element.legacyHandleValueChange();
          assert.isFalse(element.section.value.modified);
          assert.equal(modifiedHandler.callCount, 2);
        });

        test('remove section', async () => {
          element.editing = true;
          element.canUpload = true;
          element.ownerOf = [];
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);
          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(element.deleted);
          assert.isTrue(element.section!.value.deleted);
          assert.isTrue(
            queryAndAssert<HTMLFieldSetElement>(
              element,
              '#section'
            ).classList.contains('deleted')
          );
          assert.isTrue(element.section!.value.deleted);

          queryAndAssert<GrButton>(element, '#undoRemoveBtn').click();
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);

          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(element.deleted);
          assert.isTrue(element.section!.value.deleted);
          element.editing = false;
          await element.updateComplete;
          assert.isFalse(element.deleted);
          assert.isNotOk(element.section!.value.deleted);
        });

        test('removing an added permission', async () => {
          element.editing = true;
          await element.updateComplete;
          assert.equal(element.permissions!.length, 1);
          element.shadowRoot!.querySelector('gr-permission')!.dispatchEvent(
            new CustomEvent('added-permission-removed', {
              composed: true,
              bubbles: true,
            })
          );
          await element.updateComplete;
          assert.equal(element.permissions!.length, 0);
        });

        test('remove an added section', async () => {
          const removeStub = sinon.stub();
          element.addEventListener('added-section-removed', removeStub);
          element.editing = true;
          element.section!.value.added = true;
          await element.updateComplete;
          queryAndAssert<GrButton>(element, '#deleteBtn').click();
          await element.updateComplete;
          assert.isTrue(removeStub.called);
        });
      });
    });
  });
});
