/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import {KnownExperimentId} from '../../../services/flags/flags';
import {stubFlags as stubExperimentFlags} from '../../../test/test-utils';
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-admin-view';
import {GrAdminView} from './gr-admin-view';
import {fixture, html, waitUntil} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
// Until https://github.com/modernweb-dev/web/issues/2804 is fixed
// @ts-ignore
import {visualDiff} from '@web/test-runner-visual-regression';
import {LitElement} from 'lit';
import type {MdTabs} from '@material/web/tabs/tabs';
import {testResolver} from '../../../test/common-test-setup';
import {
  createAccountDetailWithId,
  createAccountWithId,
  createConfig,
  createGroupAuditEventInfo,
  createGroupInfo,
  createInheritedBoolean,
  createServerInfo,
} from '../../../test/test-data-generators';
import {
  queryAndAssert,
  stubRestApi,
  visualDiffDarkTheme,
} from '../../../test/test-utils';
import {
  ConfigInfo,
  DashboardId,
  EmailAddress,
  GitRef,
  GroupAuditEventType,
  GroupId,
  GroupInfo,
  GroupName,
  ProjectInfoWithName,
  RepoName,
  ServerInfo,
  Timestamp,
  UrlEncodedRepoName,
} from '../../../types/common';
import {LabelDefinitionInfoFunction} from '../../../api/rest-api';
import {
  PermissionAction,
  RepoState,
  SubmitType,
} from '../../../constants/constants';
import {
  AdminChildView,
  AdminViewState,
  createAdminUrl,
} from '../../../models/views/admin';
import {GroupDetailView, GroupViewState} from '../../../models/views/group';
import {RepoDetailView, RepoViewState} from '../../../models/views/repo';
import {GerritView} from '../../../services/router/router-model';
import {pluginLoaderToken} from '../../shared/gr-js-api-interface/gr-plugin-loader';
import {GrServerInfo} from '../gr-server-info/gr-server-info';
import {GrRepoList} from '../gr-repo-list/gr-repo-list';

const REPO = 'gerrit' as RepoName;
const GROUP_ID = '6a1e70e1a88782771a91808c8af9bbb7a9871389' as GroupId;
const GROUP_NAME = 'Administrators' as GroupName;
const REVISION = '9c9d08a438e55e52f33b608415e6dddd9b18550d';
const DATE = '2025-01-15 12:00:00.000000000' as Timestamp;

const group: GroupInfo = {
  ...createGroupInfo(GROUP_ID),
  name: GROUP_NAME,
  description: 'Gerrit Site Administrators',
  owner: 'Administrators',
  owner_id: GROUP_ID,
  group_id: 1,
  options: {visible_to_all: true},
};

const reviewers: GroupInfo = {
  ...createGroupInfo('7ca042f4d5847936fcb90ca91057673157fd06fc'),
  name: 'Reviewers' as GroupName,
  description: 'Users who review changes',
  options: {visible_to_all: true},
};

const serviceUsers: GroupInfo = {
  ...createGroupInfo('8ca042f4d5847936fcb90ca91057673157fd06fc'),
  name: 'Service Users' as GroupName,
  description: 'Accounts used for automated tasks',
  options: {visible_to_all: false},
};

const admin = {
  ...createAccountDetailWithId(1000001),
  name: 'Jane Roe',
  username: 'jane',
  email: 'jane@example.com' as EmailAddress,
  registered_on: DATE,
};
const member = {
  ...createAccountWithId(1000002),
  name: 'Alex Smith',
  username: 'alex',
  email: 'alex@example.com' as EmailAddress,
};

function createRepository(
  name: string,
  description: string,
  state = RepoState.ACTIVE
): ProjectInfoWithName {
  return {
    name: name as RepoName,
    id: encodeURIComponent(name) as UrlEncodedRepoName,
    description,
    state,
    web_links: [{name: 'gitiles', url: `https://example.com/${name}`}],
  };
}

