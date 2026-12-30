/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo-commands';
import {GrRepoCommands} from './gr-repo-commands';
import {
  addListenerForTest,
  mockPromise,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {GrDialog} from '../../shared/gr-dialog/gr-dialog';
import {PageErrorEvent} from '../../../types/events';
import {BranchName, RepoName} from '../../../types/common';
import {GrCreateChangeDialog} from '../gr-create-change-dialog/gr-create-change-dialog';
import {GrCreateFileEditDialog} from '../gr-create-change-dialog/gr-create-file-edit-dialog';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html} from '@open-wc/testing';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo-commands tests', () => {
  let element: GrRepoCommands;
  let repoStub: sinon.SinonStub;

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      repoStub = stubRestApi('getProjectConfig').resolves(undefined);
      element = await fixture(html`<gr-repo-commands></gr-repo-commands>`);
      await Promise.all(
        Array.from(
          element.shadowRoot!.querySelectorAll<GrButton>('gr-button'),
          button => button.updateComplete
        )
      );
    });

    test('render', () => {
      // Keep the text nodes identical to the production templates.
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
        <div class="main commandsPage">
          <header class="pageHeading">
            <gr-icon icon="terminal" aria-hidden="true"></gr-icon>
            <h1 id="Title">Repository Commands</h1>
            <p>Create changes, manage configuration and maintain this repository.</p>
          </header>
          <div id="loading" class="loadingMessage" role="status">
            Loading...
          </div>
          <div id="loadedContent" hidden="">
            <div id="form">
              <section class="commandCard" aria-labelledby="changesHeading">
                <header class="cardHeading">
                  <span class="cardIcon" aria-hidden="true">
                    <gr-icon icon="settings"></gr-icon>
                  </span>
                  <h2 id="changesHeading">Changes and configuration</h2>
                </header>
                <div class="commandRow">
                  <div class="commandContent">
                    <h3>Create change</h3>
                    <p>
            Creates an empty work-in-progress change that can be used to edit
            files online and send the modifications for review.
                    </p>
                  </div>
                  <div class="commandActions">
                    <gr-button
                      id="createChange"
                      class="commandButton"
                      primary=""
                      aria-disabled="false"
                      role="button"
                      tabindex="0"
                    >
                      <span class="buttonContent">
                        <gr-icon icon="add" aria-hidden="true"></gr-icon>
                        <span>Create Change</span>
                      </span>
                    </gr-button>
                  </div>
                </div>
                <div class="commandRow">
                  <div class="commandContent">
                    <h3>Edit repository config</h3>
                    <p>
            Creates a work-in-progress change that allows you to edit the
            <code>project.config</code> file in the
            <code>refs/meta/config</code> branch and send the modifications for
            review.
                    </p>
                  </div>
                  <div class="commandActions">
                    <gr-button
                      id="editRepoConfig"
                      class="commandButton secondaryButton"
                      flatten=""
                      aria-disabled="false"
                      role="button"
                      tabindex="0"
                    >
                      <span class="buttonContent">
                        <gr-icon icon="edit" aria-hidden="true"></gr-icon>
                        <span>Edit Repo Config</span>
                      </span>
                    </gr-button>
                  </div>
                </div>
              </section>
              <section class="commandCard pluginCard" aria-labelledby="pluginCommandsHeading">
                <header class="cardHeading">
                  <span class="cardIcon" aria-hidden="true">
                    <gr-icon icon="extension"></gr-icon>
                  </span>
                  <h2 id="pluginCommandsHeading">Additional commands</h2>
                </header>
                <div class="pluginContent">
                  <gr-endpoint-decorator name="repo-command">
                    <gr-endpoint-param name="config"></gr-endpoint-param>
                    <gr-endpoint-param name="repoName"></gr-endpoint-param>
                  </gr-endpoint-decorator>
                </div>
              </section>
            </div>
          </div>
        </div>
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
        <gr-create-file-edit-dialog id="createFileEditDialog">
        </gr-create-file-edit-dialog>
      `
      );
    });

    async function loadRepo() {
      element.repo = 'test' as RepoName;
      await element.updateComplete;
      await waitUntil(
        () => !queryAndAssert<HTMLDivElement>(element, '#loadedContent').hidden
      );
      await Promise.all(
        Array.from(
          element.shadowRoot!.querySelectorAll<GrButton>('gr-button'),
          button => button.updateComplete
        )
      );
    }

    test('shows commands after loading the repository', async () => {
      const loadSpy = sinon.spy(element, 'loadRepo');
      const loading = queryAndAssert<HTMLDivElement>(element, '#loading');
      const content = queryAndAssert<HTMLDivElement>(element, '#loadedContent');
      assert.isFalse(loading.hidden);
      assert.isTrue(content.hidden);
      await loadRepo();
      assert.isTrue(loading.hidden);
      assert.isFalse(content.hidden);
      assert.isTrue(loadSpy.calledOnce);
      assert.isTrue(repoStub.calledWith('test'));
    });

    test('hides plugin card until plugin content is present', async () => {
      await loadRepo();
      const card = queryAndAssert<HTMLElement>(element, '.pluginCard');
      const endpoint = queryAndAssert<HTMLElement>(
        element,
        'gr-endpoint-decorator[name="repo-command"]'
      );
      assert.equal(getComputedStyle(card).display, 'none');
      const plugin = document.createElement('div');
      endpoint.appendChild(plugin);
      assert.notEqual(getComputedStyle(card).display, 'none');
      plugin.remove();
      assert.equal(getComputedStyle(card).display, 'none');
    });

    test('activates file edit dialog only once when createEdit is provided', async () => {
      const dialog = queryAndAssert<GrCreateFileEditDialog>(
        element,
        '#createFileEditDialog'
      );
      const activate = sinon.stub(dialog, 'activate');
      await loadRepo();
      assert.isFalse(activate.called);
      element.createEdit = {branch: 'master' as BranchName, path: 'README.md'};
      await element.updateComplete;
      assert.isTrue(activate.calledOnce);
      assert.equal(dialog.branch, 'master');
      assert.equal(dialog.path, 'README.md');
      element.createEdit = {branch: 'master' as BranchName, path: 'LICENSE'};
      await element.updateComplete;
      assert.isTrue(activate.calledOnce);
    });

    suite('create new change dialog', () => {
      test('createNewChange opens modal', () => {
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createChangeModal'),
          'showModal'
        );
        element.createNewChange();
        assert.isTrue(openStub.called);
      });

      test('handleCreateChange called when confirm fired', () => {
        const handleCreateChangeStub = sinon.stub(
          element,
          'handleCreateChange'
        );
        queryAndAssert<GrDialog>(element, '#createChangeDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateChangeStub.called);
      });

      test('handleCloseCreateChange called when cancel fired', () => {
        const handleCloseCreateChangeStub = sinon.stub(
          element,
          'handleCloseCreateChange'
        );
        queryAndAssert<GrDialog>(element, '#createChangeDialog').dispatchEvent(
          new CustomEvent('cancel', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCloseCreateChangeStub.called);
      });

      test('create button opens modal', async () => {
        await loadRepo();
        const modal = queryAndAssert<HTMLDialogElement>(
          element,
          '#createChangeModal'
        );
        queryAndAssert<GrButton>(element, '#createChange').click();
        assert.isTrue(modal.open);
        element.handleCloseCreateChange();
        assert.isFalse(modal.open);
      });

      test('confirm requires both branch and subject', async () => {
        const child = queryAndAssert<GrCreateChangeDialog>(
          element,
          '#createNewChangeModal'
        );
        const dialog = queryAndAssert<GrDialog>(element, '#createChangeDialog');
        const notify = async () => {
          child.dispatchEvent(new CustomEvent('can-create-change'));
          await element.updateComplete;
        };
        child.branch = 'master' as BranchName;
        child.subject = '';
        await notify();
        assert.isTrue(dialog.disabled);
        child.subject = 'Test change';
        await notify();
        assert.isFalse(dialog.disabled);
        child.branch = '' as BranchName;
        await notify();
        assert.isTrue(dialog.disabled);
        child.branch = 'master' as BranchName;
        child.subject = '';
        await notify();
        assert.isTrue(dialog.disabled);
      });

      test('create button is disabled while creating a change', async () => {
        await loadRepo();
        const child = queryAndAssert<GrCreateChangeDialog>(
          element,
          '#createNewChangeModal'
        );
        const pending = mockPromise<void>();
        const create: sinon.SinonStub = sinon.stub(child, 'handleCreateChange');
        create.returns(pending);
        const button = queryAndAssert<GrButton>(element, '#createChange');
        element.createNewChange();
        element.handleCreateChange();
        await element.updateComplete;
        assert.isTrue(create.calledOnce);
        assert.isTrue(button.loading);
        assert.isTrue(button.disabled);
        assert.isFalse(
          queryAndAssert<HTMLDialogElement>(element, '#createChangeModal').open
        );
        pending.resolve();
        await pending;
        await element.updateComplete;
        assert.isFalse(button.loading);
        assert.isFalse(button.disabled);
      });
    });

    suite('edit repo config', () => {
      let createChangeStub: sinon.SinonStub;
      let handleSpy: sinon.SinonSpy;
      let alertStub: sinon.SinonStub;

      setup(async () => {
        createChangeStub = stubRestApi('createChange');
        handleSpy = sinon.spy(element, 'handleEditRepoConfig');
        alertStub = sinon.stub();
        element.addEventListener('show-alert', alertStub);
        await loadRepo();
      });

      test('successful creation of change', async () => {
        const change = {_number: 1, project: 'test' as RepoName};
        const pending = mockPromise<typeof change>();
        createChangeStub.returns(pending);
        queryAndAssert<GrButton>(element, '#editRepoConfig').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );

        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').disabled
        );
        assert.isTrue(
          createChangeStub.calledOnceWithExactly(
            'test',
            'refs/meta/config',
            'Edit Repo Config',
            undefined,
            false,
            true
          )
        );
        pending.resolve(change);
        await handleSpy.lastCall.returnValue;
        await element.updateComplete;

        assert.isTrue(alertStub.called);
        assert.equal(
          alertStub.lastCall.args[0].detail.message,
          'Navigating to change'
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').disabled
        );
      });

      test('unsuccessful creation of change', async () => {
        const pending = mockPromise<undefined>();
        createChangeStub.returns(pending);
        queryAndAssert<GrButton>(element, '#editRepoConfig').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );

        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').disabled
        );
        assert.isTrue(
          createChangeStub.calledOnceWithExactly(
            'test',
            'refs/meta/config',
            'Edit Repo Config',
            undefined,
            false,
            true
          )
        );
        pending.resolve(undefined);
        await handleSpy.lastCall.returnValue;
        await element.updateComplete;

        assert.isTrue(alertStub.called);
        assert.equal(
          alertStub.lastCall.args[0].detail.message,
          'Failed to create change.'
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').disabled
        );
      });
    });

    suite('garbage collection', () => {
      function configureGC(enabled: boolean) {
        repoStub.resolves({
          actions: {
            gc: {enabled, label: 'Run GC', title: 'Run garbage collection'},
          },
        });
      }

      test('maintenance card is absent when GC is not enabled', async () => {
        configureGC(false);
        await loadRepo();
        assert.notExists(element.shadowRoot!.querySelector('#runGC'));
        assert.notExists(
          element.shadowRoot!.querySelector('#maintenanceHeading')
        );
      });

      test('maintenance card uses the configured action label and title', async () => {
        configureGC(true);
        await loadRepo();
        const button = queryAndAssert<GrButton>(element, '#runGC');
        assert.equal(button.title, 'Run garbage collection');
        assert.equal(
          button.querySelector('.buttonContent > span')?.textContent,
          'Run GC'
        );
        assert.isFalse(button.disabled);
      });

      test('successful GC disables the button until the request completes', async () => {
        configureGC(true);
        const pending = mockPromise<Response>();
        const run = stubRestApi('runRepoGC').returns(pending);
        const alert = sinon.stub();
        element.addEventListener('show-alert', alert);
        await loadRepo();
        const button = queryAndAssert<GrButton>(element, '#runGC');
        await button.updateComplete;
        button.click();
        await element.updateComplete;
        assert.isTrue(run.calledOnceWithExactly('test' as RepoName));
        assert.isTrue(button.loading);
        assert.isTrue(button.disabled);
        pending.resolve(new Response(null, {status: 200}));
        await waitUntil(() => !button.loading && !button.disabled);
        assert.isTrue(alert.calledOnce);
        assert.equal(
          alert.firstCall.args[0].detail.message,
          'Garbage collection completed successfully.'
        );
      });

      test('unsuccessful GC does not show the success alert', async () => {
        configureGC(true);
        const pending = mockPromise<Response>();
        const run = stubRestApi('runRepoGC').returns(pending);
        const alert = sinon.stub();
        element.addEventListener('show-alert', alert);
        await loadRepo();
        const button = queryAndAssert<GrButton>(element, '#runGC');
        await button.updateComplete;
        button.click();
        await element.updateComplete;
        assert.isTrue(run.calledOnce);
        assert.isTrue(button.loading);
        pending.resolve(new Response(null, {status: 500}));
        await waitUntil(() => !button.loading && !button.disabled);
        assert.isFalse(alert.called);
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        const loadSpy = sinon.spy(element, 'loadRepo');
        const response = {status: 404} as Response;
        repoStub.callsFake((_repo, errFn) => {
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

        await loadRepo();
        await promise;
        assert.isTrue(loadSpy.calledOnce);
        assert.isTrue(repoStub.calledWith('test'));
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrRepoCommands;
    let repoStub: sinon.SinonStub;

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      element = await fixture(html`<gr-repo-commands></gr-repo-commands>`);
      // Note that this probably does not achieve what it is supposed to, because
      // getProjectConfig() is called as soon as the element is attached, so
      // stubbing it here has not effect anymore.
      repoStub = stubRestApi('getProjectConfig').returns(
        Promise.resolve(undefined)
      );
    });

    test('render', () => {
      assert.shadowDom.equal(
        element,
        /* HTML */ `
          <div class="gr-form-styles main read-only">
            <h1 class="heading-1" id="Title">Repository Commands</h1>
            <div class="loading" id="loading">Loading...</div>
            <div class="loading" id="loadedContent">
              <div id="form">
                <h2 class="heading-2">Create change</h2>
                <div>
                  <p>
                    Creates an empty work-in-progress change that can be used to
                    edit files online and send the modifications for review.
                  </p>
                </div>
                <div>
                  <gr-button aria-disabled="false" role="button" tabindex="0">
                    Create Change
                  </gr-button>
                </div>
                <h2 class="heading-2">Edit repo config</h2>
                <div>
                  <p>
                    Creates a work-in-progress change that allows to edit the
                    <code> project.config </code>
                    file in the
                    <code> refs/meta/config </code>
                    branch and send the modifications for review.
                  </p>
                </div>
                <div>
                  <gr-button
                    aria-disabled="false"
                    id="editRepoConfig"
                    role="button"
                    tabindex="0"
                  >
                    Edit Repo Config
                  </gr-button>
                </div>
                <gr-endpoint-decorator name="repo-command">
                  <gr-endpoint-param name="config"> </gr-endpoint-param>
                  <gr-endpoint-param name="repoName"> </gr-endpoint-param>
                </gr-endpoint-decorator>
              </div>
            </div>
          </div>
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
          <gr-create-file-edit-dialog id="createFileEditDialog">
          </gr-create-file-edit-dialog>
        `,
        {ignoreTags: ['p']}
      );
    });

    suite('create new change dialog', () => {
      test('createNewChange opens modal', () => {
        const openStub = sinon.stub(
          queryAndAssert<HTMLDialogElement>(element, '#createChangeModal'),
          'showModal'
        );
        element.createNewChange();
        assert.isTrue(openStub.called);
      });

      test('handleCreateChange called when confirm fired', () => {
        const handleCreateChangeStub = sinon.stub(
          element,
          'handleCreateChange'
        );
        queryAndAssert<GrDialog>(element, '#createChangeDialog').dispatchEvent(
          new CustomEvent('confirm', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCreateChangeStub.called);
      });

      test('handleCloseCreateChange called when cancel fired', () => {
        const handleCloseCreateChangeStub = sinon.stub(
          element,
          'handleCloseCreateChange'
        );
        queryAndAssert<GrDialog>(element, '#createChangeDialog').dispatchEvent(
          new CustomEvent('cancel', {
            composed: true,
            bubbles: true,
          })
        );
        assert.isTrue(handleCloseCreateChangeStub.called);
      });
    });

    suite('edit repo config', () => {
      let createChangeStub: sinon.SinonStub;
      let handleSpy: sinon.SinonSpy;
      let alertStub: sinon.SinonStub;

      setup(() => {
        createChangeStub = stubRestApi('createChange');
        handleSpy = sinon.spy(element, 'handleEditRepoConfig');
        alertStub = sinon.stub();
        element.repo = 'test' as RepoName;
        element.addEventListener('show-alert', alertStub);
      });

      test('successful creation of change', async () => {
        const change = {_number: '1'};
        createChangeStub.returns(Promise.resolve(change));
        queryAndAssert<GrButton>(element, '#editRepoConfig').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );

        await handleSpy.lastCall.returnValue;
        await element.updateComplete;

        assert.isTrue(alertStub.called);
        assert.equal(
          alertStub.lastCall.args[0].detail.message,
          'Navigating to change'
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );
      });

      test('unsuccessful creation of change', async () => {
        createChangeStub.returns(Promise.resolve(null));
        queryAndAssert<GrButton>(element, '#editRepoConfig').click();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );

        await handleSpy.lastCall.returnValue;
        await element.updateComplete;

        assert.isTrue(alertStub.called);
        assert.equal(
          alertStub.lastCall.args[0].detail.message,
          'Failed to create change.'
        );
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#editRepoConfig').loading
        );
      });
    });

    suite('404', () => {
      test('fires page-error', async () => {
        repoStub.restore();

        element.repo = 'test' as RepoName;

        const response = {status: 404} as Response;
        stubRestApi('getProjectConfig').callsFake((_repo, errFn) => {
          if (errFn !== undefined) {
            errFn(response);
          }
          return Promise.resolve(undefined);
        });

        await element.updateComplete;
        const promise = mockPromise();
        addListenerForTest(document, 'page-error', e => {
          assert.deepEqual((e as PageErrorEvent).detail.response, response);
          promise.resolve();
        });

        element.loadRepo();
        await promise;
      });
    });
  });
});
