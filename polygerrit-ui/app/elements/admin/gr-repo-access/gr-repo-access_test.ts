/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {MdOutlinedButton} from '@material/web/button/outlined-button';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-access';
import {GrRepoAccess} from './gr-repo-access';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {toSortedPermissionsArray} from '../../../utils/access-util';
import {
  addListenerForTest,
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {
  ChangeInfo,
  GitRef,
  GroupId,
  GroupName,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {PermissionAction, RepoState} from '../../../constants/constants';
import {AutocompleteCommitEvent, PageErrorEvent} from '../../../types/events';
import {GrButton} from '../../shared/gr-button/gr-button';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {GrAccessSection} from '../gr-access-section/gr-access-section';
import {GrPermission} from '../gr-permission/gr-permission';
import {createChange} from '../../../test/test-data-generators';
import {assert, fixture, html} from '@open-wc/testing';
import {testResolver} from '../../../test/common-test-setup';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {MdMenu} from '@material/web/menu/menu';
import {setViewport} from '@web/test-runner-commands';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo-access tests', () => {
  let element: GrRepoAccess;

  let repoStub: sinon.SinonStub;
  let previousViewport: {width: number; height: number};

  function button(id: string) {
    return queryAndAssert<GrButton>(element, id);
  }

  async function clickButton(id: string) {
    const control = button(id);
    await control.updateComplete;
    control.click();
    await element.updateComplete;
    await Promise.all(
      referenceEditors().map(section => section.updateComplete)
    );
  }

  function normalizedText(el: Element) {
    return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  async function filterAccess(value: string) {
    const field = queryAndAssert<MdOutlinedTextField>(element, '#accessFilter');
    field.value = value;
    field.dispatchEvent(new Event('input', {bubbles: true, composed: true}));
    await element.updateComplete;
  }

  function referenceEditors() {
    return Array.from(queryAll<GrAccessSection>(element, 'gr-access-section'));
  }

  function visibleReferences() {
    return referenceEditors().filter(section => !section.hidden);
  }

  async function notifyModified() {
    element.dispatchEvent(
      new CustomEvent('access-modified', {
        bubbles: true,
        composed: true,
      })
    );
    await element.updateComplete;
  }

  const accessRes = {
    revision: '1234567890123456789012345678901234567890',
    local: {
      'refs/*': {
        permissions: {
          owner: {
            rules: {
              234: {action: PermissionAction.ALLOW},
              123: {action: PermissionAction.DENY},
            },
          },
          read: {
            rules: {
              234: {action: PermissionAction.ALLOW},
            },
          },
        },
      },
    },
    groups: {
      Administrators: {
        id: 'Administrators' as GroupId,
        name: 'Administrators' as GroupName,
      },
      Maintainers: {
        id: 'Maintainers' as GroupId,
        name: 'Maintainers' as GroupName,
      },
    },
    config_web_links: [
      {
        name: 'gitiles',
        target: '_blank',
        url: 'https://my/site/+log/123/project.config',
      },
    ],
    can_upload: true,
  };
  const accessRes2 = {
    local: {
      GLOBAL_CAPABILITIES: {
        permissions: {
          accessDatabase: {
            rules: {
              group1: {
                action: PermissionAction.ALLOW,
              },
            },
          },
        },
      },
    },
  };
  const repoRes = {
    id: '' as UrlEncodedRepoName,
    labels: {
      'Code-Review': {
        values: {
          '0': 'No score',
          '-1': 'I would prefer this is not submitted as is',
          '-2': 'This shall not be submitted',
          '+1': 'Looks good to me, but someone else must approve',
          '+2': 'Looks good to me, approved',
        },
        default_value: 0,
      },
    },
  };
  const capabilitiesRes = {
    accessDatabase: {
      id: 'accessDatabase',
      name: 'Access Database',
    },
    createAccount: {
      id: 'createAccount',
      name: 'Create Account',
    },
  };

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      previousViewport = {width: window.innerWidth, height: window.innerHeight};
      await setViewport({width: 1280, height: 800});
      element = await fixture<GrRepoAccess>(html`
        <gr-repo-access></gr-repo-access>
      `);
      stubRestApi('getAccount').returns(Promise.resolve(undefined));
      repoStub = stubRestApi('getRepo').returns(Promise.resolve(repoRes));
      element.loading = false;
      element.ownerOf = [];
      element.canUpload = false;
      await element.updateComplete;
      await waitUntil(() => element.hasAttribute('desktop-layout'));
      await element.updateComplete;
      await Promise.all(
        Array.from(
          queryAll<GrButton>(element, 'gr-button'),
          b => b.updateComplete
        )
      );
      await queryAndAssert<MdOutlinedTextField>(element, '#accessFilter')
        .updateComplete;
      await queryAndAssert<MdMenu>(element, '#jumpReferenceMenu')
        .updateComplete;
    });

    teardown(async () => {
      await setViewport(previousViewport);
    });

    test('render', () => {
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
        <div class="main">
          <header class="accessHeader">
            <div class="pageHeading">
              <gr-icon icon="security" aria-hidden="true"></gr-icon>
              <h1>Repository Access</h1>
              <p>Manage repository permissions and access rules.</p>
            </div>
            <slot class="sharedHeading" name="admin-heading"></slot>
            <div class="topLevelButtons">
              <gr-button id="editBtn" class="" primary="" hidden="" aria-disabled="false" role="button" tabindex="0">
                <span class="buttonContent">
                  <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                  <span>Edit</span>
                </span>
              </gr-button>
              <gr-button id="discardBtn" class="secondary" flatten="" hidden="" disabled="" aria-disabled="true" role="button" tabindex="-1">
                <span class="buttonContent">
                  <gr-icon icon="undo" aria-hidden="true"></gr-icon>
                  <span>Discard</span>
                </span>
              </gr-button>
              <gr-button id="saveReviewBtn" class="secondary" flatten="" hidden="" disabled="" aria-disabled="true" role="button" tabindex="-1">
                <span class="buttonContent">
                  <gr-icon icon="description" aria-hidden="true"></gr-icon>
                  <span>Save for Review</span>
                </span>
              </gr-button>
              <gr-button id="saveBtn" primary="" hidden="" disabled="" aria-disabled="true" role="button" tabindex="-1">
                <span class="buttonContent">
                  <gr-icon icon="save" aria-hidden="true"></gr-icon>
                  <span>Save</span>
                </span>
              </gr-button>
            </div>
          </header>
          <div class="adminTabs">
            <slot name="admin-tabs"></slot>
          </div>
          <div id="loading" role="status" hidden="">Loading...</div>
          <div id="loadedContent">
            <section class="inheritanceCard" aria-labelledby="inheritanceHeading">
              <h2 id="inheritanceHeading">
                <gr-icon icon="account_tree" aria-hidden="true"></gr-icon>
                <span>Inheritance</span>
              </h2>
              <div id="inheritsFrom">
                <span class="rightsText">Parent repository</span>
                <div class="parentRepoLink" hidden="">
                  <a id="inheritFromName" hidden="" href="" rel="noopener">
                    <gr-icon icon="folder" aria-hidden="true"></gr-icon>
                    <span></span>
                  </a>
                </div>
                <p class="fieldHelp">No parent repository.</p>
                <gr-autocomplete id="editInheritFromInput" hidden="" placeholder="Parent repository"></gr-autocomplete>
                <p class="fieldHelp" hidden="">
                  This repository inherits access rules from its parent
                repository.
                </p>
              </div>
            </section>
            <section class="accessControls" aria-label="Access rule navigation">
              <div class="filterRow">
                <md-outlined-text-field id="accessFilter" data-aria-label="Filter access references, permissions or groups" placeholder="Filter access rules" autocomplete="" inputmode="" type="text">
                  <gr-icon icon="search" slot="leading-icon" aria-hidden="true"></gr-icon>
                </md-outlined-text-field>
                <div class="jumpReferenceControl">
                  <md-outlined-button id="jumpReference" value="" data-aria-label="Jump to reference" data-aria-haspopup="menu" data-aria-controls="jumpReferenceMenu" data-aria-expanded="false" disabled="">
                    <span class="jumpReferenceContent">
                      <gr-icon icon="alt_route" aria-hidden="true"></gr-icon>
                      <span>Jump to reference</span>
                      <gr-icon icon="arrow_drop_down" aria-hidden="true"></gr-icon>
                    </span>
                  </md-outlined-button>
                  <md-menu id="jumpReferenceMenu" anchor="jumpReference" positioning="popover" anchor-corner="end-end" menu-corner="start-end" aria-hidden="true" aria-label="Jump to reference"></md-menu>
                </div>
              </div>
              <div class="referenceTools">
                <span class="accessCount" role="status">
                  0 references ·
          0 permissions · 0 rules
                </span>
                <div class="expandActions">
                  <gr-button flatten="" class="secondary" disabled="" aria-disabled="true" role="button" tabindex="-1">Expand all</gr-button>
                  <gr-button flatten="" class="secondary" disabled="" aria-disabled="true" role="button" tabindex="-1">Collapse all</gr-button>
                </div>
              </div>
            </section>
            <div class="referenceList"></div>
            <div class="emptyState" role="status">No local access rules.</div>
            <div class="referenceContainer" hidden="">
              <gr-button id="addReferenceBtn" class="secondary" flatten="" aria-disabled="false" role="button" tabindex="0">
                <span class="buttonContent">
                  <gr-icon icon="add" aria-hidden="true"></gr-icon>
                  <span>Add Reference</span>
                </span>
              </gr-button>
            </div>
          </div>
        </div>
      `,
        {
          ignoreAttributes: [
            {
              tags: ['md-outlined-button'],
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

    test('_repoChanged called when repo name changes', async () => {
      const repoChangedStub = sinon.stub(element, '_repoChanged');
      element.repo = 'New Repo' as RepoName;
      await element.updateComplete;
      assert.isTrue(repoChangedStub.called);
    });

    test('_repoChanged', async () => {
      const accessStub = stubRestApi('getRepoAccessRights');

      accessStub
        .withArgs('New Repo')
        .returns(Promise.resolve(JSON.parse(JSON.stringify(accessRes))));
      accessStub
        .withArgs('Another New Repo')
        .returns(Promise.resolve(JSON.parse(JSON.stringify(accessRes2))));
      const capabilitiesStub = stubRestApi('getCapabilities');
      capabilitiesStub.returns(Promise.resolve(capabilitiesRes));

      await element._repoChanged('New Repo' as RepoName);
      assert.isTrue(accessStub.called);
      assert.isTrue(capabilitiesStub.called);
      assert.isTrue(repoStub.called);
      assert.isNotOk(element.inheritsFrom);
      assert.deepEqual(element.local, accessRes.local);
      assert.deepEqual(
        element.sections,
        toSortedPermissionsArray(accessRes.local)
      );
      assert.deepEqual(element.labels, repoRes.labels);
      await element.updateComplete;
      const history = queryAndAssert<HTMLElement>(element, '.weblinks');
      assert.equal(getComputedStyle(history).display, 'grid');
      assert.include(normalizedText(history), 'Access history');
      const link = queryAndAssert<HTMLElement & {href: string}>(
        element,
        '.historyChip'
      );
      assert.equal(
        link.getAttribute('href'),
        accessRes.config_web_links[0].url
      );
      assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
      assert.equal(link.getAttribute('target'), '_blank');

      await element._repoChanged('Another New Repo' as RepoName);
      assert.deepEqual(
        element.sections,
        toSortedPermissionsArray(accessRes2.local)
      );
      await element.updateComplete;
      assert.lengthOf(queryAll(element, '.weblinks'), 0);
    });

    test('validates access history URLs and preserves anchor protection', async () => {
      stubRestApi('getRepoAccessRights').resolves({
        ...JSON.parse(JSON.stringify(accessRes)),
        config_web_links: [
          {name: 'Unsafe', url: 'javascript:void(0)'},
          {name: 'Blank', url: '   '},
          {name: 'History', url: '  /plugins/browser/history  '},
        ],
      });
      await element._repoChanged('New Repo' as RepoName);
      await element.updateComplete;
      const links = queryAll<HTMLAnchorElement>(element, '.historyChip');
      assert.lengthOf(links, 1);
      assert.equal(links[0].getAttribute('href'), '/plugins/browser/history');
      assert.equal(links[0].getAttribute('target'), '_blank');
      assert.equal(links[0].getAttribute('rel'), 'noopener noreferrer');
    });

    test('does not render access history when all URLs are invalid', async () => {
      stubRestApi('getRepoAccessRights').resolves({
        ...JSON.parse(JSON.stringify(accessRes)),
        config_web_links: [
          {name: 'Unsafe', url: 'javascript:void(0)'},
          {name: 'Blank', url: '   '},
          {name: 'Malformed', url: 'https://['},
          {name: '', url: 'https://example.com/history'},
        ],
      });
      await element._repoChanged('New Repo' as RepoName);
      await element.updateComplete;
      assert.notExists(query(element, '.historyLinks'));
      assert.notExists(query(element, '.weblinks'));
    });

    test('read-only repository without rules allows authorized access editing', async () => {
      stubRestApi('getRepoAccessRights').callsFake(() =>
        Promise.resolve({
          ...JSON.parse(JSON.stringify(accessRes)),
          local: {'refs/*': {permissions: {read: {rules: {}}}}},
          owner_of: ['refs/*' as GitRef],
        })
      );
      stubRestApi('getCapabilities').resolves(capabilitiesRes);
      repoStub.resolves({...repoRes, state: RepoState.READ_ONLY});
      element.repo = 'read-only-repo' as RepoName;
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;

      assert.isFalse(button('#editBtn').hidden);
      await clickButton('#editBtn');
      assert.isTrue(element.editing);
      assert.isFalse(button('#saveBtn').hidden);
      assert.isFalse(button('#saveReviewBtn').hidden);
      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '.referenceContainer').hidden
      );
      await clickButton('#addReferenceBtn');
      assert.isDefined(element.local!['refs/for/*']);
      assert.isTrue(element.modified);
    });

    test('read-only repository with existing rules allows editing and saving', async () => {
      stubRestApi('getRepoAccessRights').callsFake(() =>
        Promise.resolve({
          ...JSON.parse(JSON.stringify(accessRes)),
          owner_of: ['refs/*' as GitRef],
        })
      );
      stubRestApi('getCapabilities').resolves(capabilitiesRes);
      repoStub.resolves({...repoRes, state: RepoState.READ_ONLY});
      const saveStub = stubRestApi('setRepoAccessRights').resolves({
        status: 200,
      } as Response);
      const reviewStub = stubRestApi('setRepoAccessRightsForReview').resolves(
        undefined
      );
      element.repo = 'read-only-repo' as RepoName;
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;

      assert.isFalse(button('#editBtn').hidden);
      await clickButton('#editBtn');
      assert.isTrue(element.editing);
      assert.isFalse(button('#saveBtn').hidden);
      assert.isFalse(button('#saveReviewBtn').hidden);

      assert.isFalse(
        queryAndAssert<HTMLElement>(element, '.referenceContainer').hidden
      );
      assert.isFalse(element.modified);

      // Removing all existing rules must not prevent saving the removal.
      for (const permission of Object.values(
        element.local!['refs/*'].permissions
      )) {
        permission.rules = {};
        permission.deleted = true;
      }
      await notifyModified();
      assert.isTrue(element.modified);
      await element.handleSaveForReview(new Event('click'));
      assert.isTrue(reviewStub.calledOnce);
      await element.handleSave(new Event('click'));
      assert.isTrue(saveStub.calledOnce);
    });

    test('read-only repository with rules still requires editing privileges', async () => {
      stubRestApi('getRepoAccessRights').resolves({
        ...accessRes,
        can_upload: false,
        owner_of: [],
      });
      stubRestApi('getCapabilities').resolves(capabilitiesRes);
      repoStub.resolves({...repoRes, state: RepoState.READ_ONLY});
      element.repo = 'read-only-repo' as RepoName;
      await element.updateComplete;
      await waitUntil(() => !element.loading);
      await element.updateComplete;
      assert.isTrue(button('#editBtn').hidden);
    });

    test('_repoChanged when repo changes to undefined returns', async () => {
      const capabilitiesRes = {
        accessDatabase: {
          id: 'accessDatabase',
          name: 'Access Database',
        },
      };
      const accessStub = stubRestApi('getRepoAccessRights').returns(
        Promise.resolve(JSON.parse(JSON.stringify(accessRes2)))
      );
      const capabilitiesStub = stubRestApi('getCapabilities').returns(
        Promise.resolve(capabilitiesRes)
      );

      await element._repoChanged();
      assert.isFalse(accessStub.called);
      assert.isFalse(capabilitiesStub.called);
      assert.isFalse(repoStub.called);
    });

    test('computeParentHref', () => {
      assert.equal(element.computeParentHref(), '');
      element.inheritsFrom = {
        id: 'test-repo' as UrlEncodedRepoName,
        name: 'test-repo' as RepoName,
      };
      assert.equal(
        element.computeParentHref(),
        '/admin/repos/test-repo,access'
      );
    });

    test('computeMainClass', () => {
      element.ownerOf = ['refs/*'] as GitRef[];
      element.editing = false;
      element.canUpload = false;
      assert.equal(element.computeMainClass(), 'admin');
      element.editing = true;
      assert.equal(element.computeMainClass(), 'admin editing');
      element.ownerOf = [];
      element.editing = false;
      assert.equal(element.computeMainClass(), '');
      element.editing = true;
      assert.equal(element.computeMainClass(), 'editing');
    });

    test('inherit section', async () => {
      element.local = {};
      await element.updateComplete;
      const parentLink = () =>
        queryAndAssert<HTMLAnchorElement>(element, '#inheritFromName');
      const autocomplete = () =>
        queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput');
      assert.isTrue(parentLink().hidden);
      assert.isTrue(autocomplete().hidden);
      assert.include(
        normalizedText(queryAndAssert(element, '#inheritsFrom')),
        'No parent repository.'
      );

      element.inheritsFrom = {
        id: 'another-repo' as UrlEncodedRepoName,
        name: 'another-repo' as RepoName,
      };
      await element.updateComplete;
      assert.isFalse(parentLink().hidden);
      assert.equal(
        parentLink().getAttribute('href'),
        '/admin/repos/another-repo,access'
      );
      assert.isTrue(autocomplete().hidden);

      element.editing = true;
      await element.updateComplete;
      assert.isTrue(parentLink().hidden);
      assert.isFalse(autocomplete().hidden);
      assert.equal(autocomplete().verticalOffset, 37);
    });

    test('handleUpdateInheritFrom', async () => {
      element.inheritFromFilter = 'foo bar baz' as RepoName;
      await element.updateComplete;
      element.handleUpdateInheritFrom({
        detail: {value: 'abc+123'},
      } as CustomEvent);
      await element.updateComplete;
      assert.isOk(element.inheritsFrom);
      assert.equal(element.inheritsFrom.id, 'abc+123');
      assert.equal(element.inheritsFrom.name, 'foo bar baz' as RepoName);
    });

    test('fires page-error', async () => {
      const response = {status: 404} as Response;

      stubRestApi('getRepoAccessRights').callsFake((_repoName, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });

      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        promise.resolve();
      });

      element.repo = 'test' as RepoName;
      await promise;
    });

    suite('with defined sections', () => {
      const testEditSaveCancelBtns = async (
        shouldShowSave: boolean,
        shouldShowSaveReview: boolean
      ) => {
        assert.isTrue(button('#saveBtn').hidden);
        assert.isTrue(button('#saveReviewBtn').hidden);
        assert.isTrue(button('#discardBtn').hidden);
        assert.isFalse(button('#editBtn').hidden);
        assert.equal(normalizedText(button('#editBtn')), 'Edit');
        assert.isTrue(
          queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
            .hidden
        );

        await clickButton('#editBtn');
        assert.isTrue(element.editing);
        assert.equal(normalizedText(button('#editBtn')), 'Cancel');
        assert.equal(button('#saveBtn').hidden, !shouldShowSave);
        assert.equal(button('#saveReviewBtn').hidden, !shouldShowSaveReview);
        assert.isTrue(button('#saveBtn').disabled);
        assert.isTrue(button('#saveReviewBtn').disabled);
        assert.isFalse(button('#discardBtn').hidden);
        assert.isTrue(button('#discardBtn').disabled);
        assert.isFalse(
          queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
            .hidden
        );

        // A notification without a change must not enable saving.
        await notifyModified();
        assert.isFalse(element.modified);
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        await notifyModified();
        assert.isTrue(element.modified);
        if (shouldShowSave) assert.isFalse(button('#saveBtn').disabled);
        if (shouldShowSaveReview)
          assert.isFalse(button('#saveReviewBtn').disabled);
        assert.isFalse(button('#discardBtn').disabled);

        delete element.local!['refs/*'].permissions.owner.rules[123].modified;
        await notifyModified();
        assert.isFalse(element.modified);
        assert.isTrue(button('#saveBtn').disabled);
        assert.isTrue(button('#saveReviewBtn').disabled);
        assert.isTrue(button('#discardBtn').disabled);
      };

      setup(async () => {
        // Create deep copies of these objects so the originals are not modified
        // by any tests.
        element.local = JSON.parse(JSON.stringify(accessRes.local));
        element.ownerOf = [];
        element.sections = toSortedPermissionsArray(element.local);
        element.groups = JSON.parse(JSON.stringify(accessRes.groups));
        element.capabilities = JSON.parse(JSON.stringify(capabilitiesRes));
        element.labels = JSON.parse(JSON.stringify(repoRes.labels));
        element.disableSaveWithoutReview = false;
        element.modified = false;
        await element.updateComplete;
      });

      test('removing an added section', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        await clickButton('#addReferenceBtn');
        assert.lengthOf(element.sections!, 2);
        assert.isTrue(element.modified);
        referenceEditors()[1].dispatchEvent(
          new CustomEvent('added-section-removed', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.lengthOf(element.sections!, 1);
        assert.notProperty(element.local!, 'refs/for/*');
        assert.isFalse(element.modified);
      });

      test('removing a renamed added reference clears its original map key', async () => {
        element.canUpload = true;
        element.editing = true;
        await element.updateComplete;
        await clickButton('#addReferenceBtn');
        const added = element.sections![1];
        added.id = 'refs/heads/new' as GitRef;
        added.value.updatedId = 'refs/heads/new';
        element.handleAddedSectionRemoved(1);
        await element.updateComplete;
        assert.notProperty(element.local!, 'refs/for/*');
        assert.lengthOf(element.sections!, 1);
        assert.isFalse(element.modified);
      });

      test('button visibility for non ref owner', async () => {
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#saveReviewBtn'))
            .display,
          'none'
        );
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
            .display,
          'none'
        );
      });

      test('button visibility for non ref owner with upload privilege', async () => {
        element.canUpload = true;
        await element.updateComplete;
        await testEditSaveCancelBtns(false, true);
      });

      test('button visibility for ref owner', async () => {
        element.ownerOf = ['refs/for/*'] as GitRef[];
        await element.updateComplete;
        await testEditSaveCancelBtns(true, false);
      });

      test('button visibility for ref owner and upload', async () => {
        element.ownerOf = ['refs/for/*'] as GitRef[];
        element.canUpload = true;
        await element.updateComplete;
        await testEditSaveCancelBtns(true, true);
      });

      test('_handleAccessModified called with event fired', async () => {
        const handleAccessModifiedSpy = sinon.spy(
          element,
          '_handleAccessModified'
        );
        element.dispatchEvent(
          new CustomEvent('access-modified', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.isTrue(handleAccessModifiedSpy.called);
      });

      test('_handleAccessModified called when parent changes', async () => {
        element.originalInheritsFrom = {
          id: 'old-parent' as UrlEncodedRepoName,
          name: 'old-parent' as RepoName,
        };
        element.inheritsFrom = {...element.originalInheritsFrom};
        element.inheritFromFilter = element.inheritsFrom.name;
        element.editing = true;
        await element.updateComplete;
        const spy = sinon.spy(element, '_handleAccessModified');
        const autocomplete = queryAndAssert<GrAutocomplete>(
          element,
          '#editInheritFromInput'
        );
        autocomplete.text = 'new-parent';
        await autocomplete.updateComplete;
        autocomplete.dispatchEvent(
          new CustomEvent('text-changed', {detail: {value: 'new-parent'}})
        );
        await element.updateComplete;
        assert.isFalse(element.modified);
        assert.equal(element.inheritsFrom?.id, 'old-parent');
        autocomplete.dispatchEvent(
          new CustomEvent('commit', {detail: {value: 'new-parent'}})
        );
        await element.updateComplete;
        assert.isTrue(spy.called);
        assert.isTrue(element.modified);
        assert.deepEqual(element.computeAddAndRemove(), {
          add: {},
          remove: {},
          parent: 'new-parent',
        });
      });

      test('handleSaveForReview', async () => {
        const saveStub = stubRestApi('setRepoAccessRightsForReview');
        sinon.stub(element, 'computeAddAndRemove').returns({
          add: {},
          remove: {},
        });
        await element.handleSaveForReview(new Event('test'));
        await element.updateComplete;
        assert.isFalse(saveStub.called);
      });

      test('recursivelyRemoveDeleted', () => {
        const obj = {
          'refs/*': {
            permissions: {
              owner: {
                rules: {
                  234: {action: 'ALLOW'},
                  123: {action: 'DENY', deleted: true},
                },
              },
              read: {
                deleted: true,
                rules: {
                  234: {action: 'ALLOW'},
                },
              },
            },
          },
        };
        const expectedResult = {
          'refs/*': {
            permissions: {
              owner: {
                rules: {
                  234: {action: 'ALLOW'},
                },
              },
            },
          },
        };
        element.recursivelyRemoveDeleted(obj);
        assert.deepEqual(obj, expectedResult);
      });

      test('recursivelyUpdateAddRemoveObj on new added section', () => {
        const obj = {
          'refs/for/*': {
            permissions: {
              'label-Code-Review': {
                rules: {
                  e798fed07afbc9173a587f876ef8760c78d240c1: {
                    min: -2,
                    max: 2,
                    action: 'ALLOW',
                    added: true,
                  },
                },
                added: true,
                label: 'Code-Review',
              },
              'labelAs-Code-Review': {
                rules: {
                  'ldap:gerritcodereview-eng': {
                    min: -2,
                    max: 2,
                    action: 'ALLOW',
                    added: true,
                    deleted: true,
                  },
                },
                added: true,
                label: 'Code-Review',
              },
            },
            added: true,
          },
        };

        const expectedResult = {
          add: {
            'refs/for/*': {
              permissions: {
                'label-Code-Review': {
                  rules: {
                    e798fed07afbc9173a587f876ef8760c78d240c1: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  added: true,
                  label: 'Code-Review',
                },
                'labelAs-Code-Review': {
                  rules: {},
                  added: true,
                  label: 'Code-Review',
                },
              },
              added: true,
            },
          },
          remove: {},
        };
        const updateObj = {add: {}, remove: {}};
        element.recursivelyUpdateAddRemoveObj(obj, updateObj);
        assert.deepEqual(updateObj, expectedResult);
      });

      test('handleSaveForReview with no changes', () => {
        assert.deepEqual(element.computeAddAndRemove(), {add: {}, remove: {}});
      });

      test('handleSaveForReview parent change', async () => {
        element.inheritsFrom = {
          id: 'test-project' as UrlEncodedRepoName,
        };
        element.originalInheritsFrom = {
          id: 'test-project-original' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), {
          parent: 'test-project',
          add: {},
          remove: {},
        });
      });

      test('handleSaveForReview new parent with spaces', async () => {
        element.inheritsFrom = {
          id: 'spaces+in+project+name' as UrlEncodedRepoName,
        };
        element.originalInheritsFrom = {
          id: 'old-project' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), {
          parent: 'spaces in project name',
          add: {},
          remove: {},
        });
      });

      test('handleSaveForReview rules', async () => {
        // Delete a rule.
        element.local!['refs/*'].permissions.owner.rules[123].deleted = true;
        await element.updateComplete;
        let expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Undo deleting a rule.
        delete element.local!['refs/*'].permissions.owner.rules[123].deleted;

        // Modify a rule.
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove permissions', async () => {
        // Add a new rule to a permission.
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                },
              },
            },
          },
          remove: {},
        };
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAndAssert<GrPermission>(
          grAccessSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Remove the added rule.
        delete element.local!['refs/*'].permissions.owner.rules.Maintainers;

        // Delete a permission.
        element.local!['refs/*'].permissions.owner.deleted = true;
        await element.updateComplete;

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Undo delete permission.
        delete element.local!['refs/*'].permissions.owner.deleted;

        // Modify a permission.
        element.local!['refs/*'].permissions.owner.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    123: {action: 'DENY'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove sections', async () => {
        // Add a new permission to a section
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {},
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        ).handleAddPermission();
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a new rule to the new permission.
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAll<GrPermission>(
          grAccessSection,
          'gr-permission'
        )[2].handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify a section reference.
        element.local!['refs/*'].updatedId = 'refs/for/bar';
        element.local!['refs/*'].modified = true;
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/bar': {
              modified: true,
              updatedId: 'refs/for/bar',
              permissions: {
                owner: {
                  rules: {
                    234: {action: 'ALLOW'},
                    123: {action: 'DENY'},
                  },
                },
                read: {
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Delete a section.
        element.local!['refs/*'].deleted = true;
        await element.updateComplete;
        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('add and remove and re-add ref', async () => {
        // refs/for/* is added
        await clickButton('#addReferenceBtn');

        // refs/for/* is removed
        element.handleAddedSectionRemoved(1);
        await element.updateComplete;

        // refs/for/* is re-added without extra starts
        await clickButton('#addReferenceBtn');

        assert.equal(element.sections![1].id, 'refs/for/*');
      });

      test('computeAddAndRemove new section', async () => {
        // Add a new permission to a section
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {},
            },
          },
          remove: {},
        };
        await clickButton('#addReferenceBtn');
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {},
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        const newSection = queryAll<GrAccessSection>(
          element,
          'gr-access-section'
        )[1];
        newSection.handleAddPermission();
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add rule to the new permission.
        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };

        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify a the reference from the default value.
        element.local!['refs/for/*'].updatedId = 'refs/for/new';
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove combinations', async () => {
        // Modify rule and delete permission that it is inside of.
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        element.local!['refs/*'].permissions.owner.deleted = true;
        await element.updateComplete;
        let expectedInput = {};

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
        // Delete rule and delete permission that it is inside of.
        element.local!['refs/*'].permissions.owner.rules[123].modified = false;
        element.local!['refs/*'].permissions.owner.rules[123].deleted = true;
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Also modify a different rule inside of another permission.
        element.local!['refs/*'].permissions.read.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
        // Modify both permissions with an exclusive bit. Owner is still
        // deleted.
        element.local!['refs/*'].permissions.owner.exclusive = true;
        element.local!['refs/*'].permissions.owner.modified = true;
        element.local!['refs/*'].permissions.read.exclusive = true;
        element.local!['refs/*'].permissions.read.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a rule to the existing permission;
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAll<GrPermission>(
          grAccessSection,
          'gr-permission'
        )[1].handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    Maintainers: {action: 'ALLOW', added: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Change one of the refs
        element.local!['refs/*'].updatedId = 'refs/for/bar';
        element.local!['refs/*'].modified = true;
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/bar': {
              modified: true,
              updatedId: 'refs/for/bar',
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    Maintainers: {action: 'ALLOW', added: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        element.local!['refs/*'].deleted = true;
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a new section.
        await clickButton('#addReferenceBtn');
        let newSection = queryAll<GrAccessSection>(
          element,
          'gr-access-section'
        )[1];
        newSection.handleAddPermission();
        await element.updateComplete;
        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        // Modify a the reference from the default value.
        element.local!['refs/for/*'].updatedId = 'refs/for/new';
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify newly added rule inside new ref.
        element.local!['refs/for/*'].permissions['label-Code-Review'].rules[
          'Maintainers'
        ].modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      modified: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a second new section.
        await clickButton('#addReferenceBtn');
        newSection = queryAll<GrAccessSection>(element, 'gr-access-section')[2];
        newSection.handleAddPermission();
        await element.updateComplete;
        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        // Modify a the reference from the default value.
        element.local!['refs/for/**'].updatedId = 'refs/for/new2';
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      modified: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
            'refs/for/new2': {
              added: true,
              updatedId: 'refs/for/new2',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('Unsaved added refs are discarded when edit cancelled', async () => {
        // Unsaved changes are discarded when editing is cancelled.
        element.ownerOf = ['refs/*'] as GitRef[];
        await element.updateComplete;
        await clickButton('#editBtn');
        await element.updateComplete;
        assert.equal(element.sections!.length, 1);
        assert.equal(Object.keys(element.local!).length, 1);
        await clickButton('#addReferenceBtn');
        assert.equal(element.sections!.length, 2);
        assert.equal(Object.keys(element.local!).length, 2);
        await clickButton('#editBtn');
        assert.equal(element.sections!.length, 1);
        assert.equal(Object.keys(element.local!).length, 1);
      });

      test('handleSave', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').callsFake(() =>
          Promise.resolve(
            JSON.parse(JSON.stringify({...accessRes, owner_of: ['refs/*']}))
          )
        );
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
        let resolver: (value: Response | PromiseLike<Response>) => void;
        const saveStub = stubRestApi('setRepoAccessRights').returns(
          new Promise(r => (resolver = r))
        );

        element.repo = 'test-repo' as RepoName;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        await clickButton('#editBtn');
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
        element.modified = true;
        await element.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          false
        );
        const savingButton = button('#saveBtn');
        await clickButton('#saveBtn');
        await savingButton.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute('loading'),
          true
        );
        resolver!({status: 200} as Response);
        await waitUntil(() => !savingButton.loading);
        await element.updateComplete;
        assert.isFalse(element.editing);
        assert.isFalse(element.modified);
        assert.isTrue(saveStub.called);
        assert.isTrue(setUrlStub.notCalled);
        const actualArgs: unknown[] = saveStub.lastCall.args;
        assert.deepEqual(actualArgs, ['test-repo', repoAccessInput]);
      });

      test('saveBtn remains disabled when require_change_for_config_update is set', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').returns(
          Promise.resolve(
            JSON.parse(
              JSON.stringify({
                ...accessRes,
                owner_of: ['refs/*'],
                require_change_for_config_update: true,
              })
            )
          )
        );

        element.repo = 'test-repo' as RepoName;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        await clickButton('#editBtn');
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
        element.modified = true;
        await element.updateComplete;
        assert.equal(element.disableSaveWithoutReview, true);
        assert.isFalse(button('#saveReviewBtn').hidden);
        assert.isFalse(button('#saveReviewBtn').disabled);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
      });

      test('handleSaveForReview', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').callsFake(() =>
          Promise.resolve(
            JSON.parse(JSON.stringify({...accessRes, owner_of: ['refs/*']}))
          )
        );
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
        let resolver: (value: ChangeInfo | PromiseLike<ChangeInfo>) => void;
        const saveForReviewStub = stubRestApi(
          'setRepoAccessRightsForReview'
        ).returns(new Promise(r => (resolver = r)));

        element.repo = 'test-repo' as RepoName;
        await element.updateComplete;
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        await clickButton('#editBtn');
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);

        element.modified = true;
        await element.updateComplete;
        const savingButton = button('#saveReviewBtn');
        await clickButton('#saveReviewBtn');
        await savingButton.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveReviewBtn').hasAttribute(
            'loading'
          ),
          true
        );
        resolver!(createChange());
        await waitUntil(() => !savingButton.loading);
        await element.updateComplete;
        const actualArgs: unknown[] = saveForReviewStub.lastCall.args;
        assert.deepEqual(actualArgs, ['test-repo', repoAccessInput]);
        assert.isFalse(element.modified);
        assert.isTrue(setUrlStub.called);
        assert.isTrue(
          setUrlStub.lastCall.args?.[0]?.includes(`${createChange()._number}`)
        );
      });
    });

    suite('reference navigation and editing', () => {
      setup(async () => {
        element.local = {
          ...structuredClone(accessRes.local),
          'refs/heads/main': {
            permissions: {
              read: {rules: {Maintainers: {action: PermissionAction.ALLOW}}},
            },
          },
          ...structuredClone(accessRes2.local),
        };
        element.groups = JSON.parse(JSON.stringify(accessRes.groups));
        element.capabilities = JSON.parse(JSON.stringify(capabilitiesRes));
        element.labels = JSON.parse(JSON.stringify(repoRes.labels));
        element.sections = toSortedPermissionsArray(element.local);
        element.ownerOf = ['refs/*'] as GitRef[];
        element.canUpload = true;
        element.disableSaveWithoutReview = false;
        await element.updateComplete;
        await Promise.all(
          referenceEditors().map(section => section.updateComplete)
        );
      });

      test('filters references by ref, permission, group and action', async () => {
        assert.lengthOf(visibleReferences(), 3);
        await filterAccess('  MAINTAINERS allow  ');
        assert.lengthOf(visibleReferences(), 1);
        assert.equal(visibleReferences()[0].section!.id, 'refs/heads/main');
        await filterAccess('global access database');
        assert.lengthOf(visibleReferences(), 1);
        assert.equal(visibleReferences()[0].section!.id, 'GLOBAL_CAPABILITIES');
        await filterAccess('refs/* deny');
        assert.lengthOf(visibleReferences(), 1);
        assert.equal(visibleReferences()[0].section!.id, 'refs/*');
        // Search hides cards instead of removing the editors or their rules.
        assert.lengthOf(referenceEditors(), 3);
        assert.lengthOf(
          Object.keys(visibleReferences()[0].section!.value.permissions),
          2
        );
      });

      test('shows a no-results message and clears the filter', async () => {
        await filterAccess('not-a-reference');
        assert.lengthOf(visibleReferences(), 0);
        assert.equal(
          normalizedText(queryAndAssert(element, '.emptyState')),
          'No matching references. Try a different filter.'
        );
        assert.isTrue(
          queryAndAssert<MdOutlinedButton>(element, '#jumpReference').disabled
        );
        const filter = queryAndAssert<MdOutlinedTextField>(
          element,
          '#accessFilter'
        );
        const clearButton = queryAndAssert<HTMLElement>(
          element,
          '#accessFilter md-icon-button[slot="trailing-icon"]'
        );
        assert.equal(clearButton.getAttribute('aria-label'), 'Clear filter');
        clearButton.click();
        await element.updateComplete;
        await filter.updateComplete;
        assert.notExists(
          query(element, '#accessFilter md-icon-button[slot="trailing-icon"]')
        );
        assert.equal(filter.value, '');
        assert.lengthOf(visibleReferences(), 3);
        assert.isFalse(
          queryAndAssert<MdOutlinedButton>(element, '#jumpReference').disabled
        );
      });

      test('collapses and expands visible references', async () => {
        const actions = () =>
          Array.from(queryAll<GrButton>(element, '.expandActions gr-button'));
        assert.isTrue(actions()[0].disabled);
        await actions()[1].updateComplete;
        actions()[1].click();
        await element.updateComplete;
        assert.isTrue(referenceEditors().every(section => section.collapsed));
        await filterAccess('refs/heads/main');
        assert.isFalse(visibleReferences()[0].collapsed);
        assert.isTrue(
          referenceEditors()
            .filter(s => s.hidden)
            .every(s => s.collapsed)
        );
        await filterAccess('');
        await actions()[0].updateComplete;
        actions()[0].click();
        await element.updateComplete;
        assert.isTrue(referenceEditors().every(section => !section.collapsed));
      });

      test('keeps matching references visible while editing until filter refresh', async () => {
        await filterAccess('refs/heads/main');
        await clickButton('#editBtn');
        const section = visibleReferences()[0];
        section.section!.id = 'refs/heads/renamed' as GitRef;
        element.requestUpdate();
        await element.updateComplete;
        assert.isFalse(section.hidden);
        await filterAccess('refs/heads/main');
        assert.isTrue(section.hidden);
        await filterAccess('refs/heads/renamed');
        assert.isFalse(section.hidden);
      });

      test('deleted references remain visible for undo and are excluded from counts', async () => {
        await filterAccess('no-match');
        await clickButton('#editBtn');
        element.local!['refs/*'].deleted = true;
        await notifyModified();
        assert.lengthOf(visibleReferences(), 1);
        assert.equal(visibleReferences()[0].section!.id, 'refs/*');
        assert.include(
          normalizedText(queryAndAssert(element, '.accessCount')),
          '2 references · 2 permissions · 2 rules'
        );
      });

      test('discard restores rules and parent without leaving edit mode', async () => {
        element.originalInheritsFrom = {
          id: 'original-parent' as UrlEncodedRepoName,
          name: 'original-parent' as RepoName,
        };
        element.inheritsFrom = {...element.originalInheritsFrom};
        const original = structuredClone(element.local!);
        await clickButton('#editBtn');
        const toolbar = queryAndAssert<HTMLElement>(element, '.editToolbar');
        assert.strictEqual(
          toolbar.parentElement,
          queryAndAssert(element, '#loadedContent')
        );
        assert.equal(
          queryAndAssert(toolbar, '.editStatus span').textContent?.trim(),
          'No unsaved changes'
        );
        element.local!['refs/*'].permissions.owner.rules[123].deleted = true;
        element.inheritFromFilter = 'new-parent' as RepoName;
        element.handleUpdateInheritFrom({
          detail: {value: 'new-parent'},
        } as CustomEvent);
        await notifyModified();
        assert.isTrue(element.modified);
        assert.equal(
          queryAndAssert(toolbar, '.editStatus span').textContent?.trim(),
          'Unsaved changes'
        );
        await clickButton('#discardBtn');
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => resolve())
        );
        assert.isTrue(element.editing);
        assert.isFalse(element.modified);
        assert.equal(
          queryAndAssert(toolbar, '.editStatus span').textContent?.trim(),
          'No unsaved changes'
        );
        assert.deepEqual(element.local, original);
        assert.deepEqual(element.inheritsFrom, element.originalInheritsFrom);
        assert.isTrue(button('#discardBtn').disabled);
        assert.deepEqual(element.computeAddAndRemove(), {add: {}, remove: {}});
      });

      test('cancel restores modified rules and exits editing', async () => {
        const original = structuredClone(element.local!);
        await clickButton('#editBtn');
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        await notifyModified();
        assert.isTrue(element.modified);
        await clickButton('#editBtn');
        assert.isFalse(element.editing);
        assert.isFalse(element.modified);
        assert.deepEqual(element.local, original);
      });

      suite('desktop reference index', () => {
        setup(async () => {
          // Set a real repository without replacing the local navigation fixture.
          sinon.stub(element, '_repoChanged').resolves();
          element.repo = 'test-repo' as RepoName;
          element.sidebarReferenceIndex = true;
          await element.updateComplete;
        });

        test('is closed initially and can be filtered and closed', async () => {
          const pane = queryAndAssert<HTMLElement>(
            element,
            '.referenceIndexPane'
          );
          assert.isTrue(pane.hidden);
          await clickButton('#referenceIndexToggle');
          assert.isTrue(element.referenceIndexOpen);
          assert.isFalse(pane.hidden);
          assert.lengthOf(queryAll(element, '.referenceIndexButton'), 3);
          const filter = queryAndAssert<MdOutlinedTextField>(
            element,
            '#referenceIndexFilter'
          );
          filter.value = 'GLOBAL capabilities';
          filter.dispatchEvent(new Event('input'));
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '.referenceIndexButton'), 1);
          assert.equal(
            normalizedText(queryAndAssert(element, '.referenceIndexTotal')),
            '1 / 3'
          );
          // The index filter is independent of the main access filter.
          assert.lengthOf(visibleReferences(), 3);
          pane.dispatchEvent(
            new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})
          );
          await element.updateComplete;
          assert.isFalse(element.referenceIndexOpen);
          assert.isTrue(pane.hidden);
        });

        test('jump reveals filtered references and scrolls to the target', async () => {
          await clickButton('#referenceIndexToggle');
          await filterAccess('refs/heads/main');
          const index = element.sections!.findIndex(s => s.id === 'refs/*');
          const target = referenceEditors()[index];
          const scroll = sinon.stub(target, 'scrollIntoView');
          const entry = {index, id: 'refs/*', permissions: 2, deleted: false};
          assert.isTrue(target.hidden);
          assert.isTrue(await element.jumpFromReferenceIndex(entry));
          await element.updateComplete;
          assert.isFalse(target.hidden);
          assert.isFalse(target.collapsed);
          assert.isTrue(scroll.calledOnce);
          assert.isTrue(target.hasAttribute('data-index-highlight'));
          assert.isTrue(await element.jumpFromReferenceIndex(entry));
          assert.isTrue(scroll.calledTwice);
          assert.isFalse(
            await element.jumpFromReferenceIndex({
              ...entry,
              id: 'stale-reference',
            })
          );
        });

        test('mobile keeps the jump selector instead of the desktop index', async () => {
          await setViewport({width: 360, height: 740});
          await waitUntil(() => !element.hasAttribute('desktop-layout'));
          await element.updateComplete;
          assert.lengthOf(queryAll(element, '#referenceIndexToggle'), 0);
          assert.isTrue(
            queryAndAssert<HTMLElement>(element, '.referenceIndexPane').hidden
          );
          assert.equal(
            normalizedText(queryAndAssert(element, '#jumpReference')),
            'Jump to'
          );
        });
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrRepoAccess;

    let repoStub: sinon.SinonStub;

    const accessRes = {
      local: {
        'refs/*': {
          permissions: {
            owner: {
              rules: {
                234: {action: PermissionAction.ALLOW},
                123: {action: PermissionAction.DENY},
              },
            },
            read: {
              rules: {
                234: {action: PermissionAction.ALLOW},
              },
            },
          },
        },
      },
      groups: {
        Administrators: {
          name: 'Administrators',
        },
        Maintainers: {
          name: 'Maintainers',
        },
      },
      config_web_links: [
        {
          name: 'gitiles',
          target: '_blank',
          url: 'https://my/site/+log/123/project.config',
        },
      ],
      can_upload: true,
    };
    const accessRes2 = {
      local: {
        GLOBAL_CAPABILITIES: {
          permissions: {
            accessDatabase: {
              rules: {
                group1: {
                  action: PermissionAction.ALLOW,
                },
              },
            },
          },
        },
      },
    };
    const repoRes = {
      id: '' as UrlEncodedRepoName,
      labels: {
        'Code-Review': {
          values: {
            '0': 'No score',
            '-1': 'I would prefer this is not submitted as is',
            '-2': 'This shall not be submitted',
            '+1': 'Looks good to me, but someone else must approve',
            '+2': 'Looks good to me, approved',
          },
          default_value: 0,
        },
      },
    };
    const capabilitiesRes = {
      accessDatabase: {
        id: 'accessDatabase',
        name: 'Access Database',
      },
      createAccount: {
        id: 'createAccount',
        name: 'Create Account',
      },
    };

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture<GrRepoAccess>(html`
        <gr-repo-access></gr-repo-access>
      `);
      stubRestApi('getAccount').returns(Promise.resolve(undefined));
      repoStub = stubRestApi('getRepo').returns(Promise.resolve(repoRes));
      element.loading = false;
      element.ownerOf = [];
      element.canUpload = false;
      await element.updateComplete;
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="main">
            <div id="loading">Loading...</div>
            <div id="loadedContent">
              <h3 class="heading-3" id="inheritsFrom">
                <span class="rightsText"> Rights Inherit From </span>
                <a href="" id="inheritFromName" rel="noopener"> </a>
                <gr-autocomplete id="editInheritFromInput"> </gr-autocomplete>
              </h3>
              <div class="topLevelButtons">
                <div class="weblinks">History:</div>
                <div>
                  <gr-button
                    aria-disabled="false"
                    id="editBtn"
                    role="button"
                    tabindex="0"
                  >
                    Edit
                  </gr-button>
                  <gr-button
                    aria-disabled="true"
                    disabled=""
                    class="invisible"
                    id="saveBtn"
                    primary=""
                    role="button"
                    tabindex="-1"
                  >
                    Save
                  </gr-button>
                  <gr-button
                    aria-disabled="false"
                    class="invisible"
                    id="saveReviewBtn"
                    primary=""
                    role="button"
                    tabindex="0"
                  >
                    Save For Review
                  </gr-button>
                </div>
              </div>
              <div class="referenceContainer">
                <gr-button
                  aria-disabled="false"
                  id="addReferenceBtn"
                  role="button"
                  tabindex="0"
                >
                  Add Reference
                </gr-button>
              </div>
            </div>
          </div>
        `
      );
    });

    test('_repoChanged called when repo name changes', async () => {
      const repoChangedStub = sinon.stub(element, '_repoChanged');
      element.repo = 'New Repo' as RepoName;
      await element.updateComplete;
      assert.isTrue(repoChangedStub.called);
    });

    test('_repoChanged', async () => {
      const accessStub = stubRestApi('getRepoAccessRights');

      accessStub
        .withArgs('New Repo')
        .returns(Promise.resolve(JSON.parse(JSON.stringify(accessRes))));
      accessStub
        .withArgs('Another New Repo')
        .returns(Promise.resolve(JSON.parse(JSON.stringify(accessRes2))));
      const capabilitiesStub = stubRestApi('getCapabilities');
      capabilitiesStub.returns(Promise.resolve(capabilitiesRes));

      await element._repoChanged('New Repo' as RepoName);
      assert.isTrue(accessStub.called);
      assert.isTrue(capabilitiesStub.called);
      assert.isTrue(repoStub.called);
      assert.isNotOk(element.inheritsFrom);
      assert.deepEqual(element.local, accessRes.local);
      assert.deepEqual(
        element.sections,
        toSortedPermissionsArray(accessRes.local)
      );
      assert.deepEqual(element.labels, repoRes.labels);
      assert.equal(
        getComputedStyle(queryAndAssert<HTMLDivElement>(element, '.weblinks'))
          .display,
        'block'
      );

      await element._repoChanged('Another New Repo' as RepoName);
      assert.deepEqual(
        element.sections,
        toSortedPermissionsArray(accessRes2.local)
      );
      assert.equal(
        getComputedStyle(queryAndAssert<HTMLDivElement>(element, '.weblinks'))
          .display,
        'none'
      );
    });

    test('_repoChanged when repo changes to undefined returns', async () => {
      const capabilitiesRes = {
        accessDatabase: {
          id: 'accessDatabase',
          name: 'Access Database',
        },
      };
      const accessStub = stubRestApi('getRepoAccessRights').returns(
        Promise.resolve(JSON.parse(JSON.stringify(accessRes2)))
      );
      const capabilitiesStub = stubRestApi('getCapabilities').returns(
        Promise.resolve(capabilitiesRes)
      );

      await element._repoChanged();
      assert.isFalse(accessStub.called);
      assert.isFalse(capabilitiesStub.called);
      assert.isFalse(repoStub.called);
    });

    test('computeParentHref', () => {
      element.inheritsFrom!.name = 'test-repo' as RepoName;
      assert.equal(
        element.computeParentHref(),
        '/admin/repos/test-repo,access'
      );
    });

    test('computeMainClass', () => {
      element.ownerOf = ['refs/*'] as GitRef[];
      element.editing = false;
      element.canUpload = false;
      assert.equal(element.computeMainClass(), 'admin');
      element.editing = true;
      assert.equal(element.computeMainClass(), 'admin editing');
      element.ownerOf = [];
      element.editing = false;
      assert.equal(element.computeMainClass(), '');
      element.editing = true;
      assert.equal(element.computeMainClass(), 'editing');
    });

    test('inherit section', async () => {
      element.local = {};
      element.ownerOf = [];
      const computeParentHrefStub = sinon.stub(element, 'computeParentHref');
      await element.updateComplete;

      // Nothing should appear when no inherit from and not in edit mode.
      assert.equal(
        getComputedStyle(
          queryAndAssert<HTMLHeadingElement>(element, '#inheritsFrom')
        ).display,
        'none'
      );
      // When in edit mode, the autocomplete should appear.
      element.editing = true;
      // When editing, the autocomplete should still not be shown.
      assert.equal(
        getComputedStyle(
          queryAndAssert<HTMLHeadingElement>(element, '#inheritsFrom')
        ).display,
        'none'
      );

      element.editing = false;
      element.inheritsFrom = {
        id: '1234' as UrlEncodedRepoName,
        name: 'another-repo' as RepoName,
      };
      await element.updateComplete;

      // When there is a parent repo, the link should be displayed.
      assert.notEqual(
        getComputedStyle(
          queryAndAssert<HTMLHeadingElement>(element, '#inheritsFrom')
        ).display,
        'none'
      );
      assert.notEqual(
        getComputedStyle(
          queryAndAssert<HTMLAnchorElement>(element, '#inheritFromName')
        ).display,
        'none'
      );
      assert.equal(
        getComputedStyle(
          queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
        ).display,
        'none'
      );
      assert.isTrue(computeParentHrefStub.called);
      element.editing = true;
      await element.updateComplete;
      // When editing, the autocomplete should be shown.
      assert.notEqual(
        getComputedStyle(
          queryAndAssert<HTMLHeadingElement>(element, '#inheritsFrom')
        ).display,
        'none'
      );
      assert.equal(
        getComputedStyle(
          queryAndAssert<HTMLAnchorElement>(element, '#inheritFromName')
        ).display,
        'none'
      );
      assert.notEqual(
        getComputedStyle(
          queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
        ).display,
        'none'
      );
    });

    test('handleUpdateInheritFrom', async () => {
      element.inheritFromFilter = 'foo bar baz' as RepoName;
      await element.updateComplete;
      element.handleUpdateInheritFrom({
        detail: {value: 'abc+123'},
      } as CustomEvent);
      await element.updateComplete;
      assert.isOk(element.inheritsFrom);
      assert.equal(element.inheritsFrom.id, 'abc+123');
      assert.equal(element.inheritsFrom.name, 'foo bar baz' as RepoName);
    });

    test('fires page-error', async () => {
      const response = {status: 404} as Response;

      stubRestApi('getRepoAccessRights').callsFake((_repoName, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });

      const promise = mockPromise();
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        promise.resolve();
      });

      element.repo = 'test' as RepoName;
      await promise;
    });

    suite('with defined sections', () => {
      const testEditSaveCancelBtns = async (
        shouldShowSave: boolean,
        shouldShowSaveReview: boolean
      ) => {
        // Edit button is visible and Save button is hidden.
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#saveReviewBtn'))
            .display,
          'none'
        );
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#saveBtn'))
            .display,
          'none'
        );
        assert.notEqual(
          getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
            .display,
          'none'
        );
        assert.equal(
          queryAndAssert<GrButton>(element, '#editBtn').innerText,
          'Edit'
        );
        assert.equal(
          getComputedStyle(
            queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
          ).display,
          'none'
        );
        element.inheritsFrom = {
          id: 'test-project' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        assert.equal(
          getComputedStyle(
            queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
          ).display,
          'none'
        );

        queryAndAssert<GrButton>(element, '#editBtn').click();
        await element.updateComplete;

        // Edit button changes to Cancel button, and Save button is visible but
        // disabled.
        assert.equal(
          queryAndAssert<GrButton>(element, '#editBtn').innerText,
          'Cancel'
        );
        if (shouldShowSaveReview) {
          assert.notEqual(
            getComputedStyle(
              queryAndAssert<GrButton>(element, '#saveReviewBtn')
            ).display,
            'none'
          );
          assert.isTrue(
            queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled
          );
        }
        if (shouldShowSave) {
          assert.notEqual(
            getComputedStyle(queryAndAssert<GrButton>(element, '#saveBtn'))
              .display,
            'none'
          );
          assert.isTrue(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
        }
        assert.notEqual(
          getComputedStyle(
            queryAndAssert<GrAutocomplete>(element, '#editInheritFromInput')
          ).display,
          'none'
        );

        // Save button should be enabled after access is modified
        element.dispatchEvent(
          new CustomEvent('access-modified', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        if (shouldShowSaveReview) {
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled
          );
        }
        if (shouldShowSave) {
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#saveBtn').disabled
          );
        }
      };

      setup(async () => {
        // Create deep copies of these objects so the originals are not modified
        // by any tests.
        element.local = JSON.parse(JSON.stringify(accessRes.local));
        element.ownerOf = [];
        element.sections = toSortedPermissionsArray(element.local);
        element.groups = JSON.parse(JSON.stringify(accessRes.groups));
        element.capabilities = JSON.parse(JSON.stringify(capabilitiesRes));
        element.labels = JSON.parse(JSON.stringify(repoRes.labels));
        element.disableSaveWithoutReview = false;
        element.modified = false;
        await element.updateComplete;
      });

      test('removing an added section', async () => {
        element.editing = true;
        await element.updateComplete;
        assert.equal(element.sections!.length, 1);
        queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        ).dispatchEvent(
          new CustomEvent('added-section-removed', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.equal(element.sections!.length, 0);
      });

      test('button visibility for non ref owner', async () => {
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#saveReviewBtn'))
            .display,
          'none'
        );
        assert.equal(
          getComputedStyle(queryAndAssert<GrButton>(element, '#editBtn'))
            .display,
          'none'
        );
      });

      test('button visibility for non ref owner with upload privilege', async () => {
        element.canUpload = true;
        await element.updateComplete;
        await testEditSaveCancelBtns(false, true);
      });

      test('button visibility for ref owner', async () => {
        element.ownerOf = ['refs/for/*'] as GitRef[];
        await element.updateComplete;
        await testEditSaveCancelBtns(true, false);
      });

      test('button visibility for ref owner and upload', async () => {
        element.ownerOf = ['refs/for/*'] as GitRef[];
        element.canUpload = true;
        await element.updateComplete;
        await testEditSaveCancelBtns(true, false);
      });

      test('_handleAccessModified called with event fired', async () => {
        const handleAccessModifiedSpy = sinon.spy(
          element,
          'legacyHandleAccessModified'
        );
        element.dispatchEvent(
          new CustomEvent('access-modified', {
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.isTrue(handleAccessModifiedSpy.called);
      });

      test('_handleAccessModified called when parent changes', async () => {
        element.inheritsFrom = {
          id: 'test-project' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        queryAndAssert<GrAutocomplete>(
          element,
          '#editInheritFromInput'
        ).dispatchEvent(
          new CustomEvent('commit', {
            detail: {},
            composed: true,
            bubbles: true,
          })
        );
        const handleAccessModifiedSpy = sinon.spy(
          element,
          'legacyHandleAccessModified'
        );
        element.dispatchEvent(
          new CustomEvent('access-modified', {
            detail: {},
            composed: true,
            bubbles: true,
          })
        );
        await element.updateComplete;
        assert.isTrue(handleAccessModifiedSpy.called);
      });

      test('legacyHandleSaveForReview', async () => {
        const saveStub = stubRestApi('setRepoAccessRightsForReview');
        sinon.stub(element, 'computeAddAndRemove').returns({
          add: {},
          remove: {},
        });
        element.legacyHandleSaveForReview(new Event('test'));
        await element.updateComplete;
        assert.isFalse(saveStub.called);
      });

      test('legacyRecursivelyRemoveDeleted', () => {
        const obj = {
          'refs/*': {
            permissions: {
              owner: {
                rules: {
                  234: {action: 'ALLOW'},
                  123: {action: 'DENY', deleted: true},
                },
              },
              read: {
                deleted: true,
                rules: {
                  234: {action: 'ALLOW'},
                },
              },
            },
          },
        };
        const expectedResult = {
          'refs/*': {
            permissions: {
              owner: {
                rules: {
                  234: {action: 'ALLOW'},
                },
              },
            },
          },
        };
        element.legacyRecursivelyRemoveDeleted(obj);
        assert.deepEqual(obj, expectedResult);
      });

      test('recursivelyUpdateAddRemoveObj on new added section', () => {
        const obj = {
          'refs/for/*': {
            permissions: {
              'label-Code-Review': {
                rules: {
                  e798fed07afbc9173a587f876ef8760c78d240c1: {
                    min: -2,
                    max: 2,
                    action: 'ALLOW',
                    added: true,
                  },
                },
                added: true,
                label: 'Code-Review',
              },
              'labelAs-Code-Review': {
                rules: {
                  'ldap:gerritcodereview-eng': {
                    min: -2,
                    max: 2,
                    action: 'ALLOW',
                    added: true,
                    deleted: true,
                  },
                },
                added: true,
                label: 'Code-Review',
              },
            },
            added: true,
          },
        };

        const expectedResult = {
          add: {
            'refs/for/*': {
              permissions: {
                'label-Code-Review': {
                  rules: {
                    e798fed07afbc9173a587f876ef8760c78d240c1: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  added: true,
                  label: 'Code-Review',
                },
                'labelAs-Code-Review': {
                  rules: {},
                  added: true,
                  label: 'Code-Review',
                },
              },
              added: true,
            },
          },
          remove: {},
        };
        const updateObj = {add: {}, remove: {}};
        element.legacyRecursivelyUpdateAddRemoveObj(obj, updateObj);
        assert.deepEqual(updateObj, expectedResult);
      });

      test('handleSaveForReview with no changes', () => {
        assert.deepEqual(element.computeAddAndRemove(), {
          add: {},
          remove: {},
        });
      });

      test('handleSaveForReview parent change', async () => {
        element.inheritsFrom = {
          id: 'test-project' as UrlEncodedRepoName,
        };
        element.originalInheritsFrom = {
          id: 'test-project-original' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), {
          parent: 'test-project',
          add: {},
          remove: {},
        });
      });

      test('handleSaveForReview new parent with spaces', async () => {
        element.inheritsFrom = {
          id: 'spaces+in+project+name' as UrlEncodedRepoName,
        };
        element.originalInheritsFrom = {
          id: 'old-project' as UrlEncodedRepoName,
        };
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), {
          parent: 'spaces in project name',
          add: {},
          remove: {},
        });
      });

      test('handleSaveForReview rules', async () => {
        // Delete a rule.
        element.local!['refs/*'].permissions.owner.rules[123].deleted = true;
        await element.updateComplete;
        let expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Undo deleting a rule.
        delete element.local!['refs/*'].permissions.owner.rules[123].deleted;

        // Modify a rule.
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove permissions', async () => {
        // Add a new rule to a permission.
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                },
              },
            },
          },
          remove: {},
        };
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAndAssert<GrPermission>(
          grAccessSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Remove the added rule.
        delete element.local!['refs/*'].permissions.owner.rules.Maintainers;

        // Delete a permission.
        element.local!['refs/*'].permissions.owner.deleted = true;
        await element.updateComplete;

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Undo delete permission.
        delete element.local!['refs/*'].permissions.owner.deleted;

        // Modify a permission.
        element.local!['refs/*'].permissions.owner.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    123: {action: 'DENY'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove sections', async () => {
        // Add a new permission to a section
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {},
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        ).handleAddPermission();
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a new rule to the new permission.
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAll<GrPermission>(
          grAccessSection,
          'gr-permission'
        )[2].handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify a section reference.
        element.local!['refs/*'].updatedId = 'refs/for/bar';
        element.local!['refs/*'].modified = true;
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/bar': {
              modified: true,
              updatedId: 'refs/for/bar',
              permissions: {
                owner: {
                  rules: {
                    234: {action: 'ALLOW'},
                    123: {action: 'DENY'},
                  },
                },
                read: {
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      min: -2,
                      max: 2,
                      action: 'ALLOW',
                      added: true,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Delete a section.
        element.local!['refs/*'].deleted = true;
        await element.updateComplete;
        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('add and remove and re-add ref', async () => {
        // refs/for/* is added
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;

        // refs/for/* is removed
        element.legacyHandleAddedSectionRemoved(1);
        await element.updateComplete;

        // refs/for/* is re-added without extra starts
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;

        assert.equal(element.sections![1].id, 'refs/for/*');
      });

      test('computeAddAndRemove new section', async () => {
        // Add a new permission to a section
        let expectedInput = {};

        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {},
            },
          },
          remove: {},
        };
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {},
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        const newSection = queryAll<GrAccessSection>(
          element,
          'gr-access-section'
        )[1];
        newSection.handleAddPermission();
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add rule to the new permission.
        expectedInput = {
          add: {
            'refs/for/*': {
              added: true,
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };

        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify a the reference from the default value.
        element.local!['refs/for/*'].updatedId = 'refs/for/new';
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {},
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('computeAddAndRemove combinations', async () => {
        // Modify rule and delete permission that it is inside of.
        element.local!['refs/*'].permissions.owner.rules[123].modified = true;
        element.local!['refs/*'].permissions.owner.deleted = true;
        await element.updateComplete;
        let expectedInput = {};

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
        // Delete rule and delete permission that it is inside of.
        element.local!['refs/*'].permissions.owner.rules[123].modified = false;
        element.local!['refs/*'].permissions.owner.rules[123].deleted = true;
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Also modify a different rule inside of another permission.
        element.local!['refs/*'].permissions.read.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
        // Modify both permissions with an exclusive bit. Owner is still
        // deleted.
        element.local!['refs/*'].permissions.owner.exclusive = true;
        element.local!['refs/*'].permissions.owner.modified = true;
        element.local!['refs/*'].permissions.read.exclusive = true;
        element.local!['refs/*'].permissions.read.modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a rule to the existing permission;
        const grAccessSection = queryAndAssert<GrAccessSection>(
          element,
          'gr-access-section'
        );
        await queryAll<GrPermission>(
          grAccessSection,
          'gr-permission'
        )[1].handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);

        expectedInput = {
          add: {
            'refs/*': {
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    Maintainers: {action: 'ALLOW', added: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {rules: {}},
                read: {rules: {}},
              },
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Change one of the refs
        element.local!['refs/*'].updatedId = 'refs/for/bar';
        element.local!['refs/*'].modified = true;
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/bar': {
              modified: true,
              updatedId: 'refs/for/bar',
              permissions: {
                read: {
                  exclusive: true,
                  modified: true,
                  rules: {
                    234: {action: 'ALLOW'},
                    Maintainers: {action: 'ALLOW', added: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        expectedInput = {
          add: {},
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        element.local!['refs/*'].deleted = true;
        await element.updateComplete;
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a new section.
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;
        let newSection = queryAll<GrAccessSection>(
          element,
          'gr-access-section'
        )[1];
        newSection.handleAddPermission();
        await element.updateComplete;
        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        // Modify a the reference from the default value.
        element.local!['refs/for/*'].updatedId = 'refs/for/new';
        await element.updateComplete;

        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Modify newly added rule inside new ref.
        element.local!['refs/for/*'].permissions['label-Code-Review'].rules[
          'Maintainers'
        ].modified = true;
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      modified: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);

        // Add a second new section.
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;
        newSection = queryAll<GrAccessSection>(element, 'gr-access-section')[2];
        newSection.handleAddPermission();
        await element.updateComplete;
        await queryAndAssert<GrPermission>(
          newSection,
          'gr-permission'
        ).handleAddRuleItem({
          detail: {value: 'Maintainers'},
        } as AutocompleteCommitEvent);
        // Modify a the reference from the default value.
        element.local!['refs/for/**'].updatedId = 'refs/for/new2';
        await element.updateComplete;
        expectedInput = {
          add: {
            'refs/for/new': {
              added: true,
              updatedId: 'refs/for/new',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      modified: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
            'refs/for/new2': {
              added: true,
              updatedId: 'refs/for/new2',
              permissions: {
                'label-Code-Review': {
                  added: true,
                  rules: {
                    Maintainers: {
                      action: 'ALLOW',
                      added: true,
                      max: 2,
                      min: -2,
                    },
                  },
                  label: 'Code-Review',
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {},
            },
          },
        };
        assert.deepEqual(element.computeAddAndRemove(), expectedInput);
      });

      test('Unsaved added refs are discarded when edit cancelled', async () => {
        // Unsaved changes are discarded when editing is cancelled.
        queryAndAssert<GrButton>(element, '#editBtn').click();
        await element.updateComplete;
        assert.equal(element.sections!.length, 1);
        assert.equal(Object.keys(element.local!).length, 1);
        queryAndAssert<GrButton>(element, '#addReferenceBtn').click();
        await element.updateComplete;
        assert.equal(element.sections!.length, 2);
        assert.equal(Object.keys(element.local!).length, 2);
        queryAndAssert<GrButton>(element, '#editBtn').click();
        await element.updateComplete;
        assert.equal(element.sections!.length, 1);
        assert.equal(Object.keys(element.local!).length, 1);
      });

      test('legacyHandleSave', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').returns(
          Promise.resolve(JSON.parse(JSON.stringify(accessRes)))
        );
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
        let resolver: (value: Response | PromiseLike<Response>) => void;
        const saveStub = stubRestApi('setRepoAccessRights').returns(
          new Promise(r => (resolver = r))
        );

        element.repo = 'test-repo' as RepoName;
        await element.updateComplete;
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
        element.modified = true;
        await element.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          false
        );
        queryAndAssert<GrButton>(element, '#saveBtn').click();
        await element.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute('loading'),
          true
        );
        resolver!({status: 200} as Response);
        await element.updateComplete;
        assert.isTrue(saveStub.called);
        assert.isTrue(setUrlStub.notCalled);
      });

      test('saveBtn remains disabled when require_change_for_config_update is set', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').returns(
          Promise.resolve(
            JSON.parse(
              JSON.stringify({
                ...accessRes,
                require_change_for_config_update: true,
              })
            )
          )
        );

        element.repo = 'test-repo' as RepoName;
        await element.updateComplete;
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
        element.modified = true;
        await element.updateComplete;
        assert.equal(element.disableSaveWithoutReview, true);
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveBtn').hasAttribute(
            'disabled'
          ),
          true
        );
      });

      test('legacyHandleSaveForReview', async () => {
        const repoAccessInput = {
          add: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {action: 'DENY', modified: true},
                  },
                },
              },
            },
          },
          remove: {
            'refs/*': {
              permissions: {
                owner: {
                  rules: {
                    123: {},
                  },
                },
              },
            },
          },
        };
        stubRestApi('getRepoAccessRights').returns(
          Promise.resolve(JSON.parse(JSON.stringify(accessRes)))
        );
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
        let resolver: (value: ChangeInfo | PromiseLike<ChangeInfo>) => void;
        const saveForReviewStub = stubRestApi(
          'setRepoAccessRightsForReview'
        ).returns(new Promise(r => (resolver = r)));

        element.repo = 'test-repo' as RepoName;
        sinon.stub(element, 'computeAddAndRemove').returns(repoAccessInput);

        element.modified = true;
        await element.updateComplete;
        queryAndAssert<GrButton>(element, '#saveReviewBtn').click();
        await element.updateComplete;
        assert.equal(
          queryAndAssert<GrButton>(element, '#saveReviewBtn').hasAttribute(
            'loading'
          ),
          true
        );
        resolver!(createChange());
        await element.updateComplete;
        assert.isTrue(saveForReviewStub.called);
        assert.isTrue(setUrlStub.called);
        assert.isTrue(
          setUrlStub.lastCall.args?.[0]?.includes(`${createChange()._number}`)
        );
      });
    });
  });
});