function createRepositoryConfig(): ConfigInfo {
  return {
    ...createConfig(),
    description: 'Gerrit code review and repository management.',
    state: RepoState.ACTIVE,
    use_contributor_agreements: createInheritedBoolean(),
    use_content_merge: createInheritedBoolean(true),
    use_signed_off_by: createInheritedBoolean(),
    create_new_change_for_all_not_in_target: createInheritedBoolean(),
    require_change_id: createInheritedBoolean(true),
    enable_signed_push: createInheritedBoolean(),
    require_signed_push: createInheritedBoolean(),
    reject_implicit_merges: createInheritedBoolean(),
    max_object_size_limit: {configured_value: '10m'},
    submit_type: SubmitType.MERGE_IF_NECESSARY,
    actions: {
      gc: {enabled: true, label: 'Run GC', title: 'Run garbage collection'},
    },
  };
}

function createServerConfig(): ServerInfo {
  const config = createServerInfo();
  return {
    ...config,
    download: {
      ...config.download,
      schemes: {
        https: {
          url: 'https://review.example.com/${project}',
          is_auth_required: false,
          is_auth_supported: true,
          commands: 'git clone',
          clone_commands: {
            Clone: 'git clone https://review.example.com/gerrit',
          },
        },
      },
    },
    metadata: [
      {name: 'server.version', value: '3.13.0', description: 'Gerrit version'},
      {
        name: 'server.name',
        value: 'Gerrit Code Review',
        description: 'Server display name',
      },
      {
        name: 'server.documentation',
        value: 'Documentation',
        description: 'Administrator documentation',
        web_links: [{name: 'Documentation', url: 'https://example.com/docs'}],
      },
    ],
  };
}

function createCodeReview() {
  return {
    values: {
      '-2': 'Do not submit',
      '-1': 'Needs work',
      '0': 'No score',
      '+1': 'Looks good',
      '+2': 'Approved',
    },
    default_value: 0,
  };
}

