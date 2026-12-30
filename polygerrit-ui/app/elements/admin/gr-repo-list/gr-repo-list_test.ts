/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {
  RepoSearchError,
  RepoSearchErrorCode,
} from '../../../utils/repo-search-util';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-list';
import {
  buildRepoListFilter,
  GrRepoList,
  parseRepoListFilter,
} from './gr-repo-list';
import {
  mockPromise,
  query,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
} from '../../../test/test-utils';
import {
  ProjectInfoWithName,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {RepoState} from '../../../constants/constants';
import {ErrorCallback} from '../../../api/rest';
import {createServerInfo} from '../../../test/test-data-generators';
import {GerritView} from '../../../services/router/router-model';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {GrRepoBranchPicker} from '../../shared/gr-repo-branch-picker/gr-repo-branch-picker';
import {GrAutocomplete} from '../../shared/gr-autocomplete/gr-autocomplete';
import {GrCreateChangeDialog} from '../gr-create-change-dialog/gr-create-change-dialog';
import {fire} from '../../../utils/event-util';
import {GrListView} from '../../shared/gr-list-view/gr-list-view';
import {assert, fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {type MdAssistChip} from '@material/web/chips/assist-chip';
import {type MdFilledButton} from '@material/web/button/filled-button';
import {type MdOutlinedButton} from '@material/web/button/outlined-button';
import {type MdOutlinedSelect} from '@material/web/select/outlined-select';
import {type MdSelectOption} from '@material/web/select/select-option';
import {type MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {encodeURL} from '../../../utils/url-util';
import {AdminChildView, AdminViewState} from '../../../models/views/admin';
import {testResolver} from '../../../test/common-test-setup';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {configModelToken} from '../../../models/config/config-model';
import {KnownExperimentId} from '../../../services/flags/flags';

function createRepo(name: string, counter: number): ProjectInfoWithName {
  return {
    id: `${name}${counter}` as UrlEncodedRepoName,
    name: `${name}` as RepoName,
    state: RepoState.ACTIVE,
    web_links: [
      {
        name: 'diffusion',
        url: `https://phabricator.example.org/r/project/${name}${counter}`,
      },
    ],
  };
}

function createRepoList(name: string, n: number) {
  const repos = [];
  for (let i = 0; i < n; ++i) {
    repos.push(createRepo(name, i));
  }
  return repos;
}

suite('gr-repo-list tests', () => {
  let element: GrRepoList;
  let repos: ProjectInfoWithName[];
  let setUrl: sinon.SinonStub;
  let replaceUrl: sinon.SinonStub;

  const params: AdminViewState = {
    view: GerritView.ADMIN,
    adminView: AdminChildView.REPOS,
  };

  async function search(filter: string, offset = 0) {
    element.params = {...params, filter, offset};
    await element.updateComplete;
    await waitUntil(() => !element.loading);
    await element.updateComplete;
  }

  suite('modern layout', () => {
    let previousViewport: {width: number; height: number};

    setup(async () => {
      previousViewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      await setViewport({width: 1280, height: 800});
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      setUrl = sinon.stub(testResolver(navigationToken), 'setUrl');
      replaceUrl = sinon.stub(testResolver(navigationToken), 'replaceUrl');
      element = await fixture(html`<gr-repo-list></gr-repo-list>`);
      const config = createServerInfo();
      testResolver(configModelToken).updateState({
        serverConfig: {
          ...config,
          gerrit: {
            ...config.gerrit,
            project_state_predicate_enabled: true,
            doc_url: 'https://docs.example.org/gerrit/',
          },
        },
      });
      await element.updateComplete;
    });

    teardown(async () => {
      await setViewport(previousViewport);
    });

    suite('rendering', () => {
      setup(async () => {
        await waitUntil(() => element.hasAttribute('desktop-layout'));
        stubRestApi('getRepos').resolves([
          createRepo('test', 0),
          {
            ...createRepo('readonly', 1),
            state: RepoState.READ_ONLY,
            description: 'A read-only repository',
            web_links: [],
          },
        ]);
        await element._paramsChanged();
        await element.updateComplete;
      });

      test('uses the shared admin dialog surface', () => {
        element.style.setProperty('--admin-design-header', '#dbe4ef');
        element.style.setProperty('--link-color', '#1454a4');
        for (const id of [
          'createRepoModal',
          'createModal',
          'createChangeModal',
        ]) {
          const dialog = queryAndAssert<HTMLDialogElement>(element, `#${id}`);
          const header = queryAndAssert<HTMLElement>(
            dialog,
            '.adminCreateDialogHeader'
          );
          assert.equal(
            getComputedStyle(header).backgroundColor,
            'rgb(219, 228, 239)'
          );
          assert.equal(
            getComputedStyle(dialog)
              .getPropertyValue('--md-outlined-text-field-focus-outline-color')
              .trim(),
            '#1454a4'
          );
        }
      });

      test('render', async () => {
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await select.updateComplete;
        await Promise.all(
          Array.from(
            select.querySelectorAll<MdSelectOption>('md-select-option')
          ).map(option => option.updateComplete)
        );
        await select.updateComplete;
        // prettier-ignore
        assert.shadowDom.equal(
          element,
          /* HTML */ `
          <gr-list-view modern-layout="">
            <div class="pageHeading" slot="heading">
              <gr-icon aria-hidden="true" icon="folder"></gr-icon>
              <h1>Repositories</h1>
              <p>Browse and manage repositories.</p>
            </div>
            <md-outlined-button
              id="createChangeButton"
              slot="createNewContainerTop"
              value=""
            >
              <gr-icon
                aria-hidden="true"
                class="branchIcon"
                icon="alt_route"
                slot="icon"
              ></gr-icon>
              Create Change
            </md-outlined-button>
            <slot name="admin-tabs" slot="after-heading"></slot>
            <md-outlined-select
              class="statusFilter"
              data-aria-label="Filter by repository status"
              id="repositoryStateFilter"
              menu-align="end"
              menu-positioning="fixed"
              slot="filter-controls"
            >
              <md-select-option
                data-aria-selected="true"
                md-menu-item=""
                selected=""
                tabindex="0"
              >
                <div class="statusOption" slot="headline">
                  <gr-icon class="adminStatusIcon nonHidden" icon="visibility" data-tone="neutral" aria-hidden="true"></gr-icon>Non-hidden
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <gr-icon class="adminStatusIcon active" icon="check" data-tone="positive" aria-hidden="true"></gr-icon>Active
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <gr-icon class="adminStatusIcon readOnly" icon="lock" data-tone="warning" aria-hidden="true"></gr-icon>Read only
                </div>
              </md-select-option>
              <md-select-option md-menu-item="" tabindex="-1">
                <div class="statusOption" slot="headline">
                  <gr-icon class="adminStatusIcon hidden" icon="visibility_off" data-tone="neutral" aria-hidden="true"></gr-icon>Hidden
                </div>
              </md-select-option>
            </md-outlined-select>
            <table
              aria-busy="false"
              aria-label="Repositories"
              class="repoTable"
              id="list"
              role="table"
            >
              <thead role="rowgroup">
                <tr class="headerRow" role="row">
                  <th class="name topHeader" role="columnheader" scope="col">
                    Repository name
                  </th>
                  <th class="status topHeader" role="columnheader" scope="col">
                    Status
                  </th>
                  <th
                    class="repositoryBrowser topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Repository browser
                  </th>
                  <th
                    class="changesLink topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Changes
                  </th>
                  <th
                    class="description topHeader"
                    role="columnheader"
                    scope="col"
                  >
                    Description
                  </th>
                  <th
                    aria-label="Actions"
                    class="actions topHeader"
                    role="columnheader"
                    scope="col"
                  ></th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr class="loadingMsg" id="loading" role="row">
                  <td colspan="6" role="cell">Loading...</td>
                </tr>
              </tbody>
              <tbody class="" role="rowgroup">
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <div class="repoNameContent">
                      <gr-icon aria-hidden="true" icon="folder"></gr-icon>
                      <div class="repoNameDetails">
                        <a class="repoNameLink" href="/admin/repos/test">
                          <span>test</span>
                          <gr-icon
                            aria-hidden="true"
                            class="repoChevron"
                            icon="chevron_right"
                          ></gr-icon>
                        </a>
                      </div>
                    </div>
                  </td>
                  <td class="status" role="cell">
                    <span class="adminStatus repoStatus active" data-tone="positive"><gr-icon class="adminStatusIcon" icon="check" aria-hidden="true"></gr-icon>Active</span>
                  </td>
                  <td class="repositoryBrowser" role="cell">
                    <div class="desktopBrowserLinks">
                      <div
                        aria-label="Repository browsers for test"
                        class="repositoryBrowserGroup"
                        role="group"
                      >
                        <div class="repositoryChips">
                          <div class="browserLinkRow">
                            <a
                              aria-label="diffusion for test (opens in a new tab)"
                              class="repositoryBrowserLink"
                              href="https://phabricator.example.org/r/project/test0"
                              rel="noopener noreferrer"
                              target="_blank"
                              title="diffusion"
                            >
                              <gr-icon aria-hidden="true" icon="open_in_new"></gr-icon>
                              <span class="browserLinkLabel">diffusion</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for test"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        aria-label="View all changes for test"
                        class="repositoryChip"
                        label="View All"
                        title="View all changes for test"
                        touch-target="none"
                      >
                        <gr-icon
                          aria-hidden="true"
                          class="branchIcon"
                          icon="alt_route"
                          slot="icon"
                        ></gr-icon>
                      </md-assist-chip>
                    </md-chip-set>
                  </td>
                  <td class="description" data-empty="" role="cell">
                    <span class="emptyValue">—</span>
                  </td>
                  <td class="actions" role="cell">
                    <span class="createChangeAction">
                      <md-outlined-button
                        aria-label="Create change for test"
                        class="createChangeButton"
                        touch-target="none"
                        value=""
                      >
                        <gr-icon
                          aria-hidden="true"
                          class="branchIcon"
                          icon="alt_route"
                          slot="icon"
                        ></gr-icon>
                        Create Change
                      </md-outlined-button>
                    </span>
                  </td>
                </tr>
                <tr class="table" role="row">
                  <td class="name" role="cell">
                    <div class="repoNameContent">
                      <gr-icon aria-hidden="true" icon="folder"></gr-icon>
                      <div class="repoNameDetails">
                        <a class="repoNameLink" href="/admin/repos/readonly">
                          <span>readonly</span>
                          <gr-icon
                            aria-hidden="true"
                            class="repoChevron"
                            icon="chevron_right"
                          ></gr-icon>
                        </a>
                      </div>
                    </div>
                  </td>
                  <td class="status" role="cell">
                    <span class="adminStatus repoStatus readOnly" data-tone="warning"><gr-icon class="adminStatusIcon" icon="lock" aria-hidden="true"></gr-icon>Read only</span>
                  </td>
                  <td class="repositoryBrowser" role="cell">
                    <div class="desktopBrowserLinks">
                      <span class="emptyValue">—</span>
                    </div>
                  </td>
                  <td class="changesLink" role="cell">
                    <md-chip-set
                      aria-label="Changes for readonly"
                      class="repositoryChips"
                    >
                      <md-assist-chip
                        aria-label="View all changes for readonly"
                        class="repositoryChip"
                        label="View All"
                        title="View all changes for readonly"
                        touch-target="none"
                      >
                        <gr-icon
                          aria-hidden="true"
                          class="branchIcon"
                          icon="alt_route"
                          slot="icon"
                        ></gr-icon>
                      </md-assist-chip>
                    </md-chip-set>
                  </td>
                  <td class="description" role="cell">
                    A read-only repository
                  </td>
                  <td class="actions" role="cell">
                    <span
                      class="createChangeAction"
                      title="This repository is read only"
                    >
                      <md-outlined-button
                        aria-label="Create change for readonly"
                        class="createChangeButton"
                        disabled=""
                        touch-target="none"
                        value=""
                      >
                        <gr-icon
                          aria-hidden="true"
                          class="branchIcon"
                          icon="alt_route"
                          slot="icon"
                        ></gr-icon>
                        Create Change
                      </md-outlined-button>
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </gr-list-view>
          <dialog id="createRepoModal" tabindex="-1">
            <gr-dialog
              admin-layout
              class="confirmDialog"
              confirm-label="Create"
              disabled=""
              id="createDialog"
              role="dialog"
            >
              <div class="header adminCreateDialogHeader" slot="header">
                <gr-icon icon="add" aria-hidden="true"></gr-icon>
                <div class="adminCreateDialogHeading">
                  <h2>Create Repository</h2>
                  <p>Configure a new repository.</p>
                </div>
              </div>
              <div class="main" slot="main">
                <gr-create-repo-dialog admin-layout id="createNewModal">
                </gr-create-repo-dialog>
              </div>
            </gr-dialog>
          </dialog>
          <dialog id="createModal" tabindex="-1">
            <gr-dialog
              admin-layout
              confirm-icon="chevron_right"
              confirm-label="Next"
              disabled=""
              id="repoBranchPicker"
              role="dialog"
            >
              <div class="header adminCreateDialogHeader" slot="header">
                <gr-icon icon="add" aria-hidden="true"></gr-icon>
                <div class="adminCreateDialogHeading">
                  <h2>Create Change</h2>
                  <p>Select the repository and destination branch.</p>
                </div>
              </div>
              <div class="main" slot="main">
                <gr-repo-branch-picker admin-layout> </gr-repo-branch-picker>
              </div>
            </gr-dialog>
          </dialog>
          <dialog id="createChangeModal" tabindex="-1">
            <gr-dialog
              admin-layout
              confirm-label="Create"
              disabled=""
              id="createChangeDialog"
              role="dialog"
            >
              <div class="header adminCreateDialogHeader" slot="header">
                <gr-icon icon="add" aria-hidden="true"></gr-icon>
                <div class="adminCreateDialogHeading">
                  <h2>Create Change</h2>
                  <p>Create a new change for review.</p>
                </div>
              </div>
              <div class="main" slot="main">
                <gr-create-change-dialog admin-layout id="createNewChangeModal">
                </gr-create-change-dialog>
              </div>
            </gr-dialog>
          </dialog>
        `,
          {
            ignoreAttributes: [
              'desktop-layout',
              'compact-desktop-layout',
              'narrow-layout',
              'very-narrow-layout',
              // Material Web reflects internal state and manages chip focus.
              {
                tags: ['md-outlined-button', 'md-assist-chip', 'md-chip-set'],
                attributes: ['has-icon', 'tabindex', 'role', 'aria-disabled'],
              },
              // These properties are bound in Lit and checked separately below.
              {tags: ['md-assist-chip'], attributes: ['label', 'href']},
            ],
          }
        );
      });

      test('renders search help using the configured documentation URL', async () => {
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await waitUntil(
          () =>
            list.filterHelpUrl ===
            'https://docs.example.org/gerrit/user-search-projects.html#search-operators'
        );
        await list.updateComplete;
        const field = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
        const help = field.querySelector(
          '[slot="trailing-icon"].filterHelpLink'
        );
        assert.isNotNull(help);
        assert.isNull(element.renderRoot.querySelector('.searchHelp'));
      });

      test('renders repository browser and change links', () => {
        const chip = queryAndAssert<HTMLAnchorElement>(
          element,
          '.desktopBrowserLinks a.repositoryBrowserLink'
        );
        assert.equal(chip.textContent?.trim(), 'diffusion');
        assert.equal(
          chip.getAttribute('aria-label'),
          'diffusion for test (opens in a new tab)'
        );
        assert.equal(
          chip.href,
          'https://phabricator.example.org/r/project/test0'
        );
        const changes = queryAndAssert<MdAssistChip>(
          element,
          'td.changesLink md-assist-chip'
        );
        assert.equal(changes.label, 'View All');
        assert.equal(changes.href, '/q/project:test');
      });

      test('omits unsafe browser URLs and uses safe image URLs', async () => {
        element.repos = [
          {
            ...createRepo('test', 0),
            web_links: [
              {name: 'Unsafe', url: 'javascript:void(0)'},
              {name: 'Blank', url: '   '},
              {
                name: 'Safe',
                url: '  /plugins/browser/repo  ',
                image_url: 'javascript:void(0)',
              },
              {
                name: 'Image',
                url: 'https://example.com/repo',
                image_url: '  /plugins/browser/icon.svg  ',
              },
            ],
          },
        ];
        await element.updateComplete;
        const chips = queryAll<HTMLAnchorElement>(
          element,
          '.desktopBrowserLinks a.repositoryBrowserLink'
        );
        assert.lengthOf(chips, 2);
        assert.equal(chips[0].getAttribute('href'), '/plugins/browser/repo');
        assert.isNull(chips[0].querySelector('img'));
        assert.equal(
          chips[0].querySelector('gr-icon')?.getAttribute('icon'),
          'open_in_new'
        );
        assert.equal(
          chips[1].querySelector('img')?.getAttribute('src'),
          '/plugins/browser/icon.svg'
        );
      });

      test('shows the browser placeholder when all links are invalid', async () => {
        element.repos = [
          {
            ...createRepo('test', 0),
            web_links: [
              {name: 'Unsafe', url: 'javascript:void(0)'},
              {name: 'Blank', url: '   '},
              {name: 'Malformed', url: 'https://['},
              {name: '', url: 'https://example.com/repo'},
            ],
          },
        ];
        await element.updateComplete;
        const desktop = queryAndAssert(
          element,
          'td.repositoryBrowser .desktopBrowserLinks'
        );
        assert.isNull(desktop.querySelector('.repositoryBrowserGroup'));
        assert.equal(desktop.querySelector('.emptyValue')?.textContent, '—');
        await setViewport({width: 360, height: 740});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        const card = queryAndAssert(element, '.repoCard');
        assert.isNull(card.querySelector('.mobileRepositoryChips'));
        const actions = card.querySelectorAll<MdAssistChip>(
          '.mobileChangeActions md-assist-chip'
        );
        assert.lengthOf(actions, 1);
        assert.equal(actions[0].label, 'View All');
      });

      test('disables change creation for read-only and hidden repositories', async () => {
        element.repos = [
          createRepo('active', 0),
          {...createRepo('readonly', 1), state: RepoState.READ_ONLY},
          {...createRepo('hidden', 2), state: RepoState.HIDDEN},
        ];
        await element.updateComplete;
        const assertButtons = () => {
          const buttons = queryAll<MdOutlinedButton | MdFilledButton>(
            element,
            '.createChangeButton'
          );
          assert.lengthOf(buttons, 3);
          assert.isFalse(buttons[0].disabled);
          assert.isTrue(buttons[1].disabled);
          assert.isTrue(buttons[2].disabled);
        };
        const assertStatuses = () => {
          for (const [state, label, icon, tone] of [
            ['active', 'Active', 'check', 'positive'],
            ['readOnly', 'Read only', 'lock', 'warning'],
            ['hidden', 'Hidden', 'visibility_off', 'neutral'],
          ]) {
            const badge = queryAndAssert(element, `.repoStatus.${state}`);
            assert.equal(badge.textContent?.trim(), label);
            assert.equal(badge.getAttribute('data-tone'), tone);
            const indicator = queryAndAssert(badge, 'gr-icon');
            assert.equal(indicator.getAttribute('icon'), icon);
            assert.equal(indicator.getAttribute('aria-hidden'), 'true');
          }
        };
        assertButtons();
        assertStatuses();
        await setViewport({width: 360, height: 740});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        assertButtons();
        assertStatuses();
      });

      test('uses the shared admin palette for the slotted table header', async () => {
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        list.style.setProperty('--admin-design-header', 'rgb(226, 232, 242)');
        const header = queryAndAssert<HTMLElement>(element, 'th.name');
        assert.equal(
          getComputedStyle(header).backgroundColor,
          'rgb(226, 232, 242)'
        );
      });

      test('keeps the mobile chevron next to the repository name', async () => {
        await setViewport({width: 390, height: 844});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        const link = queryAndAssert<HTMLElement>(element, '.repoNameLink');
        const chevron = queryAndAssert<HTMLElement>(link, '.repoChevron');
        assert.equal(getComputedStyle(link).display, 'inline-flex');
        assert.equal(getComputedStyle(chevron).position, 'static');
      });

      test('keeps legacy table styles out of the modern table', async () => {
        const description = queryAndAssert<HTMLElement>(
          element,
          'th.description'
        );
        const actions = queryAndAssert<HTMLElement>(element, 'th.actions');
        const table = queryAndAssert<HTMLElement>(element, '.repoTable');
        assert.isBelow(
          description.getBoundingClientRect().width,
          table.getBoundingClientRect().width * 0.5
        );
        assert.equal(getComputedStyle(actions).borderLeftWidth, '0px');
        assert.notEqual(getComputedStyle(description).whiteSpace, 'nowrap');

        element.loading = true;
        await element.updateComplete;
        const loading = queryAndAssert(element, '#loading');
        assert.equal(getComputedStyle(loading).display, 'table-row');
      });

      test('keeps the dialog, both fields and footer stationary as suggestions change', async () => {
        const modal = queryAndAssert<HTMLDialogElement>(
          element,
          '#createModal'
        );
        for (const width of [1280, 499, 390]) {
          await setViewport({width, height: 844});
          queryAndAssert<HTMLElement>(element, '#createChangeButton').click();
          await waitUntil(() => modal.open);
          try {
            const dialog = queryAndAssert<GrDialog>(modal, 'gr-dialog');
            const picker = queryAndAssert<GrRepoBranchPicker>(
              element,
              'gr-repo-branch-picker'
            );
            const repo = queryAndAssert<GrAutocomplete>(picker, '#repoInput');
            const branch = queryAndAssert<GrAutocomplete>(
              picker,
              '#branchInput'
            );
            repo.debounceWait = 10;
            branch.debounceWait = 10;
            const footer = queryAndAssert<HTMLElement>(dialog, 'footer');
            const repoSuggestions = sinon
              .stub(picker, 'getRepoSuggestions')
              .callsFake(text =>
                Promise.resolve(
                  Array.from({length: text === 'one' ? 1 : 15}, (_, i) => {
                    return {
                      name: ('repository-' + i) as RepoName,
                      value: 'repository-' + i,
                    };
                  })
                )
              );
            try {
              await Promise.all([repo.updateComplete, branch.updateComplete]);

              repo.setFocus(false);
              branch.setFocus(false);
              await Promise.all([repo.updateComplete, branch.updateComplete]);
              await Promise.all([
                repo.suggestionsDropdown!.updateComplete,
                branch.suggestionsDropdown!.updateComplete,
              ]);
              const elements = [modal, repo, branch, footer];
              const initial = elements.map(el => el.getBoundingClientRect());
              const assertStationary = () => {
                elements.forEach((el, i) => {
                  const bounds = el.getBoundingClientRect();
                  assert.closeTo(bounds.top, initial[i].top, 1);
                  assert.closeTo(bounds.left, initial[i].left, 1);
                  assert.closeTo(bounds.height, initial[i].height, 1);
                  assert.closeTo(bounds.width, initial[i].width, 1);
                });
              };

              repo.focus();
              repo.setFocus(true);
              repo.text = 'one';
              await waitUntil(() => repo.suggestions.length === 1);
              await repo.suggestionsDropdown!.updateComplete;
              assertStationary();
              repo.text = 'many';
              await waitUntil(() => repo.suggestions.length === 15);
              await repo.suggestionsDropdown!.updateComplete;
              assertStationary();
              repo.suggestionsDropdown!.getCursorTarget()!.click();
              await waitUntil(
                () => picker.repo === 'repository-0' && !branch.disabled
              );
              await repo.suggestionsDropdown!.updateComplete;
              assert.isTrue(repo.suggestionsDropdown!.isHidden);
              assertStationary();
              branch.query = () =>
                Promise.resolve(
                  Array.from({length: 15}, (_, i) => {
                    return {
                      name: 'branch-' + i,
                      value: 'branch-' + i,
                    };
                  })
                );
              branch.focus();
              branch.setFocus(true);
              branch.text = 'branch';
              await waitUntil(() => branch.suggestions.length === 15);
              await branch.suggestionsDropdown!.updateComplete;
              assertStationary();
              const results =
                branch.suggestionsDropdown!.getBoundingClientRect();
              assert.isAtLeast(
                results.top,
                branch.getBoundingClientRect().bottom
              );
              assert.isAtMost(results.bottom, window.innerHeight - 7);
              assert.isAbove(
                results.bottom,
                modal.getBoundingClientRect().bottom
              );
              // Hit-test the actual popup beyond the native dialog boundary.
              const x = results.left + results.width / 2;
              const y =
                (modal.getBoundingClientRect().bottom + results.bottom) / 2;
              assert.equal(
                branch.shadowRoot!.elementFromPoint(x, y),
                branch.suggestionsDropdown
              );
              branch.setFocus(false);
              await branch.suggestionsDropdown!.updateComplete;
              assertStationary();
            } finally {
              repoSuggestions.restore();
            }
          } finally {
            modal.close();
          }
        }
      });

      test('keeps creation dialog actions accessible on short screens', async () => {
        await setViewport({width: 390, height: 414});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        for (const id of [
          'createModal',
          'createChangeModal',
          'createRepoModal',
        ]) {
          const modal = queryAndAssert<HTMLDialogElement>(element, '#' + id);
          modal.showModal();
          try {
            const dialog = queryAndAssert<GrDialog>(modal, 'gr-dialog');
            await dialog.updateComplete;
            const footer = queryAndAssert<HTMLElement>(dialog, 'footer');
            const content = queryAndAssert<HTMLElement>(
              dialog,
              '.overflow-container'
            );
            const bounds = modal.getBoundingClientRect();
            const footerBounds = footer.getBoundingClientRect();
            assert.isAtLeast(bounds.top, 11);
            assert.isAtMost(bounds.bottom, window.innerHeight - 11);
            assert.isAtMost(footerBounds.bottom, bounds.bottom);
            if (id === 'createRepoModal') {
              assert.isAbove(content.scrollHeight, content.clientHeight);
              content.scrollTop = content.scrollHeight;
              assert.isAbove(content.scrollTop, 0);
              assert.closeTo(
                footer.getBoundingClientRect().top,
                footerBounds.top,
                1
              );
            }
          } finally {
            modal.close();
          }
        }
      });

      test('floats the repository suggestions over the native picker footer', async () => {
        const modal = queryAndAssert<HTMLDialogElement>(
          element,
          '#createModal'
        );
        const dialog = queryAndAssert<GrDialog>(element, '#repoBranchPicker');
        queryAndAssert<HTMLElement>(element, '#createChangeButton').click();
        await waitUntil(() => modal.open);
        const picker = queryAndAssert<GrRepoBranchPicker>(
          element,
          'gr-repo-branch-picker'
        );
        const repo = queryAndAssert<GrAutocomplete>(picker, '#repoInput');
        repo.debounceWait = 10;
        await repo.updateComplete;
        repo.query = () =>
          Promise.resolve(
            Array.from({length: 15}, (_, i) => {
              return {
                name: 'gerrit/repository-' + 'long-name-'.repeat(10) + i,
                value: String(i),
              };
            })
          );
        repo.focus();
        repo.text = 'gerrit';
        await waitUntil(() => repo.suggestions.length === 15);
        const dropdown = repo.suggestionsDropdown!;
        await dropdown.updateComplete;
        const footer = queryAndAssert<HTMLElement>(dialog, 'footer');
        const next = queryAndAssert<HTMLElement>(
          dialog.confirmButton,
          'md-elevated-button'
        );
        const cancel = queryAndAssert<HTMLElement>(
          dialog.cancelButton,
          'md-text-button'
        );
        for (const width of [1280, 499, 390]) {
          await setViewport({width, height: 844});
          await waitUntil(() => {
            const input = repo.input!.getBoundingClientRect();
            const results = dropdown.getBoundingClientRect();
            return Math.abs(results.top - input.bottom - 5) < 1;
          });
          const inputRect = repo.input!.getBoundingClientRect();
          const results = dropdown.getBoundingClientRect();
          assert.closeTo(results.width, inputRect.width, 1);
          assert.closeTo(results.left, inputRect.left, 1);
          assert.isAtLeast(results.top, inputRect.bottom);
          assert.isAbove(results.bottom, footer.getBoundingClientRect().top);
          assert.isAtMost(results.bottom, window.innerHeight - 7);
          const x = results.left + results.width / 2;
          const y = Math.min(
            results.bottom - 2,
            Math.max(results.top + 2, footer.getBoundingClientRect().top + 2)
          );
          assert.equal(repo.shadowRoot!.elementFromPoint(x, y), dropdown);
          assert.isAtMost(dropdown.scrollWidth, dropdown.clientWidth + 1);
          assert.isAbove(dropdown.scrollHeight, dropdown.clientHeight);
          assert.isAtLeast(next.getBoundingClientRect().width, 96);
          assert.isAtLeast(cancel.getBoundingClientRect().width, 80);
          assert.equal(getComputedStyle(next).paddingInlineStart, '16px');
          assert.isAtMost(
            cancel.getBoundingClientRect().right,
            next.getBoundingClientRect().left
          );
        }
        modal.close();
      });

      test('keeps the details forms stationary when their suggestions open', async () => {
        for (const width of [1280, 390]) {
          await setViewport({width, height: 844});
          for (const [dialogId, formTag, inputIds] of [
            ['createChangeModal', 'gr-create-change-dialog', ['branchInput']],
            [
              'createRepoModal',
              'gr-create-repo-dialog',
              ['rightsInheritFromInput', 'ownerInput'],
            ],
          ] as const) {
            const modal = queryAndAssert<HTMLDialogElement>(
              element,
              '#' + dialogId
            );
            modal.showModal();
            try {
              const dialog = queryAndAssert<GrDialog>(modal, 'gr-dialog');
              const form = queryAndAssert<HTMLElement>(modal, formTag);
              const footer = queryAndAssert<HTMLElement>(dialog, 'footer');
              for (const inputId of inputIds) {
                const autocomplete = queryAndAssert<GrAutocomplete>(
                  form,
                  '#' + inputId
                );
                await autocomplete.updateComplete;
                autocomplete.debounceWait = 10;
                autocomplete.query = () =>
                  Promise.resolve(
                    Array.from({length: 10}, (_, i) => {
                      return {
                        name: 'result-' + i,
                        value: 'result-' + i,
                      };
                    })
                  );
                autocomplete.setFocus(false);
                await autocomplete.suggestionsDropdown!.updateComplete;
                const bounds = modal.getBoundingClientRect();
                const footerTop = footer.getBoundingClientRect().top;
                const field = autocomplete.getBoundingClientRect();
                autocomplete.focus();
                autocomplete.setFocus(true);
                autocomplete.text = 'result';
                await waitUntil(() => autocomplete.suggestions.length === 10);
                const dropdown = autocomplete.suggestionsDropdown!;
                await dropdown.updateComplete;
                const results = dropdown.getBoundingClientRect();
                assert.closeTo(
                  modal.getBoundingClientRect().height,
                  bounds.height,
                  1
                );
                assert.closeTo(
                  modal.getBoundingClientRect().top,
                  bounds.top,
                  1
                );
                assert.closeTo(
                  footer.getBoundingClientRect().top,
                  footerTop,
                  1
                );
                assert.closeTo(
                  autocomplete.getBoundingClientRect().top,
                  field.top,
                  1
                );
                assert.closeTo(results.left, field.left, 1);
                assert.closeTo(results.width, field.width, 1);
                assert.isAtLeast(results.top, 7);
                assert.isAtMost(results.bottom, window.innerHeight - 7);
                assert.equal(
                  autocomplete.shadowRoot!.elementFromPoint(
                    results.left + results.width / 2,
                    results.top + Math.min(16, results.height / 2)
                  ),
                  dropdown
                );
                autocomplete.setFocus(false);
                await dropdown.updateComplete;
                assert.isTrue(dropdown.isHidden);
              }
            } finally {
              modal.close();
            }
          }
        }
      });

      test('opens the picker first and preserves the draft on Back', async () => {
        const details = queryAndAssert<HTMLDialogElement>(
          element,
          '#createChangeModal'
        );
        const pickerDialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createModal'
        );
        const next = queryAndAssert<GrDialog>(element, '#repoBranchPicker');
        queryAndAssert<HTMLElement>(element, '#createChangeButton').click();
        await waitUntil(() => pickerDialog.open);
        assert.isFalse(details.open);
        assert.isTrue(next.disabled);
        const header = queryAndAssert<HTMLElement>(
          pickerDialog,
          '.adminCreateDialogHeader'
        );
        const icon = queryAndAssert<HTMLElement>(header, 'gr-icon');
        const title = queryAndAssert<HTMLElement>(header, 'h2');
        const iconRect = icon.getBoundingClientRect();
        const titleRect = title.getBoundingClientRect();
        assert.closeTo(
          iconRect.top + iconRect.height / 2,
          titleRect.top + titleRect.height / 2,
          1
        );

        const picker = queryAndAssert<GrRepoBranchPicker>(
          element,
          'gr-repo-branch-picker'
        );
        const repo = queryAndAssert<GrAutocomplete>(picker, '#repoInput');
        const branch = queryAndAssert<GrAutocomplete>(picker, '#branchInput');
        await Promise.all([repo.updateComplete, branch.updateComplete]);
        fire(repo, 'commit', {value: 'test'});
        await waitUntil(() => !branch.disabled);
        assert.isTrue(next.disabled);
        fire(branch, 'commit', {value: 'master'});
        await waitUntil(() => !next.disabled);
        next.confirmButton!.click();
        await waitUntil(() => details.open);
        assert.isFalse(pickerDialog.open);

        const form = queryAndAssert<GrCreateChangeDialog>(
          element,
          '#createNewChangeModal'
        );
        assert.equal(form.repoName, 'test');
        assert.equal(form.branch, 'master');
        const create = queryAndAssert<GrDialog>(element, '#createChangeDialog');
        assert.isTrue(create.disabled);
        form.subject = 'Draft description';
        await waitUntil(() => !create.disabled);

        queryAndAssert<HTMLElement>(element, '.pickerBackAction').click();
        await waitUntil(() => pickerDialog.open);
        assert.isFalse(details.open);
        assert.equal(repo.text, 'test');
        assert.equal(branch.text, 'master');
        next.confirmButton!.click();
        await waitUntil(() => details.open);
        assert.equal(
          queryAndAssert<GrCreateChangeDialog>(element, '#createNewChangeModal')
            .subject,
          'Draft description'
        );

        create.cancelButton!.click();
        await waitUntil(() => !details.open);
        queryAndAssert<HTMLElement>(element, '#createChangeButton').click();
        await waitUntil(() => pickerDialog.open);
        assert.isTrue(next.disabled);
        const fresh = queryAndAssert<GrRepoBranchPicker>(
          element,
          'gr-repo-branch-picker'
        );
        assert.isFalse(fresh.selectionComplete);
        pickerDialog.dispatchEvent(new Event('cancel', {cancelable: true}));
        assert.isFalse(pickerDialog.open);
      });

      test('opens a row action directly without the picker or Back', async () => {
        const details = queryAndAssert<HTMLDialogElement>(
          element,
          '#createChangeModal'
        );
        const picker = queryAndAssert<HTMLDialogElement>(
          element,
          '#createModal'
        );
        queryAndAssert<MdOutlinedButton>(
          element,
          'td.actions .createChangeButton'
        ).click();
        await waitUntil(() => details.open);
        assert.isFalse(picker.open);
        assert.equal(
          queryAndAssert<GrCreateChangeDialog>(element, '#createNewChangeModal')
            .repoName,
          'test'
        );
        assert.isNotOk(query(element, '.pickerBackAction'));
        details.close();
      });

      test('opens the create change dialog only once on rapid clicks', async () => {
        const dialog = queryAndAssert<HTMLDialogElement>(
          element,
          '#createChangeModal'
        );
        const button = queryAndAssert<MdOutlinedButton>(
          element,
          'td.actions .createChangeButton'
        );
        const showModal = sinon.spy(dialog, 'showModal');
        button.click();
        button.click();
        await element.updateComplete;
        await waitUntil(() => dialog.open);
        sinon.assert.calledOnce(showModal);
        dialog.close();
      });

      test('keeps the desktop Create Change label at its intrinsic width', async () => {
        await setViewport({width: 1280, height: 800});
        await waitUntil(() => element.hasAttribute('desktop-layout'));
        const row = queryAndAssert<HTMLElement>(element, 'tr.table');
        const button = queryAndAssert<MdOutlinedButton>(
          row,
          'td.actions .createChangeButton'
        );
        await button.updateComplete;
        const cell = queryAndAssert<HTMLElement>(row, 'td.actions');
        assert.equal(getComputedStyle(button).minWidth, 'max-content');
        assert.isAtMost(
          button.getBoundingClientRect().right,
          cell.getBoundingClientRect().right + 1
        );
        assert.equal(getComputedStyle(cell).paddingTop, '4px');
        assert.exists(button.querySelector('gr-icon.branchIcon'));
      });

      test('keeps browser image spacing on desktop and mobile', async () => {
        element.repos = [
          {
            ...createRepo('test', 0),
            web_links: [
              {name: 'Gitiles', url: '/gitiles', image_url: '/gitiles.svg'},
            ],
          },
        ];
        await element.updateComplete;

        function assertImageSpacing() {
          const chip = queryAndAssert<HTMLAnchorElement>(
            element,
            '.repositoryBrowser a.repositoryBrowserLink'
          );
          const icon = chip.querySelector<HTMLImageElement>('img');
          if (!icon) throw new Error('Missing browser image');
          assert.equal(getComputedStyle(chip).columnGap, '6px');
          assert.equal(getComputedStyle(icon).width, '16px');
          assert.equal(chip.textContent?.trim(), 'Gitiles');
        }

        assertImageSpacing();
        await setViewport({width: 432, height: 844});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        assertImageSpacing();
      });

      test('aligns the mobile filter band with the repository cards', async () => {
        await setViewport({width: 432, height: 844});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        const band = queryAndAssert<HTMLElement>(list, '.filterContainer');
        const header = queryAndAssert<HTMLElement>(list, '#topContainer');
        const input = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await Promise.all([input.updateComplete, select.updateComplete]);
        const card = queryAndAssert<HTMLElement>(element, '.repoCard');
        const filterBounds = band.getBoundingClientRect();
        const cardBounds = card.getBoundingClientRect();
        const inputBounds = input.getBoundingClientRect();
        const selectBounds = select.getBoundingClientRect();

        assert.closeTo(
          filterBounds.top - header.getBoundingClientRect().bottom,
          12,
          1
        );
        assert.closeTo(cardBounds.top - filterBounds.bottom, 12, 1);
        assert.closeTo(filterBounds.left, cardBounds.left, 1);
        assert.closeTo(filterBounds.right, cardBounds.right, 1);
        assert.closeTo(inputBounds.top, selectBounds.top, 1);
        assert.closeTo(inputBounds.height, selectBounds.height, 1);
        assert.closeTo(selectBounds.left - inputBounds.right, 6, 1);
      });

      test('keeps the same filter band when state filtering is disabled', async () => {
        await setViewport({width: 499, height: 900});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        const config = createServerInfo();
        testResolver(configModelToken).updateState({
          serverConfig: {
            ...config,
            gerrit: {...config.gerrit, project_state_predicate_enabled: false},
          },
        });
        await waitUntil(() => !query(element, '#repositoryStateFilter'));
        await element.updateComplete;
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        const filter = queryAndAssert<HTMLElement>(list, '.filterContainer');
        const input = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
        await input.updateComplete;
        const header = queryAndAssert<HTMLElement>(list, '#topContainer');
        const card = queryAndAssert<HTMLElement>(element, '.repoCard');
        const bounds = filter.getBoundingClientRect();
        assert.closeTo(
          bounds.top - header.getBoundingClientRect().bottom,
          12,
          1
        );
        assert.closeTo(card.getBoundingClientRect().top - bounds.bottom, 12, 1);
        assert.closeTo(input.getBoundingClientRect().width, bounds.width, 1);
      });

      test('adds spacing below mobile descriptions but not empty ones', async () => {
        await setViewport({width: 390, height: 844});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        const cards = queryAll<HTMLElement>(element, '.repoCard');
        const withoutDescription = queryAndAssert<HTMLElement>(
          cards[0],
          '.repositoryBrowser'
        );
        const description = queryAndAssert<HTMLElement>(
          cards[1],
          '.description'
        );
        const actions = queryAndAssert<HTMLElement>(
          cards[1],
          '.repositoryBrowser'
        );
        assert.equal(
          getComputedStyle(withoutDescription).marginBlockStart,
          '0px'
        );
        assert.equal(getComputedStyle(actions).marginBlockStart, '4px');
        assert.closeTo(
          actions.getBoundingClientRect().top -
            description.getBoundingClientRect().bottom,
          8,
          1
        );
      });

      test('uses filled mobile row actions with consistent card spacing', async () => {
        await setViewport({width: 390, height: 844});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        const card = queryAndAssert<HTMLElement>(element, '.repoCard');
        const action = queryAndAssert<MdFilledButton>(
          card,
          'md-filled-button.createChangeButton'
        );
        await action.updateComplete;
        assert.equal(getComputedStyle(card).padding, '10px 12px');
        const rect = action.getBoundingClientRect();
        const bounds = card.getBoundingClientRect();
        assert.isAtMost(rect.right, bounds.right + 1);
        assert.isAtLeast(rect.left, bounds.left - 1);
        assert.exists(action.querySelector('gr-icon[slot="icon"]'));
      });

      test('shares desktop list typography and column spacing', async () => {
        const previousViewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        try {
          await setViewport({width: 1280, height: 800});
          await waitUntil(() => element.hasAttribute('desktop-layout'));
          element.repos = [createRepo('test', 0)];
          element.loading = false;
          element.createNewCapability = true;
          await element.updateComplete;
          const table = queryAndAssert<HTMLElement>(element, 'table#list');
          const name = queryAndAssert<HTMLElement>(table, 'thead th.name');
          const row = queryAndAssert<HTMLElement>(table, 'tbody tr.table');
          const description = queryAndAssert<HTMLElement>(
            row,
            'td.description'
          );
          assert.equal(getComputedStyle(table).borderCollapse, 'separate');
          assert.equal(getComputedStyle(table).borderTopLeftRadius, '10px');
          assert.equal(getComputedStyle(name).fontSize, '13px');
          assert.equal(getComputedStyle(description).fontSize, '13px');
          assert.closeTo(
            name.getBoundingClientRect().width,
            (table.getBoundingClientRect().width - 2) * 0.25,
            2
          );
          assert.isAtLeast(row.getBoundingClientRect().height, 40);
          element.style.setProperty('--font-weight-medium', '500');
          assert.equal(getComputedStyle(name).fontWeight, '500');
          const list = queryAndAssert<GrListView>(element, 'gr-list-view');
          await list.updateComplete;
          const create = queryAndAssert<HTMLElement>(list, '#createNew');
          assert.equal(
            getComputedStyle(create)
              .getPropertyValue('--md-filled-button-container-height')
              .trim(),
            '44px'
          );
          assert.equal(
            getComputedStyle(create)
              .getPropertyValue('--md-filled-button-label-text-size')
              .trim(),
            '14px'
          );
        } finally {
          element.style.removeProperty('--font-weight-medium');
          await setViewport(previousViewport);
        }
      });

      test('wraps multiple browser links without removing action icons', async () => {
        await setViewport({width: 360, height: 740});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        element.repos = [
          {
            ...createRepo('test', 0),
            description: '',
            web_links: [
              {name: 'Gitiles', url: '/gitiles', image_url: '/gitiles.svg'},
              {name: 'GitHub', url: 'https://example.com/github'},
              {
                name: 'Repository source browser '.repeat(5),
                url: 'https://example.com/gitlab',
              },
              {name: 'GitWeb', url: 'https://example.com/gitweb'},
            ],
          },
        ];
        await element.updateComplete;
        const row = queryAndAssert<HTMLElement>(element, '.repoCard');
        const browsers = queryAndAssert<HTMLElement>(
          row,
          '.mobileRepositoryChips'
        );
        const actions = queryAndAssert<HTMLElement>(
          row,
          '.mobileChangeActions'
        );
        const chips = Array.from(
          queryAll<HTMLAnchorElement>(browsers, 'a.repositoryBrowserLink')
        );
        assert.deepEqual(
          chips.map(chip => chip.textContent?.trim()),
          [
            'Gitiles',
            'GitHub',
            'Repository source browser '.repeat(5).trim(),
            'GitWeb',
          ]
        );
        assert.equal(
          getComputedStyle(queryAndAssert(browsers, '.browserLinkRow'))
            .flexWrap,
          'wrap'
        );
        assert.exists(chips[0].querySelector('img'));
        for (const chip of chips.slice(1)) {
          assert.exists(chip.querySelector('gr-icon'));
        }
        assert.exists(
          actions.querySelector('md-assist-chip gr-icon.branchIcon')
        );
        assert.exists(
          actions.querySelector('md-filled-button gr-icon.branchIcon')
        );
        const folder = queryAndAssert<HTMLElement>(
          row,
          '.repoNameContent > gr-icon'
        );
        const actionRow = queryAndAssert<HTMLElement>(row, '.mobileActionRow');
        assert.isAtLeast(
          actionRow.getBoundingClientRect().top,
          folder.getBoundingClientRect().bottom - 1
        );
        assert.exists(row.querySelector('.browserGroupLabel'));
        assert.isAtLeast(
          actions.getBoundingClientRect().top,
          browsers.getBoundingClientRect().bottom
        );
        const bounds = row.getBoundingClientRect();
        for (const control of [...chips, actions]) {
          const rect = control.getBoundingClientRect();
          assert.isAtLeast(rect.left, bounds.left - 1);
          assert.isAtMost(rect.right, bounds.right + 1);
        }
        assert.isAtMost(row.scrollWidth, row.clientWidth + 1);
      });

      test('keeps header actions consistent at both viewport sizes', async () => {
        element.createNewCapability = true;
        for (const [width, height] of [
          [1280, 44],
          [432, 34],
        ] as const) {
          await setViewport({width, height: 844});
          await waitUntil(
            () => element.hasAttribute('desktop-layout') === (width === 1280)
          );
          await element.updateComplete;
          const list = queryAndAssert<GrListView>(element, 'gr-list-view');
          await list.updateComplete;
          const change = queryAndAssert<MdOutlinedButton>(
            element,
            '#createChangeButton'
          );
          const repo = queryAndAssert<MdFilledButton>(list, '#createNew');
          await Promise.all([change.updateComplete, repo.updateComplete]);
          assert.closeTo(change.getBoundingClientRect().height, height, 1);
          assert.closeTo(repo.getBoundingClientRect().height, height, 1);
          const icon = queryAndAssert<HTMLElement>(
            repo,
            'gr-icon[slot="icon"]'
          );
          const label = queryAndAssert<HTMLElement>(repo, '.label');
          const iconBounds = icon.getBoundingClientRect();
          const labelBounds = label.getBoundingClientRect();
          const iconSize = width === 1280 ? 20 : 16;
          assert.equal(getComputedStyle(icon).fontSize, `${iconSize}px`);
          assert.equal(getComputedStyle(icon).alignItems, 'center');
          assert.closeTo(iconBounds.height, iconSize, 1);
          assert.closeTo(
            iconBounds.top + iconBounds.height / 2,
            labelBounds.top + labelBounds.height / 2,
            1
          );
          assert.closeTo(
            change.getBoundingClientRect().top,
            repo.getBoundingClientRect().top,
            1
          );
        }
      });

      test('contains long browser links in the desktop table cell', async () => {
        await setViewport({width: 1280, height: 800});
        await waitUntil(() => element.hasAttribute('desktop-layout'));
        element.repos = [
          {
            ...createRepo('test', 0),
            web_links: [
              {name: 'Gitiles', url: '/gitiles', image_url: '/gitiles.svg'},
              {name: 'Gitweb', url: '/gitweb'},
              {name: 'Repository source browser '.repeat(5), url: '/source'},
            ],
          },
        ];
        await element.updateComplete;
        const cell = queryAndAssert<HTMLElement>(
          element,
          'td.repositoryBrowser'
        );
        const links = cell.querySelectorAll<HTMLAnchorElement>(
          'a.repositoryBrowserLink'
        );
        assert.lengthOf(links, 3);
        const bounds = cell.getBoundingClientRect();
        for (const link of links) {
          assert.isAtMost(link.getBoundingClientRect().right, bounds.right + 1);
          assert.isAtMost(link.scrollWidth, link.clientWidth + 1);
          assert.equal(link.rel, 'noopener noreferrer');
        }
        assert.isAbove(
          links[2].getBoundingClientRect().height,
          links[0].getBoundingClientRect().height
        );
      });

      test('renders only the active layout when the viewport changes', async () => {
        assert.lengthOf(queryAll(element, '.repoTable tr.table'), 2);
        assert.lengthOf(queryAll(element, '.createChangeButton'), 2);
        assert.isNotOk(query(element, '.repoCards'));
        assert.isNotOk(query(element, '.mobileActionRow'));

        await setViewport({width: 360, height: 740});
        await waitUntil(() => !element.hasAttribute('desktop-layout'));
        await element.updateComplete;

        assert.isNotOk(query(element, 'table'));
        assert.isNotOk(query(element, '[role="table"]'));
        const list = queryAndAssert(element, 'ul.repoCards');
        assert.equal(list.getAttribute('role'), 'list');
        const cards = list.querySelectorAll('li.repoCard');
        assert.lengthOf(cards, 2);
        assert.isNull(cards[0].querySelector('.description'));
        assert.equal(
          cards[1].querySelector('.description')?.textContent?.trim(),
          'A read-only repository'
        );
        for (const card of cards) {
          assert.lengthOf(card.querySelectorAll('.createChangeButton'), 1);
          assert.lengthOf(
            card.querySelectorAll('.mobileChangeActions md-assist-chip'),
            1
          );
        }
        assert.lengthOf(queryAll(element, '.createChangeButton'), 2);
        assert.lengthOf(
          queryAll(element, '.mobileRepositoryChips a.repositoryBrowserLink'),
          1
        );
        assert.isNotOk(query(element, '.desktopBrowserLinks'));

        await setViewport({width: 1280, height: 800});
        await waitUntil(() => element.hasAttribute('desktop-layout'));
        await element.updateComplete;
        assert.lengthOf(queryAll(element, '.repoTable tr.table'), 2);
        assert.isNotOk(query(element, '.repoCards'));
      });
    });

    suite('list with repos', () => {
      setup(async () => {
        repos = createRepoList('test', 26);
        stubRestApi('getRepos').returns(Promise.resolve(repos));
        await element._paramsChanged();
        await element.updateComplete;
      });

      test('test for test repo in the list', async () => {
        await element.updateComplete;
        assert.equal(element.repos[0].id, 'test0');
        assert.equal(element.repos[1].id, 'test1');
        assert.equal(element.repos[2].id, 'test2');
      });

      test('shownRepos', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.reposPerPage);
      });

      test('maybeOpenCreateModal', () => {
        const modalOpen = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        element.maybeOpenCreateModal();
        assert.isFalse(modalOpen.called);
        element.maybeOpenCreateModal(undefined);
        assert.isFalse(modalOpen.called);
        const params: AdminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          openCreateModal: true,
        };
        element.maybeOpenCreateModal(params);
        assert.isTrue(modalOpen.called);
      });
    });

    suite('list with 25 repos', () => {
      setup(async () => {
        repos = createRepoList('test', 25);
        stubRestApi('getRepos').returns(Promise.resolve(repos));
        await element._paramsChanged();
        await element.updateComplete;
      });

      test('shownRepos', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.reposPerPage);
      });
    });

    suite('filter', () => {
      let reposFiltered: ProjectInfoWithName[];

      setup(() => {
        repos = createRepoList('test', 25);
        reposFiltered = createRepoList('filter', 1);
      });

      test('_paramsChanged', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.returns(Promise.resolve(repos));
        await search('test', 25);
        assert.isTrue(repoStub.calledOnceWith('test', 25, 25));
        const args: readonly unknown[] = repoStub.firstCall.args;
        sinon.assert.match(args, [
          'test',
          25,
          25,
          sinon.match.func,
          undefined,
          null,
        ]);
      });

      test('unfiltered repository list requests non-hidden repositories', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('');
        assert.isTrue(repoStub.calledOnce);
        sinon.assert.match(repoStub.firstCall.args, [
          '',
          25,
          0,
          sinon.match.func,
          undefined,
          null,
        ]);
      });

      test('network failure stays in the list and clears loading', async () => {
        stubRestApi('getRepos').rejects(new Error('Network unavailable'));
        await search('test');
        assert.isFalse(element.loading);
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Network unavailable'
        );
      });

      test('getRepos returns undefined on network failure', async () => {
        stubRestApi('getRepos').rejects(new Error('Network unavailable'));
        element.filter = 'test';
        assert.isUndefined(await element.getRepos());
        assert.isFalse(element.loading);
      });

      test('latest repos requested are always set', async () => {
        const repoStub = stubRestApi('getRepos');
        const first = mockPromise<ProjectInfoWithName[]>();
        const second = mockPromise<ProjectInfoWithName[]>();
        repoStub.onFirstCall().returns(first);
        repoStub.onSecondCall().returns(second);

        element.filter = 'test';
        const oldRequest = element.getRepos();
        element.filter = 'filter';
        const newRequest = element.getRepos();

        second.resolve(reposFiltered);
        assert.deepEqual(await newRequest, reposFiltered);
        first.resolve(repos);
        assert.isUndefined(await oldRequest);

        assert.deepEqual(element.repos, reposFiltered);
        assert.isFalse(element.loading);
      });

      test('ignores outdated responses when only the page changes', async () => {
        const repoStub = stubRestApi('getRepos');
        const first = mockPromise<ProjectInfoWithName[]>();
        const second = mockPromise<ProjectInfoWithName[]>();
        repoStub.onFirstCall().returns(first);
        repoStub.onSecondCall().returns(second);

        element.filter = 'test';
        element.offset = 0;
        const oldRequest = element.getRepos();
        element.offset = 25;
        const newRequest = element.getRepos();

        second.resolve(reposFiltered);
        assert.deepEqual(await newRequest, reposFiltered);
        first.resolve(repos);
        assert.isUndefined(await oldRequest);

        assert.deepEqual(element.repos, reposFiltered);
        assert.equal(element.offset, 25);
        assert.isFalse(element.loading);
      });

      test('filter is case insensitive', async () => {
        const repoStub = stubRestApi('getRepos');
        const repos = [createRepo('aSDf', 0)];
        repoStub.withArgs('asdf', 25).returns(Promise.resolve(repos));

        element.filter = 'asdf';
        element.reposPerPage = 25;
        element.offset = 0;

        await element.getRepos();
        assert.equal(element.repos.length, 1);
      });

      test('display repos by query search', async () => {
        const repoStub = stubRestApi('getRepos');
        const repos = [createRepo('test', 0)];
        repoStub.withArgs('inname:test', 25).returns(Promise.resolve(repos));
        element.filter = 'inname:test';
        element.reposPerPage = 25;
        element.offset = 0;
        await element.getRepos();
        assert.equal(element.repos.length, 1);
      });
    });

    suite('repository search errors and status filters', () => {
      let configStub: sinon.SinonStub;

      setup(() => {
        const config = createServerInfo();
        configStub = stubRestApi('getConfig').resolves({
          ...config,
          gerrit: {...config.gerrit, project_state_predicate_enabled: true},
        });
      });

      function disableStatePredicate() {
        const config = createServerInfo();
        const serverConfig = {
          ...config,
          gerrit: {...config.gerrit, project_state_predicate_enabled: false},
        };
        configStub.resolves(serverConfig);
        testResolver(configModelToken).updateState({serverConfig});
      }

      test('hides only the status filter when the state predicate is disabled', async () => {
        const repoStub = stubRestApi('getRepos').resolves([
          createRepo('test', 0),
          {...createRepo('readonly', 1), state: RepoState.READ_ONLY},
        ]);
        assert.isOk(query(element, '#repositoryStateFilter'));
        disableStatePredicate();
        await search('test');
        assert.isNotOk(query(element, '#repositoryStateFilter'));
        assert.equal(
          queryAndAssert(element, 'th.status').textContent?.trim(),
          'Status'
        );
        assert.deepEqual(
          Array.from(queryAll(element, 'td.status .repoStatus')).map(status =>
            status.textContent?.trim()
          ),
          ['Active', 'Read only']
        );
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        assert.isOk(query(list, 'md-outlined-text-field'));
        assert.equal(repoStub.lastCall.args[0], 'test');
        assert.isNull(repoStub.lastCall.args[5]);
        assert.isNotOk(query(element, '[role="alert"]'));

        const config = createServerInfo();
        testResolver(configModelToken).updateState({
          serverConfig: {
            ...config,
            gerrit: {...config.gerrit, project_state_predicate_enabled: true},
          },
        });
        await element.updateComplete;
        assert.isOk(query(element, '#repositoryStateFilter'));
      });

      test('waits for server configuration before displaying the state selector', async () => {
        testResolver(configModelToken).updateState({serverConfig: undefined});
        await element.updateComplete;
        assert.isNotOk(query(element, '#repositoryStateFilter'));

        // Older servers may omit the field.
        const config = createServerInfo();
        const gerrit: Partial<typeof config.gerrit> = {...config.gerrit};
        delete gerrit.project_state_predicate_enabled;
        testResolver(configModelToken).updateState({
          serverConfig: {...config, gerrit: gerrit as typeof config.gerrit},
        });
        await element.updateComplete;
        assert.isOk(query(element, '#repositoryStateFilter'));
      });

      test('defaults to Non-hidden and offers the four status options', async () => {
        stubRestApi('getRepos').resolves([]);
        await search('');
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await select.updateComplete;
        assert.equal(select.value, '');
        assert.deepEqual(
          Array.from(
            select.querySelectorAll<MdSelectOption>('md-select-option')
          ).map(option => option.value),
          ['', RepoState.ACTIVE, RepoState.READ_ONLY, RepoState.HIDDEN]
        );
        assert.deepEqual(parseRepoListFilter(), {
          name: '',
          status: null,
        });
        assert.deepEqual(parseRepoListFilter('test'), {
          name: 'test',
          status: null,
        });
      });

      test('round-trips repository state filters', () => {
        for (const status of [
          null,
          RepoState.ACTIVE,
          RepoState.READ_ONLY,
          RepoState.HIDDEN,
        ]) {
          for (const name of [
            '',
            'test',
            'prefix:test',
            'repo-status:HIDDEN:test',
          ]) {
            assert.deepEqual(
              parseRepoListFilter(buildRepoListFilter(name, status)),
              {name, status}
            );
          }
        }
      });

      test('encodes explicit Active filters and restores the default filter', () => {
        assert.equal(
          buildRepoListFilter('test', RepoState.ACTIVE),
          'repo-status:ACTIVE:test'
        );
        assert.equal(buildRepoListFilter('test', null), 'test');
        assert.deepEqual(parseRepoListFilter('repo-status::test'), {
          name: 'test',
          status: null,
        });
      });

      test('changing status preserves pending search text and resets pagination', async () => {
        stubRestApi('getRepos').resolves([]);
        await search('test', 25);
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        await list.updateComplete;
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await select.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
        await input.updateComplete;
        input.value = 'pending';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        select.value = RepoState.HIDDEN;
        select.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        const filter = buildRepoListFilter('pending', RepoState.HIDDEN);
        assert.equal(list.filter, filter);
        assert.isTrue(setUrl.calledOnce);
        assert.equal(
          setUrl.lastCall.args[0],
          `${list.path}/q/filter:${encodeURL(filter)}`
        );
        assert.equal(
          list.computeNavLink(1),
          `${list.path}/q/filter:${encodeURL(filter)},50`
        );
        await search(filter);
        await list.updateComplete;
        await select.updateComplete;
        await input.updateComplete;
        assert.equal(select.value, RepoState.HIDDEN);
        assert.equal(input.value, 'pending');
        setUrl.resetHistory();
        queryAndAssert(list, '.clearFilterButton').dispatchEvent(
          new MouseEvent('click', {bubbles: true, composed: true})
        );
        assert.equal(list.filter, 'repo-status:HIDDEN:');
        assert.isTrue(setUrl.calledOnce);
        assert.equal(
          setUrl.lastCall.args[0],
          `${list.path}/q/filter:${encodeURL('repo-status:HIDDEN:')}`
        );
      });

      test('clearing the status restores the default repository search', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('repo-status:HIDDEN:test', 25);
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await list.updateComplete;
        await select.updateComplete;
        assert.equal(select.value, RepoState.HIDDEN);
        select.value = '';
        select.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        assert.equal(list.filter, 'test');
        await search('test');
        assert.isNull(repoStub.lastCall.args[5]);
        assert.equal(select.value, '');
      });

      test('passes the selected status and repository name separately', async () => {
        const repoStub = stubRestApi('getRepos').resolves(
          createRepoList('test', 1)
        );
        await search('repo-status:READ_ONLY:test', 25);
        assert.isTrue(repoStub.calledOnce);
        const args: readonly unknown[] = repoStub.firstCall.args;
        sinon.assert.match(args, [
          'test',
          25,
          25,
          sinon.match.func,
          undefined,
          RepoState.READ_ONLY,
        ]);
      });

      test('displays unsupported Hidden filter errors inline', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub
          .onFirstCall()
          .rejects(
            new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER)
          );
        repoStub.onSecondCall().resolves(createRepoList('test', 1));
        await search('repo-status:HIDDEN:description:t');
        assert.equal(repoStub.firstCall.args[0], 'description:t');
        assert.equal(repoStub.firstCall.args[5], RepoState.HIDDEN);
        assert.isFalse(element.loading);
        assert.lengthOf(element.repos, 0);
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'This filter is not supported for hidden repositories.'
        );
        assert.equal(
          queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
          'Use a repository name, prefix: or substring: search.'
        );
        await search('repo-status:HIDDEN:prefix:g');
        assert.equal(repoStub.lastCall.args[0], 'prefix:g');
        assert.equal(repoStub.lastCall.args[5], RepoState.HIDDEN);
        assert.lengthOf(element.repos, 1);
        assert.equal(repoStub.callCount, 2);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('forwards compound state queries and accepts results for every state', async () => {
        const repoStub = stubRestApi('getRepos').resolves(
          createRepoList('g', 1)
        );
        for (const state of ['active', 'read-only', 'hidden']) {
          const filter = `prefix:g state:${state}`;
          await search(filter);
          assert.isTrue(repoStub.lastCall.calledWith(filter, 25, 0));
          assert.equal(repoStub.lastCall.args[5], null);
          assert.lengthOf(element.repos, 1);
          assert.isNotOk(query(element, '[role="alert"]'));
        }
        assert.equal(repoStub.callCount, 3);
      });

      test('forwards state-only queries to the REST API', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        for (const filter of [
          'state:active',
          'state:read-only',
          'state:hidden',
        ]) {
          await search(`repo-status:HIDDEN:${filter}`);
          assert.isTrue(repoStub.lastCall.calledWith(filter, 25, 0));
          assert.isNotOk(query(element, '[role="alert"]'));
        }
        assert.equal(repoStub.callCount, 3);
        // The REST API implementation, not this component, resolves state precedence.
      });

      test('passes custom query operators through to the server', async () => {
        const repoStub = stubRestApi('getRepos').resolves(
          createRepoList('test', 1)
        );
        await search('custom:test');
        assert.isTrue(repoStub.calledWith('custom:test', 25, 0));
        assert.isFalse(element.loading);
        assert.lengthOf(element.repos, 1);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('displays a server-side query error', async () => {
        stubRestApi('getRepos').callsFake(
          (
            _filter: string | undefined,
            _reposPerPage: number,
            _offset?: number,
            errFn?: ErrorCallback
          ) => {
            errFn?.(new Response('Invalid project query', {status: 400}));
            return Promise.resolve(undefined);
          }
        );
        await search('name:test');
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Invalid repository search query.'
        );
        assert.equal(
          queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
          'Invalid project query'
        );
        assert.lengthOf(element.repos, 0);
      });

      test('identifies unsupported operators from the server response', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.onFirstCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(
            new Response('Unsupported operator test:help', {status: 400})
          );
          return Promise.resolve(undefined);
        });
        repoStub.onSecondCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(
            new Response('Unsupported operator unknown_plugin:value', {
              status: 400,
            })
          );
          return Promise.resolve(undefined);
        });
        repoStub.onThirdCall().resolves(createRepoList('test', 1));
        await search('test:help');
        assert.equal(repoStub.firstCall.args[0], 'test:help');
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Unsupported project search operator: test.'
        );
        await search('name:test unknown_plugin:value');
        assert.equal(
          repoStub.secondCall.args[0],
          'name:test unknown_plugin:value'
        );
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Unsupported project search operator: unknown_plugin.'
        );
        assert.isFalse(element.loading);
        await search('custom_plugin:value');
        assert.lengthOf(element.repos, 1);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('formats unsupported operators from rejected promises', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub
          .onFirstCall()
          .rejects(new Error('Unsupported operator test:test'));
        repoStub
          .onSecondCall()
          .rejects(new Error('Error 400: Unsupported operator another:value'));
        repoStub.onThirdCall().resolves([]);
        await search('test:test');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Unsupported project search operator: test.'
        );
        await search('another:value');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Unsupported project search operator: another.'
        );
        await search('test:test');
        assert.isNotOk(query(element, '[role="alert"]'));
        assert.equal(
          queryAndAssert(element, '.emptyRow td').textContent?.trim(),
          'No matching repositories found.'
        );
      });

      test('uses the backend response even when the request rejects', async () => {
        stubRestApi('getRepos').callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(
            new Response('Unsupported operator test:test', {status: 400})
          );
          return Promise.reject(new Error('Request failed'));
        });
        await search('test:test');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Unsupported project search operator: test.'
        );
        assert.isFalse(element.loading);
      });

      test('does not infer unsupported operators from a generic bad request', async () => {
        stubRestApi('getRepos').callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('', {status: 400}));
          return Promise.resolve(undefined);
        });
        await search('custom:value');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Invalid repository search query.'
        );
      });

      test('explains disabled native regex searches from the server response', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('r option is disabled\n', {status: 405}));
          return Promise.resolve(undefined);
        });
        for (const filter of ['^test', 'repo-status:HIDDEN:^test.*']) {
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Regular-expression searches are disabled on this Gerrit server.'
          );
          assert.equal(
            queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
            'Use a repository name or prefix search instead.'
          );
          assert.lengthOf(element.repos, 0);
          assert.isFalse(element.loading);
        }
        sinon.assert.callCount(repoStub, 2);
        assert.equal(repoStub.lastCall.args[0], '^test.*');
        assert.equal(repoStub.lastCall.args[5], RepoState.HIDDEN);
        assert.isOk(query(element, '#repositoryStateFilter'));

        repoStub.resolves(createRepoList('test', 1));
        await search('test');
        assert.isNotOk(query(element, '[role="alert"]'));
        assert.lengthOf(element.repos, 1);
        // The response is not a persistent frontend capability flag.
        await search('^test.*');
        assert.equal(repoStub.lastCall.args[0], '^test.*');
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('explains disabled regex searches when the request rejects', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub
          .onFirstCall()
          .rejects(new Error('Error 405: r option is disabled'));
        repoStub.onSecondCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('r option is disabled', {status: 400}));
          return Promise.reject(new Error('Request failed'));
        });
        repoStub.onThirdCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('r option is disabled', {status: 405}));
          return Promise.reject(new Error('Request failed'));
        });
        for (const filter of ['^test.*', '^other.*', '^third.*']) {
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Regular-expression searches are disabled on this Gerrit server.'
          );
          assert.isFalse(element.loading);
        }
      });

      test('does not treat unrelated HTTP 405 errors as disabled regex searches', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.onFirstCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('Method Not Allowed', {status: 405}));
          return Promise.resolve(undefined);
        });
        repoStub
          .onSecondCall()
          .rejects(new Error('HTTP 405: Method Not Allowed'));
        for (const filter of ['^test', '^other']) {
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Unable to load repositories. Please try again.'
          );
          assert.isFalse(element.loading);
        }
      });

      test('distinguishes invalid regex syntax from a disabled regex option', async () => {
        stubRestApi('getRepos').callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('Invalid regular expression', {status: 400}));
          return Promise.resolve(undefined);
        });
        await search('^[');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Invalid repository search query.'
        );
        assert.equal(
          queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
          'Invalid regular expression'
        );
      });

      test('explains disabled state queries without sending a project request', async () => {
        disableStatePredicate();
        const repoStub = stubRestApi('getRepos').resolves([]);
        for (const filter of [
          'state:active',
          'name:test state:read-only',
          'prefix:g state:hidden',
        ]) {
          await search(filter);
          assert.include(
            queryAndAssert(element, '[role="alert"]').textContent ?? '',
            'Searching with state: is disabled on this Gerrit server.'
          );
          assert.include(
            queryAndAssert(element, '[role="alert"]').textContent ?? '',
            'Remove state: from the search and try again.'
          );
          assert.isNotOk(query(element, '#repositoryStateFilter'));
          assert.isFalse(element.loading);
        }
        sinon.assert.notCalled(repoStub);
        await search('custom:test');
        sinon.assert.calledOnce(repoStub);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('allows regex patterns even when state queries are disabled', async () => {
        disableStatePredicate();
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('repo-status:HIDDEN:^(?:state:active|test).*');
        assert.equal(repoStub.lastCall.args[0], '^(?:state:active|test).*');
        assert.isNull(repoStub.lastCall.args[5]);
        assert.isNotOk(query(element, '[role="alert"]'));
        repoStub.rejects(
          new RepoSearchError(RepoSearchErrorCode.MISSING_REGEX)
        );
        await search('^');
        sinon.assert.calledTwice(repoStub);
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Enter a regular expression after ^.'
        );
        assert.isFalse(element.loading);
      });

      test('keeps a regex search when selecting Hidden', async () => {
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('^test.*');
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#repositoryStateFilter'
        );
        await list.updateComplete;
        await select.updateComplete;
        select.value = RepoState.HIDDEN;
        select.dispatchEvent(
          new Event('change', {bubbles: true, composed: true})
        );
        assert.equal(list.filter, 'repo-status:HIDDEN:^test.*');
        await search(list.filter ?? '');
        assert.equal(repoStub.lastCall.args[0], '^test.*');
        assert.equal(repoStub.lastCall.args[5], RepoState.HIDDEN);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('explains mixed regex queries using the typed validation error', async () => {
        const repoStub = stubRestApi('getRepos').rejects(
          new RepoSearchError(RepoSearchErrorCode.MIXED_REGEX_QUERY)
        );
        await search('^test.* state:hidden');
        sinon.assert.calledOnce(repoStub);
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Use the status selector with regular expressions, not search operators.'
        );
        assert.isFalse(element.loading);
      });

      test('keeps unsupported operator and hidden state errors distinct', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub
          .onFirstCall()
          .rejects(new Error('Unsupported operator test:test'));
        repoStub
          .onSecondCall()
          .rejects(
            new RepoSearchError(RepoSearchErrorCode.UNSUPPORTED_HIDDEN_FILTER)
          );
        repoStub.onThirdCall().resolves([]);
        await search('test:test');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Unsupported project search operator: test.'
        );
        await search('repo-status:HIDDEN:description:test');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'This filter is not supported for hidden repositories.'
        );
        await search('repo-status:HIDDEN:^test.*');
        assert.isNotOk(query(element, '[role="alert"]'));
        assert.equal(
          queryAndAssert(element, '.emptyRow td').textContent?.trim(),
          'No matching repositories found.'
        );
      });

      test('allows literal state text inside a quoted query', async () => {
        disableStatePredicate();
        const repoStub = stubRestApi('getRepos').resolves([]);
        await search('description:"contains state:active"');
        sinon.assert.calledOnce(repoStub);
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('waits for configuration before sending a selected state', async () => {
        testResolver(configModelToken).updateState({serverConfig: undefined});
        const config = createServerInfo();
        const pending = mockPromise<typeof config>();
        configStub.returns(pending);
        const repoStub = stubRestApi('getRepos').resolves([]);
        element.params = {...params, filter: 'repo-status:ACTIVE:test'};
        await element.updateComplete;
        assert.isNotOk(query(element, '#repositoryStateFilter'));
        sinon.assert.notCalled(repoStub);
        pending.resolve({
          ...config,
          gerrit: {...config.gerrit, project_state_predicate_enabled: false},
        });
        await waitUntil(() => !element.loading);
        await element.updateComplete;
        assert.isNotOk(query(element, '#repositoryStateFilter'));
        sinon.assert.calledOnce(repoStub);
        assert.isNull(repoStub.lastCall.args[5]);
        assert.equal(element.filter, 'test');
      });

      test('removes unsupported status prefixes and resets pagination', async () => {
        disableStatePredicate();
        const repoStub = stubRestApi('getRepos').resolves([]);
        const list = queryAndAssert<GrListView>(element, 'gr-list-view');
        for (const status of [
          RepoState.ACTIVE,
          RepoState.READ_ONLY,
          RepoState.HIDDEN,
        ]) {
          await search(buildRepoListFilter('test', status), 25);
          assert.equal(repoStub.lastCall.args[0], 'test');
          assert.equal(repoStub.lastCall.args[2], 0);
          assert.isNull(repoStub.lastCall.args[5]);
          assert.equal(element.filter, 'test');
          assert.equal(list.filter, 'test');
          assert.equal(
            replaceUrl.lastCall.args[0],
            `${list.path}/q/filter:test`
          );
        }
        await search('repo-status:READ_ONLY:');
        assert.equal(element.filter, '');
        assert.equal(replaceUrl.lastCall.args[0], list.path);
        assert.isNull(repoStub.lastCall.args[5]);

        // A stale child filter must not reintroduce the hidden prefix.
        list.filter = 'repo-status:READ_ONLY:test';
        await list.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(list, '#filterInput');
        input.value = 'edited';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        assert.equal(list.filter, 'edited');
        list.filter = 'repo-status:READ_ONLY:test';
        await list.updateComplete;
        queryAndAssert<HTMLElement>(list, '.clearFilterButton').click();
        assert.equal(list.filter, '');
        assert.equal(setUrl.lastCall.args[0], list.path);

        repoStub.resetHistory();
        await search('repo-status:HIDDEN:state:foo');
        sinon.assert.notCalled(repoStub);
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Searching with state: is disabled on this Gerrit server.'
        );
      });

      test('forwards malformed queries to Gerrit and clears errors on success', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.onFirstCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(
            new Response("line 1:0 no viable alternative at input 'state'", {
              status: 400,
            })
          );
          return Promise.resolve(undefined);
        });
        repoStub.onSecondCall().resolves(createRepoList('test', 1));
        await search('name:(test)');
        assert.equal(repoStub.firstCall.args[0], 'name:(test)');
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Invalid repository search query.'
        );
        assert.notInclude(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'no viable alternative'
        );
        await search('test');
        assert.isNotOk(query(element, '[role="alert"]'));
        assert.lengthOf(element.repos, 1);
      });

      test('explains a missing query value without validating operator names', async () => {
        const repoStub = stubRestApi('getRepos');
        for (const filter of [
          'test:',
          'example:',
          'hello: ',
          'custom_plugin:',
        ]) {
          repoStub.callsFake((_filter, _limit, _offset, errFn) => {
            errFn?.(
              new Response('line 1:5 no viable alternative', {status: 400})
            );
            return Promise.resolve(undefined);
          });
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Enter a value after the colon.'
          );
          assert.isNotOk(query(element, '.queryErrorDetails'));
          assert.equal(
            queryAndAssert(element, '[role="alert"]').textContent?.trim(),
            'Enter a value after the colon.'
          );
          assert.isFalse(element.loading);
        }
        assert.equal(repoStub.callCount, 4);
        repoStub.resolves([]);
        // Even a trailing colon may be accepted by the backend.
        await search('custom_plugin:');
        assert.isNotOk(query(element, '[role="alert"]'));
        // Quoted values ending in a colon are not incomplete queries.
        await search('custom_plugin:"test:"');
        assert.equal(repoStub.lastCall.args[0], 'custom_plugin:"test:"');
        await search('custom_plugin:value\\:');
        assert.equal(repoStub.lastCall.args[0], 'custom_plugin:value\\:');
        assert.isNotOk(query(element, '[role="alert"]'));
      });

      test('preserves non-syntax diagnostics for searches ending in a colon', async () => {
        const repoStub = stubRestApi('getRepos');
        const cases = [
          {filter: '^[a:', diagnostic: 'Invalid regular expression'},
          {
            filter: '^foo:',
            diagnostic:
              'regular expressions are not permitted for your account',
          },
          {
            filter: 'prefix:foo:',
            diagnostic: 'Invalid repository search value',
          },
          {filter: 'name:', diagnostic: 'Search is not permitted'},
        ];
        for (const {filter, diagnostic} of cases) {
          repoStub.callsFake((_filter, _limit, _offset, errFn) => {
            errFn?.(new Response(diagnostic, {status: 400}));
            return Promise.resolve(undefined);
          });
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Invalid repository search query.'
          );
          assert.equal(
            queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
            diagnostic
          );
        }
      });

      test('only treats unfinished operator tokens as missing values', async () => {
        const repoStub = stubRestApi('getRepos').callsFake(
          (_filter, _limit, _offset, errFn) => {
            errFn?.(new Response('', {status: 422}));
            return Promise.resolve(undefined);
          }
        );
        for (const filter of [
          '^[a:',
          'prefix:foo:',
          'prefix:"foo:"',
          'description:{foo bar:',
        ]) {
          await search(filter);
          assert.equal(
            queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
            'Invalid repository search query.'
          );
        }
        await search('prefix:foo state:');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Enter a value after the colon.'
        );
        sinon.assert.callCount(repoStub, 5);
      });

      test('retains the valid state values when an explicit predicate is invalid', async () => {
        const diagnostic =
          "state operator must be either 'active' or 'read-only'";
        stubRestApi('getRepos').callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response(diagnostic, {status: 400}));
          return Promise.resolve(undefined);
        });
        await search('repo-status:HIDDEN:state:foo');
        assert.equal(
          queryAndAssert(element, '.queryErrorDetails').textContent?.trim(),
          diagnostic
        );
        assert.notInclude(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'This filter is not supported for hidden repositories.'
        );
      });

      test('shows consistent error text styles and distinguishes invalid searches', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.onFirstCall().callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(
            new Response("line 1:6 no viable alternative at input ')'", {
              status: 400,
            })
          );
          return Promise.resolve(undefined);
        });
        repoStub.onSecondCall().resolves([]);
        await search('name:)');
        const message = getComputedStyle(
          queryAndAssert(element, '.queryErrorMessage')
        );
        const details = getComputedStyle(
          queryAndAssert(element, '.queryErrorDetails')
        );
        assert.equal(message.color, details.color);
        assert.equal(message.fontSize, details.fontSize);
        assert.equal(message.fontWeight, details.fontWeight);
        assert.equal(message.lineHeight, details.lineHeight);
        assert.equal(details.whiteSpace, 'normal');
        const errorColor = message.color;
        const errorFontSize = message.fontSize;
        const errorFontWeight = message.fontWeight;
        assert.equal(
          errorColor,
          getComputedStyle(queryAndAssert(element, '.emptyRow td')).color
        );
        assert.include(
          queryAndAssert(element, '[role="alert"]').textContent ?? '',
          'Invalid repository search query.'
        );
        await search('state:hidden');
        assert.isNotOk(query(element, '[role="alert"]'));
        const empty = queryAndAssert(element, '.emptyRow td');
        assert.equal(
          empty.textContent?.trim(),
          'No matching repositories found.'
        );
        const emptyStyle = getComputedStyle(empty);
        assert.equal(errorColor, emptyStyle.color);
        assert.equal(errorFontSize, emptyStyle.fontSize);
        assert.equal(errorFontWeight, emptyStyle.fontWeight);
      });

      test('distinguishes a server failure from an invalid search', async () => {
        stubRestApi('getRepos').callsFake((_filter, _limit, _offset, errFn) => {
          errFn?.(new Response('Internal Server Error', {status: 500}));
          return Promise.resolve(undefined);
        });
        await search('custom_plugin:value');
        assert.equal(
          queryAndAssert(element, '.queryErrorMessage').textContent?.trim(),
          'Unable to load repositories. Please try again.'
        );
        assert.isFalse(element.loading);
      });

      test('renders an empty state when no repositories match', async () => {
        stubRestApi('getRepos').resolves([]);
        await search('missing');
        assert.equal(
          queryAndAssert(element, '.emptyRow td').textContent?.trim(),
          'No matching repositories found.'
        );
        assert.isNotOk(query(element, '[role="alert"]'));
      });
    });

    suite('loading', () => {
      test('correct contents are displayed', async () => {
        assert.isTrue(element.loading);
        assert.equal(element.computeLoadingClass(element.loading), 'loading');
        assert.isTrue(
          queryAndAssert(element, '#loading').classList.contains('loading')
        );
        assert.equal(
          queryAndAssert(element, '#list').getAttribute('aria-busy'),
          'true'
        );

        element.loading = false;
        element.repos = createRepoList('test', 25);

        await element.updateComplete;
        assert.equal(element.computeLoadingClass(element.loading), '');
        assert.isFalse(
          queryAndAssert(element, '#loading').classList.contains('loading')
        );
        assert.equal(
          queryAndAssert(element, '#list').getAttribute('aria-busy'),
          'false'
        );
      });
    });

    suite('create new', () => {
      test('handleCreateClicked called when create-clicked fired', async () => {
        const handleCreateClickedStub = sinon.stub(
          element,
          'handleCreateClicked'
        );
        element.requestUpdate();
        await element.updateComplete;
        queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
          new CustomEvent('create-clicked', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateClickedStub.called);
      });

      test('handleCreateClicked opens modal', () => {
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createRepoModal'),
          'showModal'
        );
        element.handleCreateClicked();
        assert.isTrue(openStub.called);
      });

      test('handleCreateRepo called when confirm fired', () => {
        const handleCreateRepoStub = sinon.stub(element, 'handleCreateRepo');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: false,
          })
        );
        assert.isTrue(handleCreateRepoStub.called);
      });

      test('handleCloseCreate called when cancel fired', () => {
        const handleCloseCreateStub = sinon.stub(element, 'handleCloseCreate');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('cancel', {
            composed: true,
            bubbles: false,
          })
        );
        assert.isTrue(handleCloseCreateStub.called);
      });
    });
  });

  suite('legacy layout', () => {
    function createRepo(name: string, counter: number) {
      return {
        id: `${name}${counter}` as UrlEncodedRepoName,
        name: `${name}` as RepoName,
        state: 'ACTIVE' as RepoState,
        web_links: [
          {
            name: 'diffusion',
            url: `https://phabricator.example.org/r/project/${name}${counter}`,
          },
        ],
      };
    }

    function createRepoList(name: string, n: number) {
      const repos = [];
      for (let i = 0; i < n; ++i) {
        repos.push(createRepo(name, i));
      }
      return repos;
    }

    let element: GrRepoList;
    let repos: ProjectInfoWithName[];

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      sinon.stub(testResolver(navigationToken), 'setUrl');
      element = await fixture(html`<gr-repo-list></gr-repo-list>`);
    });

    suite('list with repos', () => {
      setup(async () => {
        repos = createRepoList('test', 26);
        stubRestApi('getRepos').returns(Promise.resolve(repos));
        await element._paramsChanged();
        await element.updateComplete;
      });

      test('render', () => {
        assert.shadowDom.equal(
          element,
          /* HTML */ `
            <gr-list-view>
              <gr-button
                aria-disabled="false"
                id="createChangeButton"
                link=""
                primary=""
                role="button"
                slot="createNewContainerTop"
                tabindex="0"
              >
                Create Change
              </gr-button>
              <table class="genericList" id="list">
                <tbody>
                  <tr class="headerRow">
                    <th class="name topHeader">Repository Name</th>
                    <th class="repositoryBrowser topHeader">
                      Repository Browser
                    </th>
                    <th class="changesLink topHeader">Changes</th>
                    <th class="readOnly topHeader">Read only</th>
                    <th class="description topHeader">
                      Repository Description
                    </th>
                  </tr>
                  <tr class="loadingMsg" id="loading">
                    <td>Loading...</td>
                  </tr>
                </tbody>
                <tbody>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                  <tr class="table">
                    <td class="name">
                      <a href="/admin/repos/test"> test </a>
                    </td>
                    <td class="repositoryBrowser">
                      <gr-weblink imageandtext=""> </gr-weblink>
                    </td>
                    <td class="changesLink">
                      <a href="/q/project:test"> view all </a>
                    </td>
                    <td class="readOnly"></td>
                    <td class="description"></td>
                  </tr>
                </tbody>
              </table>
            </gr-list-view>
            <dialog id="createRepoModal" tabindex="-1">
              <gr-dialog
                class="confirmDialog"
                confirm-label="Create"
                disabled=""
                id="createDialog"
                role="dialog"
              >
                <div class="header" slot="header">Create Repository</div>
                <div class="main" slot="main">
                  <gr-create-repo-dialog id="createNewModal">
                  </gr-create-repo-dialog>
                </div>
              </gr-dialog>
            </dialog>
            <dialog id="createModal" tabindex="-1">
              <gr-dialog
                confirm-label="Next"
                disabled=""
                id="repoBranchPicker"
                role="dialog"
              >
                <div class="header" slot="header">Create change</div>
                <div class="main" slot="main">
                  <gr-repo-branch-picker> </gr-repo-branch-picker>
                </div>
              </gr-dialog>
            </dialog>
            <dialog id="createChangeModal" tabindex="-1">
              <gr-dialog
                confirm-label="Create"
                disabled=""
                id="createChangeDialog"
                role="dialog"
              >
                <div class="header" slot="header">Create Change</div>
                <div class="main" slot="main">
                  <gr-create-change-dialog id="createNewChangeModal">
                  </gr-create-change-dialog>
                </div>
              </gr-dialog>
            </dialog>
          `
        );
      });

      test('test for test repo in the list', async () => {
        await element.updateComplete;
        assert.equal(element.repos[0].id, 'test0');
        assert.equal(element.repos[1].id, 'test1');
        assert.equal(element.repos[2].id, 'test2');
      });

      test('shownRepos', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.reposPerPage);
      });

      test('maybeOpenCreateModal', () => {
        const modalOpen = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createModal'),
          'showModal'
        );
        element.maybeOpenCreateModal();
        assert.isFalse(modalOpen.called);
        element.maybeOpenCreateModal(undefined);
        assert.isFalse(modalOpen.called);
        const params: AdminViewState = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          openCreateModal: true,
        };
        element.maybeOpenCreateModal(params);
        assert.isTrue(modalOpen.called);
      });
    });

    suite('list with less than 25 repos', () => {
      setup(async () => {
        repos = createRepoList('test', 25);
        stubRestApi('getRepos').returns(Promise.resolve(repos));
        await element._paramsChanged();
        await element.updateComplete;
      });

      test('shownRepos', () => {
        const table = queryAndAssert(element, 'table');
        const rows = table.querySelectorAll('tr.table');
        assert.equal(rows.length, element.reposPerPage);
      });
    });

    suite('filter', () => {
      let reposFiltered: ProjectInfoWithName[];

      setup(() => {
        repos = createRepoList('test', 25);
        reposFiltered = createRepoList('filter', 1);
      });

      test('_paramsChanged', async () => {
        const repoStub = stubRestApi('getRepos');
        repoStub.returns(Promise.resolve(repos));
        element.params = {
          view: GerritView.ADMIN,
          adminView: AdminChildView.REPOS,
          filter: 'test',
          offset: 25,
        };
        await element._paramsChanged();
        assert.isTrue(repoStub.lastCall.calledWithExactly('test', 25, 25));
      });

      test('latest repos requested are always set', async () => {
        const repoStub = stubRestApi('getRepos');
        const promise = mockPromise<ProjectInfoWithName[]>();
        repoStub.withArgs('filter', 25).returns(promise);

        element.filter = 'test';
        element.reposPerPage = 25;
        element.offset = 0;

        // Repos are not set because the element.filter differs.
        const p = element.legacyGetRepos();
        element.filter = 'filter';
        promise.resolve(reposFiltered);
        await p;
        assert.deepEqual(element.repos, []);
      });

      test('filter is case insensitive', async () => {
        const repoStub = stubRestApi('getRepos');
        const repos = [createRepo('aSDf', 0)];
        repoStub.withArgs('asdf', 25).returns(Promise.resolve(repos));

        element.filter = 'asdf';
        element.reposPerPage = 25;
        element.offset = 0;

        await element.legacyGetRepos();
        assert.equal(element.repos.length, 1);
      });

      test('display repos by query search', async () => {
        const repoStub = stubRestApi('getRepos');
        const repos = [createRepo('test', 0)];
        repoStub.withArgs('inname:test', 25).returns(Promise.resolve(repos));
        element.filter = 'inname:test';
        element.reposPerPage = 25;
        element.offset = 0;
        await element.legacyGetRepos();
        assert.equal(element.repos.length, 1);
      });
    });

    suite('loading', () => {
      test('correct contents are displayed', async () => {
        assert.isTrue(element.loading);
        assert.equal(element.computeLoadingClass(element.loading), 'loading');
        assert.equal(
          getComputedStyle(
            queryAndAssert<HTMLTableRowElement>(element, '#loading')
          ).display,
          'block'
        );

        element.loading = false;
        element.repos = createRepoList('test', 25);

        await element.updateComplete;
        assert.equal(element.computeLoadingClass(element.loading), '');
        assert.equal(
          getComputedStyle(
            queryAndAssert<HTMLTableRowElement>(element, '#loading')
          ).display,
          'none'
        );
      });
    });

    suite('create new', () => {
      test('handleCreateClicked called when create-clicked fired', () => {
        const handleCreateClickedStub = sinon.stub(
          element,
          'handleCreateClicked'
        );
        queryAndAssert<GrListView>(element, 'gr-list-view').dispatchEvent(
          new CustomEvent('create-clicked', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateClickedStub.called);
      });

      test('handleCreateClicked opens modal', () => {
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createRepoModal'),
          'showModal'
        );
        element.handleCreateClicked();
        assert.isTrue(openStub.called);
      });

      test('handleCreateRepo called when confirm fired', () => {
        const handleCreateRepoStub = sinon.stub(element, 'handleCreateRepo');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: false,
          })
        );
        assert.isTrue(handleCreateRepoStub.called);
      });

      test('handleCloseCreate called when cancel fired', () => {
        const handleCloseCreateStub = sinon.stub(element, 'handleCloseCreate');
        queryAndAssert<GrDialog>(element, '#createDialog').dispatchEvent(
          new CustomEvent('cancel', {
            composed: true,
            bubbles: false,
          })
        );
        assert.isTrue(handleCloseCreateStub.called);
      });
    });
  });
});
