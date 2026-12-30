/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import '../../../test/common-test-setup';
import './gr-repo';
import {GrRepo} from './gr-repo';
import {GrRepoPluginConfig} from '../gr-repo-plugin-config/gr-repo-plugin-config';
import {GrPluginConfigArrayEditor} from '../gr-plugin-config-array-editor/gr-plugin-config-array-editor';
import {
  createChange,
  createConfig,
  createDownloadSchemes,
  createInheritedBoolean,
  createServerInfo,
} from '../../../test/test-data-generators';
import {navigationToken} from '../../core/gr-navigation/gr-navigation';
import {assertIsDefined} from '../../../utils/common-util';
import {
  addListenerForTest,
  mockPromise,
  queryAll,
  queryAndAssert,
  stubFlags as stubExperimentFlags,
  stubRestApi,
  waitUntil,
} from '../../../test/test-utils';
import {testResolver} from '../../../test/common-test-setup';
import {
  ConfigInfo,
  GitRef,
  GroupId,
  GroupName,
  InheritedBooleanInfo,
  MaxObjectSizeLimitInfo,
  PluginParameterToConfigParameterInfoMap,
  ProjectAccessInfo,
  RepoAccessInfoMap,
  RepoName,
  UrlEncodedRepoName,
} from '../../../types/common';
import {
  ConfigParameterInfoType,
  InheritedBooleanInfoConfiguredValue,
  PermissionAction,
  RefStorage,
  RepoState,
  SubmitType,
} from '../../../constants/constants';
import {PageErrorEvent} from '../../../types/events';
import {GrButton} from '../../shared/gr-button/gr-button';
import {assert, fixture, html} from '@open-wc/testing';
import {setViewport} from '@web/test-runner-commands';
import {ChangeInfo} from '../../../api/rest-api';
import {MdOutlinedTextField} from '@material/web/textfield/outlined-text-field';
import {GrAutogrowTextarea} from '../../shared/gr-autogrow-textarea/gr-autogrow-textarea';
import {MdOutlinedSelect} from '@material/web/select/outlined-select';
import {MdCheckbox} from '@material/web/checkbox/checkbox';
import {KnownExperimentId} from '../../../services/flags/flags';