function stubAdminApis() {
  // Register each API once. The admin shell and child pages share these mocks.
  stubRestApi('getAccount').resolves(admin);
  stubRestApi('getLoggedIn').resolves(true);
  stubRestApi('getAccountCapabilities').resolves({
    administrateServer: true,
    createGroup: true,
    createProject: true,
    viewPlugins: true,
    deleteGroup: true,
  });
  stubRestApi('getIsAdmin').resolves(true);
  stubRestApi('getIsGroupOwner').resolves(true);
  stubRestApi('getConfig').resolves(createServerConfig());
  stubRestApi('getProjectConfig').callsFake(async () =>
    createRepositoryConfig()
  );
  stubRestApi('getRepos').resolves([
    createRepository('All-Projects', 'Configuration inherited by all projects'),
    createRepository('All-Users', 'User preferences and account data'),
    createRepository(REPO, 'Gerrit code review'),
    createRepository('plugins/reviewers', 'Reviewer suggestions'),
    createRepository(
      'archive/legacy',
      'Archived repository',
      RepoState.READ_ONLY
    ),
  ]);
  stubRestApi('getRepo').resolves({
    ...createRepository(REPO, 'Gerrit code review'),
    labels: {'Code-Review': createCodeReview()},
  });
  const access = {
    revision: REVISION,
    inherits_from: {
      id: 'All-Projects' as UrlEncodedRepoName,
      name: 'All-Projects' as RepoName,
    },
    local: {
      'refs/heads/*': {
        permissions: {
          read: {rules: {[GROUP_ID]: {action: PermissionAction.ALLOW}}},
          push: {rules: {[GROUP_ID]: {action: PermissionAction.ALLOW}}},
          'label-Code-Review': {
            label: 'Code-Review',
            rules: {
              [GROUP_ID]: {action: PermissionAction.ALLOW, min: -2, max: 2},
            },
          },
        },
      },
      'refs/meta/config': {
        permissions: {
          read: {rules: {[GROUP_ID]: {action: PermissionAction.ALLOW}}},
        },
      },
    },
    owner_of: ['refs/*'] as GitRef[],
    groups: {
      [GROUP_ID]: {
        id: GROUP_ID,
        name: GROUP_NAME,
        url: `/admin/groups/${GROUP_ID}`,
      },
    },
    config_web_links: [
      {name: 'gitiles', url: 'https://example.com/gerrit/+/refs/meta/config'},
    ],
    is_owner: true,
    can_upload: true,
    can_add: true,
  };
  stubRestApi('getRepoAccess').resolves({[REPO]: access});
  stubRestApi('getRepoAccessRights').resolves(access);
  stubRestApi('getCapabilities').resolves({});
  stubRestApi('getRepoBranches').resolves([
    {ref: 'HEAD' as GitRef, revision: 'refs/heads/master'},
    {ref: 'refs/meta/config' as GitRef, revision: REVISION},
    {ref: 'refs/heads/master' as GitRef, revision: REVISION, can_delete: false},
    {
      ref: 'refs/heads/stable-3.13' as GitRef,
      revision: REVISION,
      can_delete: true,
    },
  ]);
  stubRestApi('getRepoTags').resolves([
    {
      ref: 'refs/tags/v3.13.0' as GitRef,
      revision: REVISION,
      can_delete: true,
      message: 'Gerrit 3.13.0',
      tagger: {name: admin.name, email: admin.email, date: DATE},
    },
    {ref: 'refs/tags/v3.12.0' as GitRef, revision: REVISION, can_delete: false},
  ]);
  stubRestApi('getRepoDashboards').resolves([
    {
      id: 'default:open' as DashboardId,
      project: REPO,
      defining_project: REPO,
      ref: 'default',
      path: 'open',
      title: 'Open Changes',
      description: 'Recently opened changes.',
      url: '/dashboard/?title=Open+Changes',
      sections: [
        {name: 'Open Changes', query: 'status:open project:${project}'},
      ],
    },
    {
      id: 'default:review' as DashboardId,
      project: REPO,
      defining_project: 'All-Projects' as RepoName,
      ref: 'default',
      path: 'review',
      title: 'Review Queue',
      description: 'Changes awaiting review.',
      url: '/dashboard/?title=Review+Queue',
      sections: [{name: 'Needs Review', query: 'status:open -is:wip'}],
    },
  ]);
  stubRestApi('getRepoLabels').resolves([
    {
      name: 'Code-Review',
      project_name: REPO,
      description: 'Quality of the proposed change',
      function: LabelDefinitionInfoFunction.NoBlock,
      ...createCodeReview(),
      copy_condition: 'changekind:NO_CODE_CHANGE',
      can_override: true,
    },
    {
      name: 'Verified',
      project_name: REPO,
      description: 'Build and test results',
      function: LabelDefinitionInfoFunction.NoBlock,
      values: {'-1': 'Failed', '0': 'No score', '+1': 'Passed'},
      default_value: 0,
      can_override: true,
    },
  ]);
  stubRestApi('getRepoSubmitRequirements').resolves([
    {
      name: 'Code-Review',
      description: 'A change must be approved before submission.',
      submittability_expression:
        'label:Code-Review=MAX AND -label:Code-Review=MIN',
      allow_override_in_child_projects: true,
    },
    {
      name: 'Verified',
      description: 'Build and tests must pass.',
      submittability_expression: 'label:Verified=MAX AND -label:Verified=MIN',
      allow_override_in_child_projects: false,
    },
  ]);
  stubRestApi('getRepoSubmitRequirementTemplates').resolves([]);
  stubRestApi('getGroups').resolves({
    Administrators: group,
    Reviewers: reviewers,
    'Service Users': serviceUsers,
  });
  stubRestApi('getGroupConfig').resolves(group);
  stubRestApi('getGroupMembers').resolves([admin, member]);
  stubRestApi('getIncludedGroup').resolves([reviewers, serviceUsers]);
  stubRestApi('getGroupAuditLog').resolves([
    {
      ...createGroupAuditEventInfo(GroupAuditEventType.ADD_USER),
      type: GroupAuditEventType.ADD_USER,
      date: DATE,
      user: admin,
      member,
    },
    {
      ...createGroupAuditEventInfo(GroupAuditEventType.ADD_GROUP),
      type: GroupAuditEventType.ADD_GROUP,
      date: DATE,
      user: admin,
      member: reviewers,
    },
  ]);
  stubRestApi('getPlugins').resolves({
    'download-commands': {
      id: 'download-commands',
      version: '3.13.0',
      api_version: '3.13',
      disabled: false,
    },
    gitiles: {
      id: 'gitiles',
      version: '3.13.0',
      api_version: '3.13',
      index_url: '/plugins/gitiles/',
      disabled: false,
    },
    reviewers: {id: 'reviewers', version: '3.13.0', disabled: true},
  });
}