suite('gr-repo tests', () => {
  let element: GrRepo;
  let loggedInStub: sinon.SinonStub;
  let repoStub: sinon.SinonStub;
  let repoInfoStub: sinon.SinonStub;

  const repoConf: ConfigInfo = {
    description: 'Access inherited by all other repositories.',
    use_contributor_agreements: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    use_content_merge: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    use_signed_off_by: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    create_new_change_for_all_not_in_target: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    require_change_id: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    enable_signed_push: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    require_signed_push: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    reject_implicit_merges: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    match_author_to_committer_date: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    reject_empty_commit: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    enable_reviewer_by_email: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    private_by_default: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    work_in_progress_by_default: {
      value: false,
      configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
    },
    max_object_size_limit: {},
    commentlinks: {},
    submit_type: SubmitType.MERGE_IF_NECESSARY,
    default_submit_type: {
      value: SubmitType.MERGE_IF_NECESSARY,
      configured_value: SubmitType.INHERIT,
      inherited_value: SubmitType.MERGE_IF_NECESSARY,
    },
  };

  const REPO = 'test-repo';
  const SCHEMES = {
    ...createDownloadSchemes(),
    http: {
      url: 'test',
      is_auth_required: false,
      is_auth_supported: false,
      commands: 'test',
      clone_commands: {clone: 'test'},
    },
    repo: {
      url: 'test',
      is_auth_required: false,
      is_auth_supported: false,
      commands: 'test',
      clone_commands: {clone: 'test'},
    },
    ssh: {
      url: 'test',
      is_auth_required: false,
      is_auth_supported: false,
      commands: 'test',
      clone_commands: {clone: 'test'},
    },
  };

  function getFormFields() {
    return queryAll(
      element,
      'md-outlined-select, gr-autogrow-textarea, md-outlined-text-field'
    );
  }

  suite('modern layout', () => {
    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(true);
      loggedInStub = stubRestApi('getLoggedIn').returns(Promise.resolve(false));
      repoInfoStub = stubRestApi('getRepo').resolves(undefined);
      stubRestApi('getConfig').returns(Promise.resolve(createServerInfo()));
      repoStub = stubRestApi('getProjectConfig').callsFake(() =>
        Promise.resolve(structuredClone(repoConf))
      );
      element = await fixture(html`<gr-repo></gr-repo>`);
    });

    async function loadRepo() {
      if (!element.repo) {
        const load = sinon.spy(element, 'loadRepo');
        try {
          element.repo = REPO as RepoName;
          await element.updateComplete;
          await load.firstCall.returnValue;
        } finally {
          load.restore();
        }
      } else {
        await element.loadRepo();
      }
      await element.updateComplete;
      await Promise.all(
        Array.from(
          queryAll<MdOutlinedSelect>(element, 'md-outlined-select')
        ).map(select => select.updateComplete)
      );
    }

    test('editing configuration does not mutate a cached response', async () => {
      const cached = structuredClone(repoConf);
      const original = structuredClone(cached);
      repoStub.resolves(cached);
      await loadRepo();
      assert.deepEqual(cached, original);
      assert.notStrictEqual(element.repoConfig, cached);
      element.repoConfig!.use_content_merge!.configured_value =
        InheritedBooleanInfoConfiguredValue.TRUE;
      assert.deepEqual(cached, original);
      await loadRepo();
      assert.equal(
        element.repoConfig!.use_content_merge!.configured_value,
        InheritedBooleanInfoConfiguredValue.FALSE
      );
    });

    async function setRefStorage(format: RefStorage, isAdmin = true) {
      await loadRepo();
      await element.updateComplete;
      element.repoConfig = {...element.repoConfig!, ref_storage: format};
      element.isAdmin = isAdmin;
      element.readOnly = false;
      await element.updateComplete;
    }

    test('conversion is hidden for a project owner who is not an administrator', async () => {
      await setRefStorage(RefStorage.FILES, false);
      assert.lengthOf(queryAll(element, '#convertRefStorageBtn'), 0);
    });

    for (const format of [RefStorage.FILES, RefStorage.REFTABLE]) {
      test(`converts from ${format} and reloads configuration`, async () => {
        await setRefStorage(format);
        const target =
          format === RefStorage.FILES ? RefStorage.REFTABLE : RefStorage.FILES;
        const convert = stubRestApi('convertRepoRefStorage').resolves(
          new Response()
        );
        const reload = sinon.stub(element, 'loadRepo').resolves();
        assert.lengthOf(queryAll(element, '#convertRefStorageBtn'), 1);

        await element.handleConvertRefStorageConfirm();

        assert.isTrue(
          convert.calledWithExactly(REPO as RepoName, target, false)
        );
        assert.isTrue(reload.calledOnce);
      });
    }

    test('conversion keeps a backup when the option is checked', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'loadRepo').resolves();
      // Confirm calls dialog.close(), which resets keepBackup via @close. The
      // flag is snapshotted before close, so the conversion still sees backup=true.
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      dialog.showModal();
      await element.updateComplete;
      assert.isTrue(dialog.open);
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, true)
      );
    });

    test('closing the convert dialog resets the backup option', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'loadRepo').resolves();
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      dialog.showModal();
      await element.updateComplete;
      assert.isTrue(dialog.open);
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Dismiss via dialog.close() (the Cancel/ESC path) so @close runs and clears
      // the choice. A later conversion must not inherit a stale keep-backup.
      const closed = new Promise<void>(resolve =>
        dialog.addEventListener('close', () => resolve(), {once: true})
      );
      dialog.close();
      await closed;
      await element.updateComplete;

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, false)
      );
    });

    // textContent preserves the template's newlines/indentation; collapse them.
    function normalizedText(el: Element | null) {
      assertIsDefined(el, 'text element');
      return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    }

    test('convert-to-reftable backup note keeps backup without a failure warning', async () => {
      await setRefStorage(RefStorage.FILES);
      const main = queryAndAssert(element, '#convertRefStorageModal .main');
      assert.include(normalizedText(main), 'removed after conversion');

      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Converting away from files leaves only harmless .old files, so no
      // round-trip failure is claimed.
      assert.include(normalizedText(main), 'kept as a backup');
      assert.include(normalizedText(main), 'Remove it manually');
      assert.notInclude(normalizedText(main), 'will fail');
    });

    test('convert-to-files backup note warns about the blocked round-trip', async () => {
      await setRefStorage(RefStorage.REFTABLE);
      const main = queryAndAssert(element, '#convertRefStorageModal .main');

      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Converting away from reftable leaves the reftable/ dir, which blocks a
      // later conversion back to reftable.
      assert.include(normalizedText(main), 'kept as a backup');
      assert.include(normalizedText(main), 'will fail');
      assert.include(normalizedText(main), 'leftover reftable directory');
    });

    test('opening the convert dialog resets the backup choice', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'loadRepo').resolves();
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;
      assert.isTrue(checkbox.checked);
      assert.isFalse(dialog.open);

      queryAndAssert<GrButton>(element, '#convertRefStorageBtn').click();
      await element.updateComplete;

      assert.isTrue(dialog.open);
      assert.isFalse(checkbox.checked);

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, false)
      );
    });

    test('ordinary config saves omit the read-only ref storage', () => {
      const config = {...repoConf, ref_storage: RefStorage.REFTABLE};
      assert.notProperty(
        element.formatRepoConfigForSave(config),
        'ref_storage'
      );
    });

    test('conversion does not discard unsaved configuration edits', async () => {
      await setRefStorage(RefStorage.FILES);
      element.repoConfig = {
        ...element.repoConfig!,
        ref_storage: RefStorage.FILES,
        description: 'Unsaved description',
      };
      await element.updateComplete;
      const convert = stubRestApi('convertRepoRefStorage');
      assert.isTrue(
        queryAndAssert<GrButton>(element, '#convertRefStorageBtn').hasAttribute(
          'disabled'
        )
      );

      await element.handleConvertRefStorageConfirm();

      assert.isFalse(convert.called);
    });

    test('conversion guards against concurrent calls', async () => {
      await setRefStorage(RefStorage.FILES);
      let resolveConvert: (value: Response) => void = () => {};
      const convert = stubRestApi('convertRepoRefStorage').returns(
        new Promise<Response>(resolve => {
          resolveConvert = resolve;
        })
      );
      sinon.stub(element, 'loadRepo').resolves();

      const first = element.handleConvertRefStorageConfirm();
      const second = element.handleConvertRefStorageConfirm();
      assert.isTrue(convert.calledOnce);

      resolveConvert(new Response());
      await Promise.all([first, second]);
    });

    test('render', async () => {
      await loadRepo();
      // prettier-ignore
      assert.shadowDom.equal(
        element,
        /* HTML */ `
       <div class="gr-form-styles main read-only">
         <div class="info">
           <h1
             class="heading-1"
             id="Title"
           >
             test-repo
           </h1>
           <hr>
           <div>
             <a href="">
               <gr-button
                 aria-disabled="true"
                 disabled=""
                 link=""
                 role="button"
                 tabindex="-1"
               >
                 Browse
               </gr-button>
             </a>
             <a href="/q/project:test-repo">
               <gr-button
                 aria-disabled="false"
                 link=""
                 role="button"
                 tabindex="0"
               >
                 View Changes
               </gr-button>
             </a>
           </div>
         </div>
         <div id="loadedContent">
           <div id="form">
             <div
               aria-labelledby="configurations"
               class="repoCard"
               id="repositoryInformation"
               role="region"
             >
               <header class="cardHeader">
                 <span
                   aria-hidden="true"
                   class="cardIcon"
                 >
                   <gr-icon icon="description">
                   </gr-icon>
                 </span>
                 <div class="cardHeading">
                   <h2
                     class="heading-2"
                     id="configurations"
                   >
                     Repository information
                   </h2>
                   <p>
                     Basic information about this repository.
                   </p>
                 </div>
               </header>
               <div class="informationFields">
                 <div class="descriptionLabel">
                   <h3
                     class="heading-3"
                     id="Description"
                   >
                     Description
                   </h3>
                   <span class="settingHelp">
                     A short description for this repository.
                   </span>
                 </div>
                 <fieldset>
                   <gr-autogrow-textarea
                     aria-label="Repository description"
                     autocomplete="on"
                     class="description"
                     disabled=""
                     id="descriptionInput"
                     placeholder="Describe what this repository is used for…"
                   >
                   </gr-autogrow-textarea>
                 </fieldset>
                 <div>
                   <h3
                     class="heading-3"
                     id="RefStorage"
                   >
                     Ref Storage
                   </h3>
                   <span class="settingHelp">
                     Storage format for repository references.
                   </span>
                 </div>
                 <fieldset class="refStorageFields">
                   <section>
                     <span class="title">
                       Format
                     </span>
                     <span
                       class="value"
                       id="refStorageFormat"
                     >
                       Files
                     </span>
                   </section>
                 </fieldset>
               </div>
             </div>
             <div
               aria-labelledby="Options"
               class="repoCard"
               role="region"
             >
               <header class="cardHeader">
                 <span
                   aria-hidden="true"
                   class="cardIcon"
                 >
                   <gr-icon icon="settings">
                   </gr-icon>
                 </span>
                 <div class="cardHeading">
                   <h2
                     class="heading-2"
                     id="Options"
                   >
                     Repository options
                   </h2>
                   <p>
                     Settings that control the behaviour of this repository.
                   </p>
                 </div>
               </header>
               <fieldset id="options">
                 <section class="settingRow">
                   <span class="title">
                     State
                     <span class="settingHelp">
                       Controls the availability of this repository.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="State"
                       disabled=""
                       id="stateSelect"
                       value="ACTIVE"
                     >
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="ACTIVE"
                       >
                         <div slot="headline">
                           Active
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="READ_ONLY"
                       >
                         <div slot="headline">
                           Read Only
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="HIDDEN"
                       >
                         <div slot="headline">
                           Hidden
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Submit type
                     <span class="settingHelp">
                       How changes are integrated into the target branch.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Submit type"
                       disabled=""
                       id="submitTypeSelect"
                       value="INHERIT"
                     >
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit (Merge if necessary)
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="MERGE_IF_NECESSARY"
                       >
                         <div slot="headline">
                           Merge if necessary
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="FAST_FORWARD_ONLY"
                       >
                         <div slot="headline">
                           Fast forward only
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="REBASE_ALWAYS"
                       >
                         <div slot="headline">
                           Rebase Always
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="REBASE_IF_NECESSARY"
                       >
                         <div slot="headline">
                           Rebase if necessary
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="MERGE_ALWAYS"
                       >
                         <div slot="headline">
                           Merge always
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="CHERRY_PICK"
                       >
                         <div slot="headline">
                           Cherry pick
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Allow content merges
                     <span class="settingHelp">
                       Allow content merges when submitting changes.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Allow content merges"
                       disabled=""
                       id="contentMergeSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Create a new change for every commit not in the target branch
                     <span class="settingHelp">
                       Automatically create a change for commits not in the target branch.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Create a new change for every commit not in the target branch"
                       disabled=""
                       id="newChangeSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Require Change-Id in commit message
                     <span class="settingHelp">
                       Require a Change-Id footer in commit messages.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Require Change-Id in commit message"
                       disabled=""
                       id="requireChangeIdSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section
                   class="repositorySettings settingRow showConfig"
                   id="enableSignedPushSettings"
                 >
                   <span class="title">
                     Enable signed push
                     <span class="settingHelp">
                       Enable support for signed pushes.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Enable signed push"
                       disabled=""
                       id="enableSignedPush"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section
                   class="repositorySettings settingRow showConfig"
                   id="requireSignedPushSettings"
                 >
                   <span class="title">
                     Require signed push
                     <span class="settingHelp">
                       Reject pushes that are not signed.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Require signed push"
                       disabled=""
                       id="requireSignedPush"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Reject implicit merges when changes are uploaded or submitted
                     <span class="settingHelp">
                       Reject implicit merges when changes are uploaded or submitted.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Reject implicit merges when changes are uploaded or submitted"
                       disabled=""
                       id="rejectImplicitMergesSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Enable adding unregistered users as reviewers and CCs on changes
                     <span class="settingHelp">
                       Allow reviewers and CCs to be added by email.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Enable adding unregistered users as reviewers and CCs on changes"
                       disabled=""
                       id="unRegisteredCcSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Set all new changes private by default
                     <span class="settingHelp">
                       Make newly created changes private by default.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Set all new changes private by default"
                       disabled=""
                       id="setAllnewChangesPrivateByDefaultSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Set new changes to "work in progress" by default
                     <span class="settingHelp">
                       Mark newly created changes as work in progress.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Set new changes to &quot;work in progress&quot; by default"
                       disabled=""
                       id="setAllNewChangesWorkInProgressByDefaultSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Maximum Git object size limit
                     <span class="settingHelp">
                       Maximum permitted size of a Git object. Supports bytes and the
            suffixes k, m and g.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-text-field
                       autocomplete=""
                       class="showBlueFocusBorder"
                       data-aria-label="Maximum Git object size limit"
                       disabled=""
                       id="maxGitObjSizeInput"
                       inputmode=""
                       placeholder="Enter size limit…"
                       type="text"
                     >
                     </md-outlined-text-field>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Match authored date with committer date upon submit
                     <span class="settingHelp">
                       Match the author date to the committer date on submit.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Match authored date with committer date upon submit"
                       disabled=""
                       id="matchAuthoredDateWithCommitterDateSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Reject empty commit upon submit
                     <span class="settingHelp">
                       Prevent submission of empty commits.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Reject empty commit upon submit"
                       disabled=""
                       id="rejectEmptyCommitSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
               </fieldset>
             </div>
             <div
               aria-labelledby="ContributorAgreements"
               class="repoCard"
               role="region"
             >
               <header class="cardHeader">
                 <span
                   aria-hidden="true"
                   class="cardIcon"
                 >
                   <gr-icon icon="description">
                   </gr-icon>
                 </span>
                 <div class="cardHeading">
                   <h2
                     class="heading-2"
                     id="ContributorAgreements"
                   >
                     Contributor agreements
                   </h2>
                   <p>
                     Settings for contributor agreements and commit sign-offs.
                   </p>
                 </div>
               </header>
               <fieldset id="agreements">
                 <section class="settingRow">
                   <span class="title">
                     Require a valid contributor agreement to upload
                     <span class="settingHelp">
                       Require a contributor agreement before uploading changes.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Require a valid contributor agreement to upload"
                       disabled=""
                       id="contributorAgreementSelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
                 <section class="settingRow">
                   <span class="title">
                     Require Signed-off-by in commit message
                     <span class="settingHelp">
                       Require a Signed-off-by footer in commit messages.
                     </span>
                   </span>
                   <span class="value">
                     <md-outlined-select
                       data-aria-label="Require Signed-off-by in commit message"
                       disabled=""
                       id="useSignedOffBySelect"
                       value="FALSE"
                     >
                       <md-select-option
                         md-menu-item=""
                         tabindex="0"
                         value="INHERIT"
                       >
                         <div slot="headline">
                           Inherit
                         </div>
                       </md-select-option>
                       <md-select-option
                         md-menu-item=""
                         tabindex="-1"
                         value="TRUE"
                       >
                         <div slot="headline">
                           True
                         </div>
                       </md-select-option>
                       <md-select-option
                         data-aria-selected="true"
                         md-menu-item=""
                         tabindex="0"
                         value="FALSE"
                       >
                         <div slot="headline">
                           False
                         </div>
                       </md-select-option>
                     </md-outlined-select>
                   </span>
                 </section>
               </fieldset>
             </div>
             <gr-endpoint-decorator name="repo-config">
               <gr-endpoint-param name="repoName">
               </gr-endpoint-param>
               <gr-endpoint-param name="readOnly">
               </gr-endpoint-param>
             </gr-endpoint-decorator>
             <div
               aria-label="Configuration actions"
               class="saveActions"
               role="group"
               tabindex="-1"
             >
               <div
                 class="saveStatus"
                 role="status"
               >
                 <gr-icon
                   aria-hidden="true"
                   icon="check_circle"
                 >
                 </gr-icon>
                 No unsaved changes.
               </div>
               <div class="saveButtons">
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   flatten=""
                   id="discardBtn"
                   role="button"
                   tabindex="-1"
                 >
                   <span class="saveButtonContent"><gr-icon aria-hidden="true" icon="undo"></gr-icon><span>Discard</span></span>
                 </gr-button>
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   id="saveReviewBtn"
                   role="button"
                   tabindex="-1"
                 >
                   <span class="saveButtonContent"><gr-icon aria-hidden="true" icon="description"></gr-icon><span>Save For Review</span></span>
                 </gr-button>
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   id="saveBtn"
                   primary=""
                   role="button"
                   tabindex="-1"
                 >
                   <span class="saveButtonContent"><gr-icon aria-hidden="true" icon="save"></gr-icon><span>Save Changes</span></span>
                 </gr-button>
               </div>
             </div>
           </div>
         </div>
       </div>
      `
      );
    });

    test('render loading', async () => {
      const pending = mockPromise<ConfigInfo>();
      repoStub.returns(pending);
      element.repo = REPO as RepoName;
      await element.updateComplete;
      // prettier and shadowDom assert do not agree about span.title wrapping
      assert.shadowDom.equal(
        element,
        /* prettier-ignore */ /* HTML */ `
          <div class="gr-form-styles main read-only">
            <div class="info">
              <h1 class="heading-1" id="Title">test-repo</h1>
              <hr />
              <div>
                <a href="">
                  <gr-button
                    aria-disabled="true"
                    disabled=""
                    link=""
                    role="button"
                    tabindex="-1"
                  >
                    Browse
                  </gr-button>
                </a>
                <a href="/q/project:test-repo">
                  <gr-button
                    aria-disabled="false"
                    link=""
                    role="button"
                    tabindex="0"
                  >
                    View Changes
                  </gr-button>
                </a>
              </div>
            </div>
            <div id="loading">Loading...</div>
          </div>
        `
      );
      pending.resolve(structuredClone(repoConf));
      await waitUntil(() => !element.loading);
    });

    test('_computePluginData', async () => {
      element.repoConfig = {
        ...createConfig(),
        plugin_config: {},
      };
      await element.updateComplete;
      assert.deepEqual(element.computePluginData(), []);

      element.repoConfig.plugin_config = {
        'test-plugin': {
          test: {display_name: 'test plugin', type: 'STRING'},
        } as PluginParameterToConfigParameterInfoMap,
      };
      await element.updateComplete;
      assert.deepEqual(element.computePluginData(), [
        {
          name: 'test-plugin',
          config: {
            test: {
              display_name: 'test plugin',
              type: 'STRING' as ConfigParameterInfoType,
            },
          },
        },
      ]);
    });

    test('handlePluginConfigChanged', async () => {
      const requestUpdateStub = sinon.spy(element, 'requestUpdate');
      element.repoConfig = {
        ...createConfig(),
        plugin_config: {},
      };
      element.handlePluginConfigChanged({
        detail: {
          name: 'test',
          config: {
            test: {display_name: 'test plugin', type: 'STRING'},
          } as PluginParameterToConfigParameterInfoMap,
        },
      });
      await element.updateComplete;

      assert.deepEqual(element.repoConfig.plugin_config!.test, {
        test: {display_name: 'test plugin', type: 'STRING'},
      } as PluginParameterToConfigParameterInfoMap);
      assert.isTrue(requestUpdateStub.called);
    });

    test('render download commands', async () => {
      await loadRepo();
      element.schemesObj = SCHEMES;
      await element.updateComplete;
      const content = queryAndAssert<HTMLDivElement>(
        element,
        '#downloadContent'
      );
      assert.dom.equal(
        content,
        /* HTML */ `
          <div
            id="downloadContent"
            class="repoCard"
            role="region"
            aria-labelledby="download"
          >
            <header class="cardHeader">
              <span class="cardIcon" aria-hidden="true">
                <gr-icon icon="download"></gr-icon>
              </span>
              <div class="cardHeading">
                <h2 class="heading-2" id="download">Download</h2>
                <p>Clone this repository using your preferred protocol.</p>
              </div>
            </header>
            <fieldset>
              <gr-download-commands
                id="downloadCommands"
              ></gr-download-commands>
            </fieldset>
          </div>
        `
      );
    });

    test('form defaults to read only', () => {
      assert.isTrue(element.readOnly);
    });

    test('form defaults to read only when not logged in', async () => {
      await loadRepo();
      assert.isTrue(element.readOnly);
    });

    test('Browse is available when not logged in', async () => {
      const url = 'https://example.com/gitiles/test-repo';
      repoInfoStub.resolves({
        id: REPO as UrlEncodedRepoName,
        web_links: [{name: 'gitiles', url: `  ${url}  `}],
      });
      const accessStub = stubRestApi('getRepoAccess');
      await loadRepo();
      const link = queryAndAssert<HTMLAnchorElement>(element, '.info a');
      assert.equal(link.getAttribute('href'), url);
      const browse = link.querySelector<GrButton>('gr-button')!;
      await browse.updateComplete;
      assert.isFalse(browse.disabled);
      assert.isTrue(element.readOnly);
      assert.isFalse(accessStub.called);
    });

    test('Browse rejects unsafe repository web links', async () => {
      repoInfoStub.resolves({
        id: REPO as UrlEncodedRepoName,
        web_links: [{name: 'gitiles', url: 'javascript:void(0)'}],
      });
      await loadRepo();
      const link = queryAndAssert<HTMLAnchorElement>(element, '.info a');
      assert.equal(link.getAttribute('href'), '');
      const browse = link.querySelector<GrButton>('gr-button')!;
      await browse.updateComplete;
      assert.isTrue(browse.disabled);
    });

    test('form defaults to read only when logged in and not admin', async () => {
      loggedInStub.resolves(true);

      stubRestApi('getRepoAccess').callsFake(() =>
        Promise.resolve({
          'test-repo': {
            revision: 'xxxx',
            local: {
              'refs/*': {
                permissions: {
                  owner: {rules: {xxx: {action: 'ALLOW', force: false}}},
                },
              },
            },
            owner_of: ['refs/*'] as GitRef[],
            groups: {
              xxxx: {
                id: 'xxxx' as GroupId,
                url: 'test',
                name: 'test' as GroupName,
              },
            },
            config_web_links: [{name: 'gitiles', url: 'test'}],
          },
        } as RepoAccessInfoMap)
      );
      await loadRepo();
      assert.isTrue(element.readOnly);
    });

    test('all form elements are disabled when not admin', async () => {
      await loadRepo();
      await element.updateComplete;
      const formFields = getFormFields();
      assert.lengthOf(formFields, 17);
      for (const field of formFields) {
        assert.isTrue(field.hasAttribute('disabled'));
      }
    });

    test('formatBooleanSelect', () => {
      let item: InheritedBooleanInfo = {
        ...createInheritedBoolean(true),
        inherited_value: true,
      };
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit (true)',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);

      item = {...createInheritedBoolean(false), inherited_value: false};
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit (false)',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);

      // For items without inherited values
      item = createInheritedBoolean(false);
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);
    });

    test('fires page-error', async () => {
      repoStub.restore();

      const pageErrorFired = mockPromise();
      const response = {...new Response(), status: 404};
      stubRestApi('getProjectConfig').callsFake((_repo, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        pageErrorFired.resolve();
      });

      element.repo = 'test' as RepoName;
      await pageErrorFired;
      await element.updateComplete;
    });

    suite('admin', () => {
      const testRepoAccess: ProjectAccessInfo = {
        revision: 'xxxx',
        local: {
          'refs/*': {
            permissions: {
              owner: {
                rules: {xxx: {action: PermissionAction.ALLOW, force: false}},
              },
            },
          },
        },
        is_owner: true,
        owner_of: ['refs/*'] as GitRef[],
        groups: {
          xxxx: {
            id: 'xxxx' as GroupId,
            url: 'test',
            name: 'test' as GroupName,
          },
        },
        config_web_links: [{name: 'gitiles', url: 'test'}],
      };
      let getRepoAccessStub: sinon.SinonStub;
      setup(() => {
        loggedInStub.returns(Promise.resolve(true));
        getRepoAccessStub = stubRestApi('getRepoAccess').callsFake(() =>
          Promise.resolve({
            'test-repo': testRepoAccess,
          } as RepoAccessInfoMap)
        );
      });

      test('all form elements are enabled', async () => {
        await loadRepo();
        await element.updateComplete;
        const formFields = getFormFields();
        assert.lengthOf(formFields, 17);
        for (const field of formFields) {
          assert.isFalse(field.hasAttribute('disabled'));
        }
        assert.isFalse(element.loading);
      });

      test('state defaults to Active when the server omits it', async () => {
        await loadRepo();
        await element.updateComplete;
        assert.equal(element.repoConfig!.state, RepoState.ACTIVE);
        assert.equal(
          queryAndAssert<MdOutlinedSelect>(element, '#stateSelect').value,
          RepoState.ACTIVE
        );
      });

      test('state selector offers only Active, Read Only and Hidden', async () => {
        await loadRepo();
        const select = queryAndAssert<MdOutlinedSelect>(
          element,
          '#stateSelect'
        );
        assert.deepEqual(
          Array.from(select.querySelectorAll('md-select-option')).map(option =>
            option.getAttribute('value')
          ),
          [RepoState.ACTIVE, RepoState.READ_ONLY, RepoState.HIDDEN]
        );
      });

      for (const state of [
        RepoState.ACTIVE,
        RepoState.READ_ONLY,
        RepoState.HIDDEN,
      ]) {
        test(`preserves the configured repository state ${state}`, async () => {
          repoStub.resolves({...structuredClone(repoConf), state});
          await loadRepo();
          const select = queryAndAssert<MdOutlinedSelect>(
            element,
            '#stateSelect'
          );
          assert.equal(element.repoConfig!.state, state);
          assert.equal(select.value, state);
          assert.equal(
            element.formatRepoConfigForSave(element.repoConfig).state,
            state
          );
        });
      }

      test('inherited submit type value is calculated correctly', async () => {
        await loadRepo();
        await element.updateComplete;
        const sel = queryAndAssert<MdOutlinedSelect>(
          element,
          '#submitTypeSelect'
        );
        assert.equal(sel.value, 'INHERIT');
        assert.equal(
          sel.querySelector('md-select-option')!.textContent?.trim(),
          'Inherit (Merge if necessary)'
        );
      });

      test('max object size limit input accepts unit suffixes', async () => {
        await loadRepo();
        await element.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        input.value = '5m';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.equal(
          element.formatRepoConfigForSave(element.repoConfig)
            .max_object_size_limit,
          '5m' as MaxObjectSizeLimitInfo
        );
      });

      test('max object size limit displays existing value with unit suffix', async () => {
        repoStub.returns(
          Promise.resolve({
            ...structuredClone(repoConf),
            max_object_size_limit: {
              value: '5242880',
              configured_value: '5m' as MaxObjectSizeLimitInfo,
            },
          })
        );
        await loadRepo();
        await element.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '5m');
      });

      test('convert ref storage', async () => {
        await setRefStorage(RefStorage.FILES);
        const convertStub = stubRestApi('convertRepoRefStorage').returns(
          Promise.resolve(new Response())
        );
        await element.handleConvertRefStorageConfirm();
        assert.isTrue(
          convertStub.calledWithExactly(
            REPO as RepoName,
            RefStorage.REFTABLE,
            false
          )
        );
      });

      test('fields update and save correctly', async () => {
        const configInputObj = {
          description: 'new description',
          use_contributor_agreements: InheritedBooleanInfoConfiguredValue.TRUE,
          use_content_merge: InheritedBooleanInfoConfiguredValue.TRUE,
          use_signed_off_by: InheritedBooleanInfoConfiguredValue.TRUE,
          create_new_change_for_all_not_in_target:
            InheritedBooleanInfoConfiguredValue.TRUE,
          require_change_id: InheritedBooleanInfoConfiguredValue.TRUE,
          enable_signed_push: InheritedBooleanInfoConfiguredValue.TRUE,
          require_signed_push: InheritedBooleanInfoConfiguredValue.TRUE,
          reject_implicit_merges: InheritedBooleanInfoConfiguredValue.TRUE,
          private_by_default: InheritedBooleanInfoConfiguredValue.TRUE,
          work_in_progress_by_default: InheritedBooleanInfoConfiguredValue.TRUE,
          match_author_to_committer_date:
            InheritedBooleanInfoConfiguredValue.TRUE,
          reject_empty_commit: InheritedBooleanInfoConfiguredValue.TRUE,
          max_object_size_limit: '10' as MaxObjectSizeLimitInfo,
          submit_type: SubmitType.FAST_FORWARD_ONLY,
          state: RepoState.READ_ONLY,
          enable_reviewer_by_email: InheritedBooleanInfoConfiguredValue.TRUE,
        };

        const saveStub = stubRestApi('saveRepoConfig').callsFake(() =>
          Promise.resolve(new Response())
        );

        await loadRepo();

        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isTrue(button.hasAttribute('disabled'));
        assert.lengthOf(queryAll(element, '.cardHeading h2.edited'), 0);
        const descriptionInput = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        descriptionInput.value = configInputObj.description;
        descriptionInput.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        const stateSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#stateSelect'
        );
        stateSelect.value = configInputObj.state;
        stateSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const submitTypeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#submitTypeSelect'
        );
        submitTypeSelect.value = configInputObj.submit_type;
        submitTypeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const contentMergeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contentMergeSelect'
        );
        contentMergeSelect.value = configInputObj.use_content_merge;
        contentMergeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const newChangeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#newChangeSelect'
        );
        newChangeSelect.value =
          configInputObj.create_new_change_for_all_not_in_target;
        newChangeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const requireChangeIdSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#requireChangeIdSelect'
        );
        requireChangeIdSelect.value = configInputObj.require_change_id;
        requireChangeIdSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const enableSignedPush = queryAndAssert<MdOutlinedSelect>(
          element,
          '#enableSignedPush'
        );
        enableSignedPush.value = configInputObj.enable_signed_push;
        enableSignedPush.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const requireSignedPush = queryAndAssert<MdOutlinedSelect>(
          element,
          '#requireSignedPush'
        );
        requireSignedPush.value = configInputObj.require_signed_push;
        requireSignedPush.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const rejectImplicitMergesSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#rejectImplicitMergesSelect'
        );
        rejectImplicitMergesSelect.value =
          configInputObj.reject_implicit_merges;
        rejectImplicitMergesSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const setAllnewChangesPrivateByDefaultSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#setAllnewChangesPrivateByDefaultSelect'
          );
        setAllnewChangesPrivateByDefaultSelect.value =
          configInputObj.private_by_default;
        setAllnewChangesPrivateByDefaultSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const setAllNewChangesWorkInProgressByDefaultSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#setAllNewChangesWorkInProgressByDefaultSelect'
          );
        setAllNewChangesWorkInProgressByDefaultSelect.value =
          configInputObj.work_in_progress_by_default;
        setAllNewChangesWorkInProgressByDefaultSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const matchAuthoredDateWithCommitterDateSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#matchAuthoredDateWithCommitterDateSelect'
          );
        matchAuthoredDateWithCommitterDateSelect.value =
          configInputObj.match_author_to_committer_date;
        matchAuthoredDateWithCommitterDateSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const maxGitObjSizeInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        maxGitObjSizeInput.value = String(configInputObj.max_object_size_limit);
        maxGitObjSizeInput.dispatchEvent(
          new Event('input', {
            composed: true,
            bubbles: true,
          })
        );
        const contributorAgreementSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contributorAgreementSelect'
        );
        contributorAgreementSelect.value =
          configInputObj.use_contributor_agreements;
        contributorAgreementSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const useSignedOffBySelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#useSignedOffBySelect'
        );
        useSignedOffBySelect.value = configInputObj.use_signed_off_by;
        useSignedOffBySelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const rejectEmptyCommitSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#rejectEmptyCommitSelect'
        );
        rejectEmptyCommitSelect.value = configInputObj.reject_empty_commit;
        rejectEmptyCommitSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const unRegisteredCcSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#unRegisteredCcSelect'
        );
        unRegisteredCcSelect.value = configInputObj.enable_reviewer_by_email;
        unRegisteredCcSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );

        await element.updateComplete;

        assert.isFalse(button.hasAttribute('disabled'));
        assert.isTrue(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#configurations'
          ).classList.contains('edited')
        );

        assert.lengthOf(queryAll(element, '.cardHeading h2.edited'), 3);
        const formattedObj = element.formatRepoConfigForSave(
          element.repoConfig
        );
        assert.deepEqual(formattedObj, configInputObj);

        await element.handleSaveRepoConfig();
        await element.updateComplete;
        assert.isTrue(button.hasAttribute('disabled'));
        assert.lengthOf(queryAll(element, '.cardHeading h2.edited'), 0);
        assert.isTrue(
          saveStub.lastCall.calledWithExactly(REPO as RepoName, configInputObj)
        );
      });

      test('card headers span the card without overlapping the icon', async () => {
        await loadRepo();
        const card = queryAndAssert(element, '#repositoryInformation');
        const header = queryAndAssert(card, '.cardHeader');
        const icon = queryAndAssert(header, '.cardIcon');
        const heading = queryAndAssert(header, '.cardHeading');
        const cardBounds = card.getBoundingClientRect();
        const headerBounds = header.getBoundingClientRect();
        assert.closeTo(headerBounds.left, cardBounds.left + card.clientLeft, 1);
        assert.closeTo(headerBounds.width, card.clientWidth, 1);
        assert.isAtLeast(
          heading.getBoundingClientRect().left,
          icon.getBoundingClientRect().right
        );
      });

      test('shows the clean and edited save states', async () => {
        await loadRepo();
        const status = queryAndAssert(element, '.saveStatus');
        const actions = queryAndAssert(element, '.saveActions');
        const buttons = () =>
          ['#discardBtn', '#saveReviewBtn', '#saveBtn'].map(id =>
            queryAndAssert<GrButton>(element, id)
          );
        assert.include(normalizedText(status), 'No unsaved changes.');
        assert.isFalse(actions.hasAttribute('data-dirty'));
        assert.notEqual(getComputedStyle(actions).position, 'sticky');
        assert.isTrue(buttons().every(button => button.disabled));

        const description = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        description.value = 'Updated description';
        description.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.include(normalizedText(status), 'You have unsaved changes.');
        assert.isTrue(actions.hasAttribute('data-dirty'));
        queryAndAssert(status, 'gr-icon[icon="edit"]');
        assert.equal(getComputedStyle(actions).position, 'sticky');
        assert.notEqual(getComputedStyle(actions).boxShadow, 'none');
        assert.isAbove(parseFloat(getComputedStyle(actions).borderTopWidth), 0);
        assert.isAbove(
          parseFloat(getComputedStyle(actions).borderTopLeftRadius),
          0
        );
        for (const [id, icon] of [
          ['#discardBtn', 'undo'],
          ['#saveReviewBtn', 'description'],
          ['#saveBtn', 'save'],
        ]) {
          queryAndAssert(actions, `${id} gr-icon[icon="${icon}"]`);
        }
        assert.isTrue(buttons().every(button => !button.disabled));
        const initialViewport = {
          width: window.innerWidth,
          height: window.innerHeight,
        };
        try {
          for (const width of [1400, 390, 320]) {
            await setViewport({width, height: 800});
            const barBounds = actions.getBoundingClientRect();
            for (const button of buttons()) {
              const bounds = button.getBoundingClientRect();
              assert.isAtLeast(bounds.left, barBounds.left - 1);
              assert.isAtMost(bounds.right, barBounds.right + 1);
              assert.isAbove(bounds.height, 0);
            }
          }
        } finally {
          await setViewport(initialViewport);
        }

        description.value = repoConf.description ?? '';
        description.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.include(normalizedText(status), 'No unsaved changes.');
        assert.isFalse(actions.hasAttribute('data-dirty'));
        assert.notEqual(getComputedStyle(actions).position, 'sticky');
        assert.isTrue(buttons().every(button => button.disabled));
      });

      test('reverting an edit clears only its own change indicator', async () => {
        await loadRepo();
        const description = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        const state = queryAndAssert<MdOutlinedSelect>(element, '#stateSelect');
        description.value = 'Changed description';
        description.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        state.value = RepoState.READ_ONLY;
        state.dispatchEvent(new Event('change'));
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert(element, '#configurations').classList.contains(
            'edited'
          )
        );
        assert.isTrue(
          queryAndAssert(element, '#Options').classList.contains('edited')
        );
        assert.isFalse(
          queryAndAssert(element, '#ContributorAgreements').classList.contains(
            'edited'
          )
        );
        description.value = repoConf.description!;
        description.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.isFalse(
          queryAndAssert(element, '#configurations').classList.contains(
            'edited'
          )
        );
        assert.isTrue(
          queryAndAssert(element, '#Options').classList.contains('edited')
        );
        assert.isFalse(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
        state.value = RepoState.ACTIVE;
        state.dispatchEvent(new Event('change'));
        await element.updateComplete;
        assert.lengthOf(queryAll(element, '.dirtyMarker'), 0);
        for (const id of ['saveBtn', 'saveReviewBtn', 'discardBtn']) {
          assert.isTrue(queryAndAssert<GrButton>(element, `#${id}`).disabled);
        }
      });

      test('discard restores all configuration cards without saving', async () => {
        await loadRepo();
        const original = structuredClone(element.repoConfig!);
        const save = stubRestApi('saveRepoConfig');
        const review = stubRestApi('saveRepoConfigForReview');
        const description = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        description.value = 'Unsaved description';
        description.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        const agreement = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contributorAgreementSelect'
        );
        agreement.value = InheritedBooleanInfoConfiguredValue.TRUE;
        agreement.dispatchEvent(new Event('change'));
        const size = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        size.value = 'invalid';
        size.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.lengthOf(queryAll(element, '.cardHeading h2.edited'), 3);
        const discard = queryAndAssert<GrButton>(element, '#discardBtn');
        assert.isFalse(discard.disabled);
        discard.click();
        await waitUntil(() => discard.disabled);
        await element.updateComplete;
        assert.deepEqual(element.repoConfig, original);
        assert.equal(description.value, original.description);
        assert.equal(
          agreement.value,
          InheritedBooleanInfoConfiguredValue.FALSE
        );
        assert.equal(size.value, '');
        assert.isFalse(size.error);
        assert.lengthOf(queryAll(element, '.dirtyMarker'), 0);
        assert.isTrue(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
        assert.isTrue(
          queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled
        );
        assert.isFalse(save.called);
        assert.isFalse(review.called);
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => resolve())
        );
      });

      test('invalid object sizes disable both save actions', async () => {
        await loadRepo();
        const save = stubRestApi('saveRepoConfig');
        const review = stubRestApi('saveRepoConfigForReview');
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        for (const value of [
          '-1',
          '1.5m',
          '5t',
          '2mb',
          '9223372036854775808',
          '8589934592g',
        ]) {
          input.value = value;
          input.dispatchEvent(new Event('input'));
          await element.updateComplete;
          assert.isTrue(input.error, value);
          assert.isTrue(
            queryAndAssert<GrButton>(element, '#saveBtn').disabled,
            value
          );
          assert.isTrue(
            queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled,
            value
          );
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#discardBtn').disabled,
            value
          );
          await element.handleSaveRepoConfig();
          await element.handleSaveRepoConfigForReview(new Event('click'));
        }
        assert.isFalse(save.called);
        assert.isFalse(review.called);
        for (const value of [
          '0',
          '1',
          '5m',
          '2 K',
          '1g',
          '9223372036854775807',
        ]) {
          input.value = value;
          input.dispatchEvent(new Event('input'));
          await element.updateComplete;
          assert.isFalse(input.error, value);
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#saveBtn').disabled,
            value
          );
          assert.isFalse(
            queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled,
            value
          );
        }
        input.value = '';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.isFalse(input.error);
        assert.isTrue(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
      });

      test('blank object size shows the inherited server limit', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          max_object_size_limit: {value: '104857600'},
        });
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '');
        assert.include(
          normalizedText(input.parentElement),
          `Inherited limit: ${(100 * 1024 ** 2).toLocaleString()} bytes`
        );
        assert.notInclude(normalizedText(input.parentElement), 'Effective:');
      });

      test('object size preview distinguishes configured and effective values', async () => {
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        const value = input.parentElement;
        assert.notInclude(normalizedText(value), 'Effective:');
        assert.notInclude(normalizedText(value), 'Inherited limit:');
        assert.notInclude(normalizedText(value), 'Configured:');

        input.value = '5m';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.include(
          normalizedText(value),
          `Configured: ${(5 * 1024 ** 2).toLocaleString()} bytes`
        );
        assert.notInclude(normalizedText(value), 'Effective:');

        input.value = '5mb';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.notInclude(normalizedText(value), 'Configured:');
        assert.notInclude(normalizedText(value), 'Effective:');

        input.value = '0';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.include(normalizedText(value), 'Configured: 0 bytes');
        assert.notInclude(normalizedText(value), 'Effective:');
        assert.notInclude(normalizedText(value), 'Determined after saving');

        input.value = '';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        assert.notInclude(normalizedText(value), 'Configured:');
      });

      test('saved zero shows the inherited server limit', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          max_object_size_limit: {configured_value: '0', value: '104857600'},
        });
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '0');
        assert.include(
          normalizedText(input.parentElement),
          `Inherited limit: ${(100 * 1024 ** 2).toLocaleString()} bytes`
        );
      });

      test('saved zero displays the effective zero returned by the server', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          max_object_size_limit: {configured_value: '0', value: '0'},
        });
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '0');
        assert.include(
          normalizedText(input.parentElement),
          'Effective: 0 bytes'
        );
      });

      test('saved zero without an effective value displays the configured size', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          max_object_size_limit: {configured_value: '0'},
        });
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '0');
        assert.include(
          normalizedText(input.parentElement),
          'Configured: 0 bytes'
        );
      });

      test('saved object size shows the effective server limit', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          max_object_size_limit: {configured_value: '200m', value: '104857600'},
        });
        await loadRepo();
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '200m');
        assert.include(
          normalizedText(input.parentElement),
          `Effective: ${(100 * 1024 ** 2).toLocaleString()} bytes`
        );
      });

      test('plugin settings use the child component layout', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          plugin_config: {
            'test-plugin': {
              setting: {
                type: ConfigParameterInfoType.ARRAY,
                values: ['test value'],
              },
              integration: {
                type: ConfigParameterInfoType.LIST,
                value: 'true',
                permitted_values: ['true', 'false'],
                editable: true,
              },
            },
          },
        });
        await loadRepo();
        element.readOnly = false;
        await element.updateComplete;

        const plugin = queryAndAssert<GrRepoPluginConfig>(
          element,
          'gr-repo-plugin-config'
        );
        await plugin.updateComplete;
        const row = queryAndAssert(plugin, 'section.section');
        const heading = queryAndAssert(plugin, 'h4');
        assert.equal(getComputedStyle(row).display, 'grid');
        assert.equal(getComputedStyle(heading).display, 'none');
        const pluginSelect = queryAndAssert<MdOutlinedSelect>(
          plugin,
          'md-outlined-select'
        );
        const repoSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contributorAgreementSelect'
        );
        await pluginSelect.updateComplete;
        const pluginStyle = getComputedStyle(pluginSelect);
        const repoStyle = getComputedStyle(repoSelect);
        assert.equal(pluginStyle.backgroundColor, repoStyle.backgroundColor);
        assert.equal(pluginStyle.borderRadius, repoStyle.borderRadius);
        assert.equal(pluginStyle.minHeight, repoStyle.minHeight);
        assert.equal(pluginStyle.boxShadow, repoStyle.boxShadow);

        const editor = queryAndAssert<GrPluginConfigArrayEditor>(
          plugin,
          'gr-plugin-config-array-editor'
        );
        await editor.updateComplete;
        const value = queryAndAssert(editor, '.existingItems .row > span');
        assert.equal(getComputedStyle(value).overflowWrap, 'anywhere');
      });

      test('groups non-empty plugins in one card', async () => {
        const config = {
          integration: {
            type: ConfigParameterInfoType.LIST,
            value: 'true',
            permitted_values: ['true', 'false'],
          },
        } as PluginParameterToConfigParameterInfoMap;
        repoStub.resolves({
          ...structuredClone(repoConf),
          plugin_config: {
            'its-phabricator': config,
            'its-jira': structuredClone(config),
            empty: {},
          },
        });
        await loadRepo();

        assert.lengthOf(queryAll(element, '.pluginConfig.repoCard'), 1);
        assert.equal(
          queryAndAssert(element, '#plugins-title').textContent?.trim(),
          'Plugins'
        );
        const headings = queryAll(element, '.pluginSection h3');
        assert.deepEqual(
          Array.from(headings, heading => heading.textContent?.trim()),
          ['its-phabricator', 'its-jira']
        );
        assert.lengthOf(queryAll(element, 'gr-repo-plugin-config'), 2);

        const sections = queryAll(element, '.pluginSection');
        for (const section of sections) {
          const heading = queryAndAssert(section, 'h3');
          const plugin = queryAndAssert<GrRepoPluginConfig>(
            section,
            'gr-repo-plugin-config'
          );
          await plugin.updateComplete;
          assert.equal(
            queryAndAssert(heading, 'gr-icon').getAttribute('icon'),
            'extension'
          );
          const sectionBounds = section.getBoundingClientRect();
          const headingBounds = heading.getBoundingClientRect();
          const pluginBounds = plugin.getBoundingClientRect();

          assert.isAbove(pluginBounds.width, 0);
          assert.isAtLeast(pluginBounds.top, headingBounds.bottom);
          assert.closeTo(
            pluginBounds.left,
            sectionBounds.left + section.clientLeft,
            1
          );
          assert.closeTo(pluginBounds.width, section.clientWidth, 1);
        }
      });

      test('omits the plugins card when no plugin has settings', async () => {
        repoStub.resolves({
          ...structuredClone(repoConf),
          plugin_config: {empty: {}},
        });
        await loadRepo();

        assert.lengthOf(queryAll(element, '.pluginConfig.repoCard'), 0);
      });

      test('tracks unsaved plugin settings independently', async () => {
        const initial = {
          test: {
            display_name: 'Test plugin',
            type: ConfigParameterInfoType.STRING,
            value: 'original',
          },
        } as PluginParameterToConfigParameterInfoMap;
        repoStub.resolves({
          ...structuredClone(repoConf),
          plugin_config: {
            'test-plugin': initial,
            'other-plugin': structuredClone(initial),
          },
        });
        await loadRepo();
        const heading = queryAndAssert(element, '#plugin-test-plugin-title');
        const other = queryAndAssert(element, '#plugin-other-plugin-title');
        const cardHeading = queryAndAssert(element, '#plugins-title');
        assert.isFalse(heading.classList.contains('edited'));
        assert.isFalse(cardHeading.classList.contains('edited'));

        const edited = {test: {...initial.test, value: 'changed'}};
        element.handlePluginConfigChanged({
          detail: {name: 'test-plugin', config: edited},
        });
        await element.updateComplete;

        assert.isTrue(heading.classList.contains('edited'));
        assert.isFalse(other.classList.contains('edited'));
        assert.isTrue(cardHeading.classList.contains('edited'));
        assert.lengthOf(queryAll(element, '.cardHeading h2.edited'), 1);
        assert.isFalse(queryAndAssert<GrButton>(element, '#saveBtn').disabled);

        element.handlePluginConfigChanged({
          detail: {
            name: 'test-plugin',
            config: {
              test: {...initial.test, value: 'original'},
            },
          },
        });
        await element.updateComplete;

        assert.isFalse(heading.classList.contains('edited'));
        assert.isFalse(cardHeading.classList.contains('edited'));
        assert.isTrue(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
      });

      test('failed saves preserve unsaved changes', async () => {
        await loadRepo();
        stubRestApi('saveRepoConfig').resolves(
          new Response(null, {status: 500})
        );
        const input = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        input.value = 'Unsaved description';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        await element.handleSaveRepoConfig();
        await element.updateComplete;
        assert.isTrue(
          queryAndAssert(element, '#configurations').classList.contains(
            'edited'
          )
        );
        assert.isFalse(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
        assert.equal(element.repoConfig?.description, 'Unsaved description');
      });

      test('edits made during a save remain unsaved', async () => {
        await loadRepo();
        const pending = mockPromise<Response>();
        const save = stubRestApi('saveRepoConfig').returns(pending);
        const input = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        input.value = 'First description';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        const saving = element.handleSaveRepoConfig();
        input.value = 'Second description';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        pending.resolve(new Response());
        await saving;
        await element.updateComplete;
        assert.equal(save.firstCall.args[1].description, 'First description');
        assert.equal(element.repoConfig?.description, 'Second description');
        assert.isFalse(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
        assert.isTrue(
          queryAndAssert(element, '#configurations').classList.contains(
            'edited'
          )
        );
        queryAndAssert<GrButton>(element, '#discardBtn').click();
        await waitUntil(
          () => element.repoConfig?.description === 'First description'
        );
        await element.updateComplete;
        assert.isTrue(queryAndAssert<GrButton>(element, '#saveBtn').disabled);
      });

      test('saveReviewBtn visible', async () => {
        await loadRepo();
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(
          element,
          'gr-button#saveReviewBtn'
        );
        assert.isFalse(button.hasAttribute('hidden'));
      });

      test('saveBtn is disabled', async () => {
        getRepoAccessStub.callsFake(() =>
          Promise.resolve({
            'test-repo': {
              ...testRepoAccess,
              require_change_for_config_update: true,
            },
          } as RepoAccessInfoMap)
        );
        await loadRepo();
        await element.updateComplete;
        const input = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        input.value = 'Review-only description';
        input.dispatchEvent(new Event('input'));
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isTrue(button.hasAttribute('disabled'));
        assert.isFalse(
          queryAndAssert<GrButton>(element, '#saveReviewBtn').disabled
        );
      });

      test('saveReviewBtn', async () => {
        let resolver: (value: ChangeInfo | PromiseLike<ChangeInfo>) => void;
        const saveForReviewStub = stubRestApi(
          'saveRepoConfigForReview'
        ).returns(new Promise(r => (resolver = r)));
        resolver!(createChange());
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');

        await loadRepo();
        await element.updateComplete;
        const input = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        input.value = 'New description';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await input.updateComplete;
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isFalse(button.hasAttribute('disabled'));
        queryAndAssert<GrButton>(element, 'gr-button#saveReviewBtn').click();
        await waitUntil(() => setUrlStub.called);
        await element.updateComplete;
        assert.isTrue(saveForReviewStub.called);
        assert.isTrue(setUrlStub.called);
        assert.isTrue(
          setUrlStub.lastCall.args?.[0]?.includes(`${createChange()._number}`)
        );
      });
    });
  });

  suite('legacy layout', () => {
    let element: GrRepo;
    let loggedInStub: sinon.SinonStub;
    let repoStub: sinon.SinonStub;

    const repoConf: ConfigInfo = {
      description: 'Access inherited by all other repositories.',
      use_contributor_agreements: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      use_content_merge: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      use_signed_off_by: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      create_new_change_for_all_not_in_target: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      require_change_id: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      enable_signed_push: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      require_signed_push: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      reject_implicit_merges: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      match_author_to_committer_date: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      reject_empty_commit: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      enable_reviewer_by_email: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      private_by_default: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      work_in_progress_by_default: {
        value: false,
        configured_value: InheritedBooleanInfoConfiguredValue.FALSE,
      },
      max_object_size_limit: {},
      commentlinks: {},
      submit_type: SubmitType.MERGE_IF_NECESSARY,
      default_submit_type: {
        value: SubmitType.MERGE_IF_NECESSARY,
        configured_value: SubmitType.INHERIT,
        inherited_value: SubmitType.MERGE_IF_NECESSARY,
      },
    };

    const REPO = 'test-repo';
    const SCHEMES = {
      ...createDownloadSchemes(),
      http: {
        url: 'test',
        is_auth_required: false,
        is_auth_supported: false,
        commands: 'test',
        clone_commands: {clone: 'test'},
      },
      repo: {
        url: 'test',
        is_auth_required: false,
        is_auth_supported: false,
        commands: 'test',
        clone_commands: {clone: 'test'},
      },
      ssh: {
        url: 'test',
        is_auth_required: false,
        is_auth_supported: false,
        commands: 'test',
        clone_commands: {clone: 'test'},
      },
    };

    function getFormFields() {
      const selects = Array.from(queryAll(element, 'select'));
      const textareas = Array.from(queryAll(element, 'gr-autogrow-textarea'));
      const inputs = Array.from(queryAll(element, 'input'));
      return inputs.concat(textareas).concat(selects);
    }

    setup(async () => {
      stubExperimentFlags('isEnabled')
        .withArgs(KnownExperimentId.ADMIN_MODERN_LAYOUT)
        .returns(false);
      loggedInStub = stubRestApi('getLoggedIn').returns(Promise.resolve(false));
      stubRestApi('getConfig').returns(Promise.resolve(createServerInfo()));
      repoStub = stubRestApi('getProjectConfig').returns(
        Promise.resolve(repoConf)
      );
      element = await fixture(html`<gr-repo></gr-repo>`);
    });

    async function setRefStorage(format: RefStorage, isAdmin = true) {
      element.repo = REPO as RepoName;
      await element.legacyLoadRepo();
      await element.updateComplete;
      element.repoConfig = {...repoConf, ref_storage: format};
      element.isAdmin = isAdmin;
      element.readOnly = false;
      await element.updateComplete;
    }

    test('conversion is hidden for a project owner who is not an administrator', async () => {
      await setRefStorage(RefStorage.FILES, false);
      assert.lengthOf(queryAll(element, '#convertRefStorageBtn'), 0);
    });

    for (const format of [RefStorage.FILES, RefStorage.REFTABLE]) {
      test(`converts from ${format} and reloads configuration`, async () => {
        await setRefStorage(format);
        const target =
          format === RefStorage.FILES ? RefStorage.REFTABLE : RefStorage.FILES;
        const convert = stubRestApi('convertRepoRefStorage').resolves(
          new Response()
        );
        const reload = sinon.stub(element, 'legacyLoadRepo').resolves();
        assert.lengthOf(queryAll(element, '#convertRefStorageBtn'), 1);

        await element.handleConvertRefStorageConfirm();

        assert.isTrue(
          convert.calledWithExactly(REPO as RepoName, target, false)
        );
        assert.isTrue(reload.calledOnce);
      });
    }

    test('conversion keeps a backup when the option is checked', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'legacyLoadRepo').resolves();
      // Confirm calls dialog.close(), which resets keepBackup via @close. The
      // flag is snapshotted before close, so the conversion still sees backup=true.
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      dialog.showModal();
      await element.updateComplete;
      assert.isTrue(dialog.open);
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, true)
      );
    });

    test('closing the convert dialog resets the backup option', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'legacyLoadRepo').resolves();
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      dialog.showModal();
      await element.updateComplete;
      assert.isTrue(dialog.open);
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Dismiss via dialog.close() (the Cancel/ESC path) so @close runs and clears
      // the choice. A later conversion must not inherit a stale keep-backup.
      const closed = new Promise<void>(resolve =>
        dialog.addEventListener('close', () => resolve(), {once: true})
      );
      dialog.close();
      await closed;
      await element.updateComplete;

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, false)
      );
    });

    // textContent preserves the template's newlines/indentation; collapse them.
    function normalizedText(el: Element) {
      return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    }

    test('convert-to-reftable backup note keeps backup without a failure warning', async () => {
      await setRefStorage(RefStorage.FILES);
      const main = queryAndAssert(element, '#convertRefStorageModal .main');
      assert.include(normalizedText(main), 'removed after conversion');

      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Converting away from files leaves only harmless .old files, so no
      // round-trip failure is claimed.
      assert.include(normalizedText(main), 'kept as a backup');
      assert.include(normalizedText(main), 'Remove it manually');
      assert.notInclude(normalizedText(main), 'will fail');
    });

    test('convert-to-files backup note warns about the blocked round-trip', async () => {
      await setRefStorage(RefStorage.REFTABLE);
      const main = queryAndAssert(element, '#convertRefStorageModal .main');

      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;

      // Converting away from reftable leaves the reftable/ dir, which blocks a
      // later conversion back to reftable.
      assert.include(normalizedText(main), 'kept as a backup');
      assert.include(normalizedText(main), 'will fail');
      assert.include(normalizedText(main), 'leftover reftable directory');
    });

    test('opening the convert dialog resets the backup choice', async () => {
      await setRefStorage(RefStorage.FILES);
      const convert = stubRestApi('convertRepoRefStorage').resolves(
        new Response()
      );
      sinon.stub(element, 'legacyLoadRepo').resolves();
      const dialog = queryAndAssert<HTMLDialogElement>(
        element,
        '#convertRefStorageModal'
      );
      const checkbox = queryAndAssert<MdCheckbox>(
        element,
        '#keepBackupCheckbox'
      );
      checkbox.checked = true;
      checkbox.dispatchEvent(new Event('change'));
      await element.updateComplete;
      assert.isTrue(checkbox.checked);
      assert.isFalse(dialog.open);

      queryAndAssert<GrButton>(element, '#convertRefStorageBtn').click();
      await element.updateComplete;

      assert.isTrue(dialog.open);
      assert.isFalse(checkbox.checked);

      await element.handleConvertRefStorageConfirm();

      assert.isTrue(
        convert.calledWithExactly(REPO as RepoName, RefStorage.REFTABLE, false)
      );
    });

    test('ordinary config saves omit the read-only ref storage', () => {
      const config = {...repoConf, ref_storage: RefStorage.REFTABLE};
      assert.notProperty(
        element.formatRepoConfigForSave(config),
        'ref_storage'
      );
    });

    test('conversion does not discard unsaved configuration edits', async () => {
      await setRefStorage(RefStorage.FILES);
      element.repoConfig = {
        ...repoConf,
        ref_storage: RefStorage.FILES,
        description: 'Unsaved description',
      };
      await element.updateComplete;
      const convert = stubRestApi('convertRepoRefStorage');
      assert.isTrue(
        queryAndAssert<GrButton>(element, '#convertRefStorageBtn').hasAttribute(
          'disabled'
        )
      );

      await element.handleConvertRefStorageConfirm();

      assert.isFalse(convert.called);
    });

    test('conversion guards against concurrent calls', async () => {
      await setRefStorage(RefStorage.FILES);
      let resolveConvert: (value: Response) => void = () => {};
      const convert = stubRestApi('convertRepoRefStorage').returns(
        new Promise<Response>(resolve => {
          resolveConvert = resolve;
        })
      );
      sinon.stub(element, 'legacyLoadRepo').resolves();

      const first = element.handleConvertRefStorageConfirm();
      const second = element.handleConvertRefStorageConfirm();
      assert.isTrue(convert.calledOnce);

      resolveConvert(new Response());
      await Promise.all([first, second]);
    });

    test('render', async () => {
      element.repo = REPO as RepoName;
      await element.legacyLoadRepo();
      await element.updateComplete;
      // prettier and shadowDom assert do not agree about span.title wrapping
      assert.shadowDom.equal(
        element,
        /* prettier-ignore */ /* HTML */ `
         <div class="gr-form-styles main read-only">
           <div class="info">
             <h1
               class="heading-1"
               id="Title"
             >
               test-repo
             </h1>
             <hr>
             <div>
               <a href="">
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   link=""
                   role="button"
                   tabindex="-1"
                 >
                   Browse
                 </gr-button>
               </a>
               <a href="/q/project:test-repo">
                 <gr-button
                   aria-disabled="false"
                   link=""
                   role="button"
                   tabindex="0"
                 >
                   View Changes
                 </gr-button>
               </a>
             </div>
           </div>
           <div id="loadedContent">
             <h2
               class="heading-2"
               id="configurations"
             >
               Configurations
             </h2>
             <div id="form">
               <fieldset>
                 <h3
                   class="heading-3"
                   id="Description"
                 >
                   Description
                 </h3>
                 <fieldset>
                   <gr-autogrow-textarea
                     autocomplete="on"
                     class="description"
                     disabled=""
                     id="descriptionInput"
                     placeholder="<Insert repo description here>"
                   >
                   </gr-autogrow-textarea>
                 </fieldset>
                 <h3
                   class="heading-3"
                   id="RefStorage"
                 >
                   Ref Storage
                 </h3>
                 <fieldset>
                   <section>
                     <span class="title"> Format </span>
                     <span class="value" id="refStorageFormat">
                       Files
                     </span>
                   </section>
                 </fieldset>
                 <h3
                   class="heading-3"
                   id="Options"
                 >
                   Repository Options
                 </h3>
                 <fieldset id="options">
                   <section>
                     <span class="title">
                       State
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="stateSelect"
                         value="ACTIVE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="ACTIVE"
                         >
                           <div slot="headline">
                             Active
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="READ_ONLY"
                         >
                           <div slot="headline">
                             Read Only
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="HIDDEN"
                         >
                           <div slot="headline">
                             Hidden
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Submit type
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="submitTypeSelect"
                         value="INHERIT"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit (Merge if necessary)
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="MERGE_IF_NECESSARY"
                         >
                           <div slot="headline">
                             Merge if necessary
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="FAST_FORWARD_ONLY"
                         >
                           <div slot="headline">
                             Fast forward only
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="REBASE_ALWAYS"
                         >
                           <div slot="headline">
                             Rebase Always
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="REBASE_IF_NECESSARY"
                         >
                           <div slot="headline">
                             Rebase if necessary
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="MERGE_ALWAYS"
                         >
                           <div slot="headline">
                             Merge always
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="CHERRY_PICK"
                         >
                           <div slot="headline">
                             Cherry pick
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Allow content merges
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="contentMergeSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Create a new change for every commit not in the target branch
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="newChangeSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Require Change-Id in commit message
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="requireChangeIdSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section
                     class="repositorySettings showConfig"
                     id="enableSignedPushSettings"
                   >
                     <span class="title">
                       Enable signed push
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="enableSignedPush"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section
                     class="repositorySettings showConfig"
                     id="requireSignedPushSettings"
                   >
                     <span class="title">
                       Require signed push
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="requireSignedPush"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Reject implicit merges when changes are uploaded or submitted
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="rejectImplicitMergesSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Enable adding unregistered users as reviewers and CCs on changes
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="unRegisteredCcSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Set all new changes private by default
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="setAllnewChangesPrivateByDefaultSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Set new changes to "work in progress" by default
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="setAllNewChangesWorkInProgressByDefaultSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Maximum Git object size limit
                     </span>
                     <span class="value">
                       <md-outlined-text-field
                         autocomplete=""
                         class="showBlueFocusBorder"
                         disabled=""
                         id="maxGitObjSizeInput"
                         inputmode=""
                         type="text"
                       >
                       </md-outlined-text-field>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Match authored date with committer date upon submit
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="matchAuthoredDateWithCommitterDateSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Reject empty commit upon submit
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="rejectEmptyCommitSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                 </fieldset>
                 <h3
                   class="heading-3"
                   id="Options"
                 >
                   Contributor Agreements
                 </h3>
                 <fieldset id="agreements">
                   <section>
                     <span class="title">
                       Require a valid contributor agreement to upload
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="contributorAgreementSelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                   <section>
                     <span class="title">
                       Require Signed-off-by in commit message
                     </span>
                     <span class="value">
                       <md-outlined-select
                         disabled=""
                         id="useSignedOffBySelect"
                         value="FALSE"
                       >
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="INHERIT"
                         >
                           <div slot="headline">
                             Inherit
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="-1"
                           value="TRUE"
                         >
                           <div slot="headline">
                             True
                           </div>
                         </md-select-option>
                         <md-select-option
                           md-menu-item=""
                           tabindex="0"
                           value="FALSE"
                         >
                           <div slot="headline">
                             False
                           </div>
                         </md-select-option>
                       </md-outlined-select>
                     </span>
                   </section>
                 </fieldset>
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   id="saveBtn"
                   role="button"
                   tabindex="-1"
                 >
                   Save Changes
                 </gr-button>
                 <gr-button
                   aria-disabled="true"
                   disabled=""
                   id="saveReviewBtn"
                   role="button"
                   tabindex="-1"
                 >
                   Save For Review
                 </gr-button>
               </fieldset>
               <gr-endpoint-decorator name="repo-config">
                 <gr-endpoint-param name="repoName">
                 </gr-endpoint-param>
                 <gr-endpoint-param name="readOnly">
                 </gr-endpoint-param>
               </gr-endpoint-decorator>
             </div>
           </div>
         </div>
      `,
        {ignoreTags: ['option']}
      );
    });

    test('render loading', async () => {
      element.repo = REPO as RepoName;
      element.loading = true;
      await element.updateComplete;
      // prettier and shadowDom assert do not agree about span.title wrapping
      assert.shadowDom.equal(
        element,
        /* prettier-ignore */ /* HTML */ `
        <div class="gr-form-styles main read-only">
          <div class="info">
            <h1 class="heading-1" id="Title">test-repo</h1>
            <hr />
            <div>
              <a href="">
                <gr-button
                  aria-disabled="true"
                  disabled=""
                  link=""
                  role="button"
                  tabindex="-1"
                >
                  Browse
                </gr-button>
              </a>
              <a href="/q/project:test-repo">
                <gr-button
                  aria-disabled="false"
                  link=""
                  role="button"
                  tabindex="0"
                >
                  View Changes
                </gr-button>
              </a>
            </div>
          </div>
          <div id="loading">Loading...</div>
        </div>
      `,
        {ignoreTags: ['option']}
      );
    });

    test('_computePluginData', async () => {
      element.repoConfig = {
        ...createConfig(),
        plugin_config: {},
      };
      await element.updateComplete;
      assert.deepEqual(element.computePluginData(), []);

      element.repoConfig.plugin_config = {
        'test-plugin': {
          test: {display_name: 'test plugin', type: 'STRING'},
        } as PluginParameterToConfigParameterInfoMap,
      };
      await element.updateComplete;
      assert.deepEqual(element.computePluginData(), [
        {
          name: 'test-plugin',
          config: {
            test: {
              display_name: 'test plugin',
              type: 'STRING' as ConfigParameterInfoType,
            },
          },
        },
      ]);
    });

    test('handlePluginConfigChanged', async () => {
      const requestUpdateStub = sinon.stub(element, 'requestUpdate');
      element.repoConfig = {
        ...createConfig(),
        plugin_config: {},
      };
      element.handlePluginConfigChanged({
        detail: {
          name: 'test',
          config: {
            test: {display_name: 'test plugin', type: 'STRING'},
          } as PluginParameterToConfigParameterInfoMap,
        },
      });
      await element.updateComplete;

      assert.deepEqual(element.repoConfig.plugin_config!.test, {
        test: {display_name: 'test plugin', type: 'STRING'},
      } as PluginParameterToConfigParameterInfoMap);
      assert.isTrue(requestUpdateStub.called);
    });

    test('render download commands', async () => {
      element.repo = REPO as RepoName;
      await element.legacyLoadRepo();
      element.schemesObj = SCHEMES;
      await element.updateComplete;
      const content = queryAndAssert<HTMLDivElement>(
        element,
        '#downloadContent'
      );
      assert.dom.equal(
        content,
        /* HTML */ `
          <div id="downloadContent">
            <h2 class="heading-2" id="download">Download</h2>
            <fieldset>
              <gr-download-commands
                id="downloadCommands"
              ></gr-download-commands>
            </fieldset>
          </div>
        `
      );
    });

    test('form defaults to read only', () => {
      assert.isTrue(element.readOnly);
    });

    test('form defaults to read only when not logged in', async () => {
      element.repo = REPO as RepoName;
      await element.legacyLoadRepo();
      assert.isTrue(element.readOnly);
    });

    test('form defaults to read only when logged in and not admin', async () => {
      element.repo = REPO as RepoName;

      stubRestApi('getRepoAccess').callsFake(() =>
        Promise.resolve({
          'test-repo': {
            revision: 'xxxx',
            local: {
              'refs/*': {
                permissions: {
                  owner: {rules: {xxx: {action: 'ALLOW', force: false}}},
                },
              },
            },
            owner_of: ['refs/*'] as GitRef[],
            groups: {
              xxxx: {
                id: 'xxxx' as GroupId,
                url: 'test',
                name: 'test' as GroupName,
              },
            },
            config_web_links: [{name: 'gitiles', url: 'test'}],
          },
        } as RepoAccessInfoMap)
      );
      await element.legacyLoadRepo();
      assert.isTrue(element.readOnly);
    });

    test('all form elements are disabled when not admin', async () => {
      element.repo = REPO as RepoName;
      await element.legacyLoadRepo();
      await element.updateComplete;
      const formFields = getFormFields();
      for (const field of formFields) {
        assert.isTrue(field.hasAttribute('disabled'));
      }
    });

    test('formatBooleanSelect', () => {
      let item: InheritedBooleanInfo = {
        ...createInheritedBoolean(true),
        inherited_value: true,
      };
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit (true)',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);

      item = {...createInheritedBoolean(false), inherited_value: false};
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit (false)',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);

      // For items without inherited values
      item = createInheritedBoolean(false);
      assert.deepEqual(element.formatBooleanSelect(item), [
        {
          label: 'Inherit',
          value: 'INHERIT',
        },
        {
          label: 'True',
          value: 'TRUE',
        },
        {
          label: 'False',
          value: 'FALSE',
        },
      ]);
    });

    test('fires page-error', async () => {
      repoStub.restore();

      element.repo = 'test' as RepoName;

      const pageErrorFired = mockPromise();
      const response = {...new Response(), status: 404};
      stubRestApi('getProjectConfig').callsFake((_repo, errFn) => {
        if (errFn !== undefined) {
          errFn(response);
        }
        return Promise.resolve(undefined);
      });
      addListenerForTest(document, 'page-error', e => {
        assert.deepEqual((e as PageErrorEvent).detail.response, response);
        pageErrorFired.resolve();
      });

      element.legacyLoadRepo();
      await pageErrorFired;
    });

    suite('admin', () => {
      const testRepoAccess: ProjectAccessInfo = {
        revision: 'xxxx',
        local: {
          'refs/*': {
            permissions: {
              owner: {
                rules: {xxx: {action: PermissionAction.ALLOW, force: false}},
              },
            },
          },
        },
        is_owner: true,
        owner_of: ['refs/*'] as GitRef[],
        groups: {
          xxxx: {
            id: 'xxxx' as GroupId,
            url: 'test',
            name: 'test' as GroupName,
          },
        },
        config_web_links: [{name: 'gitiles', url: 'test'}],
      };
      let getRepoAccessStub: sinon.SinonStub;
      setup(() => {
        element.repo = REPO as RepoName;
        loggedInStub.returns(Promise.resolve(true));
        getRepoAccessStub = stubRestApi('getRepoAccess').callsFake(() =>
          Promise.resolve({
            'test-repo': testRepoAccess,
          } as RepoAccessInfoMap)
        );
      });

      test('all form elements are enabled', async () => {
        await element.legacyLoadRepo();
        await element.updateComplete;
        const formFields = getFormFields();
        for (const field of formFields) {
          assert.isFalse(field.hasAttribute('disabled'));
        }
        assert.isFalse(element.loading);
      });

      test('state gets set correctly', async () => {
        await element.legacyLoadRepo();
        await element.updateComplete;
        assert.equal(element.repoConfig!.state, RepoState.ACTIVE);
        assert.equal(
          queryAndAssert<MdOutlinedSelect>(element, '#stateSelect').value,
          RepoState.ACTIVE
        );
      });

      test('inherited submit type value is calculated correctly', async () => {
        await element.legacyLoadRepo();
        await element.updateComplete;
        const sel = queryAndAssert<MdOutlinedSelect>(
          element,
          '#submitTypeSelect'
        );
        assert.equal(sel.value, 'INHERIT');
        assert.equal(
          sel.querySelector('md-select-option')!.textContent?.trim(),
          'Inherit (Merge if necessary)'
        );
      });

      test('max object size limit input accepts unit suffixes', async () => {
        await element.legacyLoadRepo();
        await element.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        input.value = '5m';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await element.updateComplete;
        assert.equal(
          element.formatRepoConfigForSave(element.repoConfig)
            .max_object_size_limit,
          '5m' as MaxObjectSizeLimitInfo
        );
      });

      test('max object size limit displays existing value with unit suffix', async () => {
        repoStub.returns(
          Promise.resolve({
            ...repoConf,
            max_object_size_limit: {
              value: '5242880',
              configured_value: '5m' as MaxObjectSizeLimitInfo,
            },
          })
        );
        await element.legacyLoadRepo();
        await element.updateComplete;
        const input = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        assert.equal(input.value, '5m');
      });

      test('convert ref storage', async () => {
        await setRefStorage(RefStorage.FILES);
        const convertStub = stubRestApi('convertRepoRefStorage').returns(
          Promise.resolve(new Response())
        );
        await element.handleConvertRefStorageConfirm();
        assert.isTrue(
          convertStub.calledWithExactly(
            REPO as RepoName,
            RefStorage.REFTABLE,
            false
          )
        );
      });

      test('fields update and save correctly', async () => {
        const configInputObj = {
          description: 'new description',
          use_contributor_agreements: InheritedBooleanInfoConfiguredValue.TRUE,
          use_content_merge: InheritedBooleanInfoConfiguredValue.TRUE,
          use_signed_off_by: InheritedBooleanInfoConfiguredValue.TRUE,
          create_new_change_for_all_not_in_target:
            InheritedBooleanInfoConfiguredValue.TRUE,
          require_change_id: InheritedBooleanInfoConfiguredValue.TRUE,
          enable_signed_push: InheritedBooleanInfoConfiguredValue.TRUE,
          require_signed_push: InheritedBooleanInfoConfiguredValue.TRUE,
          reject_implicit_merges: InheritedBooleanInfoConfiguredValue.TRUE,
          private_by_default: InheritedBooleanInfoConfiguredValue.TRUE,
          work_in_progress_by_default: InheritedBooleanInfoConfiguredValue.TRUE,
          match_author_to_committer_date:
            InheritedBooleanInfoConfiguredValue.TRUE,
          reject_empty_commit: InheritedBooleanInfoConfiguredValue.TRUE,
          max_object_size_limit: '10' as MaxObjectSizeLimitInfo,
          submit_type: SubmitType.FAST_FORWARD_ONLY,
          state: RepoState.READ_ONLY,
          enable_reviewer_by_email: InheritedBooleanInfoConfiguredValue.TRUE,
        };

        const saveStub = stubRestApi('saveRepoConfig').callsFake(() =>
          Promise.resolve(new Response())
        );

        await element.legacyLoadRepo();

        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isTrue(button.hasAttribute('disabled'));
        assert.isFalse(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#Title'
          ).classList.contains('edited')
        );
        const descriptionInput = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        descriptionInput.value = configInputObj.description;
        descriptionInput.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        const stateSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#stateSelect'
        );
        stateSelect.value = configInputObj.state;
        stateSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const submitTypeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#submitTypeSelect'
        );
        submitTypeSelect.value = configInputObj.submit_type;
        submitTypeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const contentMergeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contentMergeSelect'
        );
        contentMergeSelect.value = configInputObj.use_content_merge;
        contentMergeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const newChangeSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#newChangeSelect'
        );
        newChangeSelect.value =
          configInputObj.create_new_change_for_all_not_in_target;
        newChangeSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const requireChangeIdSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#requireChangeIdSelect'
        );
        requireChangeIdSelect.value = configInputObj.require_change_id;
        requireChangeIdSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const enableSignedPush = queryAndAssert<MdOutlinedSelect>(
          element,
          '#enableSignedPush'
        );
        enableSignedPush.value = configInputObj.enable_signed_push;
        enableSignedPush.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const requireSignedPush = queryAndAssert<MdOutlinedSelect>(
          element,
          '#requireSignedPush'
        );
        requireSignedPush.value = configInputObj.require_signed_push;
        requireSignedPush.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const rejectImplicitMergesSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#rejectImplicitMergesSelect'
        );
        rejectImplicitMergesSelect.value =
          configInputObj.reject_implicit_merges;
        rejectImplicitMergesSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const setAllnewChangesPrivateByDefaultSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#setAllnewChangesPrivateByDefaultSelect'
          );
        setAllnewChangesPrivateByDefaultSelect.value =
          configInputObj.private_by_default;
        setAllnewChangesPrivateByDefaultSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const setAllNewChangesWorkInProgressByDefaultSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#setAllNewChangesWorkInProgressByDefaultSelect'
          );
        setAllNewChangesWorkInProgressByDefaultSelect.value =
          configInputObj.work_in_progress_by_default;
        setAllNewChangesWorkInProgressByDefaultSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const matchAuthoredDateWithCommitterDateSelect =
          queryAndAssert<MdOutlinedSelect>(
            element,
            '#matchAuthoredDateWithCommitterDateSelect'
          );
        matchAuthoredDateWithCommitterDateSelect.value =
          configInputObj.match_author_to_committer_date;
        matchAuthoredDateWithCommitterDateSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const maxGitObjSizeInput = queryAndAssert<MdOutlinedTextField>(
          element,
          '#maxGitObjSizeInput'
        );
        maxGitObjSizeInput.value = String(configInputObj.max_object_size_limit);
        maxGitObjSizeInput.dispatchEvent(
          new Event('input', {
            composed: true,
            bubbles: true,
          })
        );
        const contributorAgreementSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#contributorAgreementSelect'
        );
        contributorAgreementSelect.value =
          configInputObj.use_contributor_agreements;
        contributorAgreementSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const useSignedOffBySelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#useSignedOffBySelect'
        );
        useSignedOffBySelect.value = configInputObj.use_signed_off_by;
        useSignedOffBySelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const rejectEmptyCommitSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#rejectEmptyCommitSelect'
        );
        rejectEmptyCommitSelect.value = configInputObj.reject_empty_commit;
        rejectEmptyCommitSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );
        const unRegisteredCcSelect = queryAndAssert<MdOutlinedSelect>(
          element,
          '#unRegisteredCcSelect'
        );
        unRegisteredCcSelect.value = configInputObj.enable_reviewer_by_email;
        unRegisteredCcSelect.dispatchEvent(
          new CustomEvent('change', {
            composed: true,
            bubbles: true,
          })
        );

        await element.updateComplete;

        assert.isFalse(button.hasAttribute('disabled'));
        assert.isTrue(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#configurations'
          ).classList.contains('edited')
        );

        const formattedObj = element.formatRepoConfigForSave(
          element.repoConfig
        );
        assert.deepEqual(formattedObj, configInputObj);

        await element.legacyHandleSaveRepoConfig();
        await element.updateComplete;
        assert.isTrue(button.hasAttribute('disabled'));
        assert.isFalse(
          queryAndAssert<HTMLHeadingElement>(
            element,
            '#Title'
          ).classList.contains('edited')
        );
        assert.isTrue(
          saveStub.lastCall.calledWithExactly(REPO as RepoName, configInputObj)
        );
      });

      test('saveReviewBtn visible', async () => {
        await element.legacyLoadRepo();
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(
          element,
          'gr-button#saveReviewBtn'
        );
        assert.isFalse(button.hasAttribute('hidden'));
      });

      test('saveBtn is disabled', async () => {
        getRepoAccessStub.callsFake(() =>
          Promise.resolve({
            'test-repo': {
              ...testRepoAccess,
              require_change_for_config_update: true,
            },
          } as RepoAccessInfoMap)
        );
        await element.legacyLoadRepo();
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isTrue(button.hasAttribute('disabled'));
      });

      test('saveReviewBtn', async () => {
        let resolver: (value: ChangeInfo | PromiseLike<ChangeInfo>) => void;
        const saveForReviewStub = stubRestApi(
          'saveRepoConfigForReview'
        ).returns(new Promise(r => (resolver = r)));
        resolver!(createChange());
        const setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');

        await element.legacyLoadRepo();
        await element.updateComplete;
        const input = queryAndAssert<GrAutogrowTextarea>(
          element,
          '#descriptionInput'
        );
        input.value = 'New description';
        input.dispatchEvent(
          new Event('input', {bubbles: true, composed: true})
        );
        await input.updateComplete;
        await element.updateComplete;
        const button = queryAndAssert<GrButton>(element, 'gr-button#saveBtn');
        assert.isFalse(button.hasAttribute('disabled'));
        queryAndAssert<GrButton>(element, 'gr-button#saveReviewBtn').click();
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