type Screen = {
  name: string;
  tag: string;
  state: AdminViewState | RepoViewState | GroupViewState;
};

const screens: Screen[] = [
  ...(
    [
      ['repositories', 'gr-repo-list', AdminChildView.REPOS],
      ['groups', 'gr-admin-group-list', AdminChildView.GROUPS],
      ['server-info', 'gr-server-info', AdminChildView.SERVER_INFO],
      ['plugins', 'gr-plugin-list', AdminChildView.PLUGINS],
    ] as const
  ).map(([name, tag, adminView]): Screen => {
    return {
      name,
      tag,
      state: {view: GerritView.ADMIN, adminView},
    };
  }),
  ...(
    [
      ['general', 'gr-repo', RepoDetailView.GENERAL],
      ['access', 'gr-repo-access', RepoDetailView.ACCESS],
      ['commands', 'gr-repo-commands', RepoDetailView.COMMANDS],
      ['branches', 'gr-repo-detail-list', RepoDetailView.BRANCHES],
      ['tags', 'gr-repo-detail-list', RepoDetailView.TAGS],
      ['dashboards', 'gr-repo-dashboards', RepoDetailView.DASHBOARDS],
      [
        'submit-requirements',
        'gr-repo-submit-requirements',
        RepoDetailView.SUBMIT_REQUIREMENTS,
      ],
      ['labels', 'gr-repo-labels', RepoDetailView.LABELS],
    ] as const
  ).map(([name, tag, detail]): Screen => {
    return {
      name: `repo-${name}`,
      tag,
      state: {view: GerritView.REPO, repo: REPO, detail},
    };
  }),
  ...(
    [
      ['general', 'gr-group', undefined],
      ['members', 'gr-group-members', GroupDetailView.MEMBERS],
      ['audit-log', 'gr-group-audit-log', GroupDetailView.LOG],
    ] as const
  ).map(([name, tag, detail]): Screen => {
    return {
      name: `group-${name}`,
      tag,
      state: {view: GerritView.GROUP, groupId: GROUP_ID, detail},
    };
  }),
];

setup(() => {
  stubExperimentFlags('isEnabled')
    .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
    .returns(true);
});

suite('gr-admin-view screenshot tests', () => {
  let element: GrAdminView;
  let previousViewport: {width: number; height: number};

  setup(() => {
    previousViewport = {width: window.innerWidth, height: window.innerHeight};
    stubAdminApis();
    sinon
      .stub(testResolver(pluginLoaderToken), 'awaitPluginsLoaded')
      .resolves();
  });

  teardown(async () => {
    await setViewport(previousViewport);
  });

  function nextFrame() {
    return new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
  }

  async function settle() {
    await element.updateComplete;
    await document.fonts.ready;
    await nextFrame();
    await nextFrame();
    await element.updateComplete;
  }

  async function settleMobileNavigation(state: Screen['state']) {
    if (window.matchMedia('screen and (width > 53em)').matches) return;

    const root = element.shadowRoot!;
    const adminView =
      state.view === GerritView.ADMIN
        ? state.adminView
        : state.view === GerritView.REPO
        ? AdminChildView.REPOS
        : AdminChildView.GROUPS;
    const current = state.view === GerritView.ADMIN ? 'page' : 'location';
    await waitUntil(() => {
      const nav = root.querySelector<HTMLElement>('.bottomNavigation');
      const selected = nav?.querySelector<HTMLAnchorElement>(
        `a[aria-current="${current}"]`
      );
      return (
        !!nav?.clientWidth &&
        !!nav.clientHeight &&
        selected?.getAttribute('href') === createAdminUrl({adminView})
      );
    }, 'Mobile bottom navigation did not become visible with the selected destination');

    // Top-level administration pages use bottom navigation without subsection tabs.
    if (state.view === GerritView.ADMIN) return;

    // CSS grid positions the tab bar without moving it out of its home.
    await waitUntil(() => {
      const bar = root.querySelector('#adminTabHome > #adminTabBar');
      const viewport = root.querySelector<HTMLElement>('#adminTabViewport');
      return !!bar && !!viewport?.clientWidth;
    }, 'Mobile tab bar did not become visible');

    const viewport = queryAndAssert<HTMLElement>(element, '#adminTabViewport');
    const strip = queryAndAssert<HTMLElement>(element, '.mobileTabs');
    const tabs = root.querySelector<MdTabs>('md-tabs.mobileTabs');
    if (tabs) {
      await tabs.updateComplete;
      await waitUntil(
        () =>
          tabs.tabs.length > 0 &&
          tabs.tabs[tabs.activeTabIndex]?.classList.contains('currentTab') ===
            true
      );
      await Promise.all(tabs.tabs.map(tab => tab.updateComplete));
      await tabs.updateComplete;
    }

    // Wait for ResizeObserver and scrollActiveTabIntoView() to finish.
    // Do not manually scroll or reposition the bar in a screenshot test.
    const selected = strip.querySelector<HTMLElement>('.currentTab, .active');
    if (selected) {
      await waitUntil(() => {
        const bounds = viewport.getBoundingClientRect();
        const tab = selected.getBoundingClientRect();
        if (tab.width > bounds.width) {
          return tab.right > bounds.left && tab.left < bounds.right;
        }
        return tab.left >= bounds.left - 1 && tab.right <= bounds.right + 1;
      });
    }

    // Observe the actual layout rather than relying on an arbitrary delay.
    // The active tab and its scroll position must be stable across successive layout checks.
    let previous = '';
    let stableFrames = 0;
    await waitUntil(() => {
      const bounds = viewport.getBoundingClientRect();
      const tab = selected?.getBoundingClientRect();
      const current = JSON.stringify([
        bounds.x,
        bounds.y,
        bounds.width,
        bounds.height,
        viewport.scrollLeft,
        viewport.scrollWidth,
        tab?.x,
        tab?.y,
        tab?.width,
        tab?.height,
      ]);
      stableFrames = current === previous ? stableFrames + 1 : 0;
      previous = current;
      return stableFrames >= 2;
    });
  }

  async function openScreen(screen: Screen) {
    element = await fixture<GrAdminView>(html`<gr-admin-view></gr-admin-view>`);
    await waitUntil(() => !!element.filteredLinks?.length);
    await settle();
    const state = screen.state;
    element.view = state.view;
    switch (state.view) {
      case GerritView.ADMIN:
        element.adminViewState = state;
        await element.reload();
        break;
      case GerritView.REPO:
        element.repoViewState = state;
        element.needsReload();
        await element.reload();
        break;
      case GerritView.GROUP:
        element.groupViewState = state;
        element.needsReload();
        await element.updateComplete;
        // computeGroupName() is called automatically by willUpdate().
        await waitUntil(
          () =>
            element.groupName === GROUP_NAME &&
            !!element.subsectionLinks?.length
        );
        break;
    }
    await element.updateComplete;
    const page = queryAndAssert<LitElement>(element, screen.tag);
    if (page instanceof GrServerInfo) {
      page.serverInfo = createServerConfig();
    }
    await page.updateComplete;
    // All data-loading pages expose a reactive loading state at runtime,
    // even where it is private/protected in their TypeScript declaration.
    await waitUntil(() => Reflect.get(page, 'loading') !== true);
    // The repo list normally receives this capability from UserModel.
    // Set it explicitly for a deterministic administrator screenshot.
    if (page instanceof GrRepoList) page.createNewCapability = true;
    await page.updateComplete;
    await settle();
    await settleMobileNavigation(state);
    await settle();
  }

  for (const screen of screens) {
    for (const viewport of [
      {name: 'desktop', width: 1280, height: 900},
      {name: 'mobile', width: 390, height: 844},
    ]) {
      test(`${screen.name} ${viewport.name}`, async () => {
        await setViewport({width: viewport.width, height: viewport.height});
        await waitUntil(
          () =>
            window.matchMedia('screen and (width > 53em)').matches ===
            (viewport.name === 'desktop')
        );
        await nextFrame();
        await openScreen(screen);
        const name = `gr-admin-view-${screen.name}-${viewport.name}`;
        await visualDiff(element, name);
        await visualDiffDarkTheme(element, name);
      });
    }
  }
});
