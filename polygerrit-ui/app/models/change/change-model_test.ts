/**
 * @license
 * Copyright 2016 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */
import * as sinon from 'sinon';
import {Subject} from 'rxjs';
import {
  ChangeStatus,
  createDefaultPreferences,
  DefaultBase,
} from '../../constants/constants';
import '../../test/common-test-setup';
import {
  createChange,
  createChangeMessageInfo,
  createChangeViewState,
  createEditInfo,
  createFileInfo,
  createMergeable,
  createParsedChange,
  createRevision,
  createSubmitRequirementResultInfo,
  TEST_NUMERIC_CHANGE_ID,
} from '../../test/test-data-generators';
import {
  mockPromise,
  stubRestApi,
  waitUntil,
  waitUntilObserved,
} from '../../test/test-utils';
import {
  AUTO_MERGE,
  BasePatchSetNum,
  BranchName,
  ChangeInfo,
  CommitId,
  EDIT,
  FIRST_PARENT,
  ListChangesOption,
  NumericChangeId,
  PARENT,
  PatchSetNum,
  PatchSetNumber,
} from '../../types/common';
import {
  EditRevisionInfo,
  LoadingStatus,
  ParsedChangeInfo,
} from '../../types/types';
import {getAppContext} from '../../services/app-context';
import {
  ChangeState,
  computeRevisionUpdatedFiles,
  RevisionFileUpdateStatus,
  updateChangeWithEdit,
  updateRevisionsWithCommitShas,
  urlBaseForCommit,
} from './change-model';
import {ChangeModel} from './change-model';
import {assert} from '@open-wc/testing';
import {testResolver} from '../../test/common-test-setup';
import {userModelToken} from '../user/user-model';
import {
  ChangeChildView,
  ChangeViewModel,
  changeViewModelToken,
} from '../views/change';
import {navigationToken} from '../../elements/core/gr-navigation/gr-navigation';
import {SinonStub} from 'sinon';
import {pluginLoaderToken} from '../../elements/shared/gr-js-api-interface/gr-plugin-loader';
import {ShowChangeDetail} from '../../elements/shared/gr-js-api-interface/gr-js-api-types';
import {SubmittabilityInfo} from '../../services/gr-rest-api/gr-rest-api';
import {listChangesOptionsToHex} from '../../utils/change-util';

suite('updateRevisionsWithCommitShas() tests', () => {
  test('undefined edit', async () => {
    const change = createParsedChange();
    const updated = updateRevisionsWithCommitShas(change);
    assert.equal(change?.revisions?.['abc'].commit?.commit, undefined);
    assert.equal(updated?.revisions?.['abc'].commit?.commit, 'abc' as CommitId);
  });
});

suite('updateChangeWithEdit() tests', () => {
  test('undefined change', async () => {
    assert.isUndefined(updateChangeWithEdit());
  });

  test('undefined edit', async () => {
    const change = createParsedChange();
    assert.equal(updateChangeWithEdit(change), change);
  });

  test('set edit rev and current rev', async () => {
    let change: ParsedChangeInfo | undefined = createParsedChange();
    const edit = createEditInfo();
    change = updateChangeWithEdit(change, edit);
    const editRev = change?.revisions[
      `${edit.commit.commit}`
    ] as EditRevisionInfo;
    assert.isDefined(editRev);
    assert.equal(editRev?._number, EDIT);
    assert.equal(editRev?.basePatchNum, edit.base_patch_set_number);
    assert.equal(change?.current_revision, edit.commit.commit);
  });

  test('do not set current rev when patchNum already set', async () => {
    let change: ParsedChangeInfo | undefined = createParsedChange();
    const edit = createEditInfo();
    change = updateChangeWithEdit(change, edit, 1 as PatchSetNum);
    const editRev = change?.revisions[`${edit.commit.commit}`];
    assert.isDefined(editRev);
    assert.equal(change?.current_revision, 'abc' as CommitId);
  });
});

suite('computeRevisionUpdatedFiles() tests', () => {
  test('undefined change', async () => {
    assert.isUndefined(updateChangeWithEdit());
  });

  test('calculate status for all files and revisions', async () => {
    const change = {
      ...createChange(),
      revisions: {
        rev1: createRevision(1),
        rev2: createRevision(2),
        rev3: createRevision(3),
      },
      current_revision: 'rev3' as CommitId,
    };
    const fileInfos = {
      rev1: {
        'a.txt': {
          ...createFileInfo('a.txt'),
          old_sha: 'sha00',
          new_sha: 'sha01',
        },
        'c.txt': {
          ...createFileInfo('c.txt'),
          old_sha: 'sha20',
          new_sha: 'sha21',
        },
      },
      rev2: {
        'a.txt': {
          ...createFileInfo('a.txt'),
          old_sha: 'sha00',
          new_sha: 'sha01',
        },
        'b.txt': {
          ...createFileInfo('b.txt'),
          old_sha: 'sha10',
          new_sha: 'sha11',
        },
      },
      rev3: {
        'a.txt': {
          ...createFileInfo('a.txt'),
          old_sha: 'sha00',
          new_sha: 'sha02',
        },
        'b.txt': {
          ...createFileInfo('b.txt'),
          old_sha: 'sha10',
          new_sha: 'sha11',
        },
        'c.txt': {
          ...createFileInfo('c.txt'),
          old_sha: 'sha20',
          new_sha: 'sha21',
        },
      },
    };
    const result = computeRevisionUpdatedFiles(change, fileInfos);
    assert.deepEqual(result, {
      rev1: {
        'a.txt': RevisionFileUpdateStatus.MODIFIED,
        'b.txt': RevisionFileUpdateStatus.SAME,
        'c.txt': RevisionFileUpdateStatus.MODIFIED,
      },
      rev2: {
        'a.txt': RevisionFileUpdateStatus.SAME,
        'b.txt': RevisionFileUpdateStatus.MODIFIED,
        'c.txt': RevisionFileUpdateStatus.MODIFIED,
      },
      rev3: {
        'a.txt': RevisionFileUpdateStatus.MODIFIED,
        'b.txt': RevisionFileUpdateStatus.SAME,
        'c.txt': RevisionFileUpdateStatus.MODIFIED,
      },
    });
  });

  test('no known sha, status unknown', async () => {
    const change = {
      ...createChange(),
      revisions: {
        rev1: createRevision(1),
        rev2: createRevision(2),
      },
      current_revision: 'rev2' as CommitId,
    };
    const fileInfos = {
      rev1: {
        'a.txt': {
          ...createFileInfo('a.txt'),
          old_sha: undefined,
          new_sha: undefined,
        },
      },
      rev2: {
        'a.txt': {
          ...createFileInfo('a.txt'),
          old_sha: 'sha00',
          new_sha: 'sha01',
        },
      },
    };
    const result = computeRevisionUpdatedFiles(change, fileInfos);
    assert.deepEqual(result, {
      rev1: {
        // Presence in fileInfos indicate change against BASE
        'a.txt': RevisionFileUpdateStatus.MODIFIED,
      },
      rev2: {
        'a.txt': RevisionFileUpdateStatus.UNKNOWN,
      },
    });
  });
});

suite('change model tests', () => {
  let changeViewModel: ChangeViewModel;
  let changeModel: ChangeModel;
  let knownChange: ParsedChangeInfo;
  let knownChangeNoRevision: ChangeInfo;
  const testCompleted = new Subject<void>();

  async function waitForLoadingStatus(
    loadingStatus: LoadingStatus
  ): Promise<ChangeState> {
    return await waitUntilObserved(
      changeModel.state$,
      state => state.loadingStatus === loadingStatus,
      `LoadingStatus was never ${loadingStatus}`
    );
  }

  setup(() => {
    changeViewModel = testResolver(changeViewModelToken);
    changeModel = new ChangeModel(
      testResolver(navigationToken),
      changeViewModel,
      getAppContext().restApiService,
      testResolver(userModelToken),
      testResolver(pluginLoaderToken),
      getAppContext().reportingService
    );
    knownChangeNoRevision = {
      ...createChange(),
      status: ChangeStatus.NEW,
      current_revision_number: 2 as PatchSetNumber,
      messages: [],
    };
    knownChange = {
      ...knownChangeNoRevision,
      revisions: {
        sha1: {...createRevision(1), description: 'patch 1'},
        sha2: {...createRevision(2), description: 'patch 2'},
      },
      current_revision: 'abc' as CommitId,
    };
  });

  teardown(() => {
    testCompleted.next();
    changeModel.finalize();
  });

  suite('mergeability', async () => {
    let getMergeableStub: SinonStub;
    let mergeableApiResponse = false;

    setup(() => {
      getMergeableStub = stubRestApi('getMergeable').callsFake(() =>
        Promise.resolve(createMergeable(mergeableApiResponse))
      );
    });

    test('mergeability initially undefined', async () => {
      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === undefined
      );
      assert.isFalse(getMergeableStub.called);
    });

    test('mergeability true from change', async () => {
      changeModel.updateStateChange({...knownChange, mergeable: true});

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === true
      );
      assert.isFalse(getMergeableStub.called);
    });

    test('mergeability false from change', async () => {
      changeModel.updateStateChange({...knownChange, mergeable: false});

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === true
      );
      assert.isFalse(getMergeableStub.called);
    });

    test('mergeability false for MERGED change', async () => {
      changeModel.updateStateChange({
        ...knownChange,
        status: ChangeStatus.MERGED,
      });

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === false
      );
      assert.isFalse(getMergeableStub.called);
    });

    test('mergeability false for ABANDONED change', async () => {
      changeModel.updateStateChange({
        ...knownChange,
        status: ChangeStatus.ABANDONED,
      });

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === false
      );
      assert.isFalse(getMergeableStub.called);
    });

    test('mergeability true from API', async () => {
      mergeableApiResponse = true;
      changeModel.updateStateChange(knownChange);

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === true
      );
      assert.isTrue(getMergeableStub.calledOnce);
    });

    test('mergeability false from API', async () => {
      mergeableApiResponse = false;
      changeModel.updateStateChange(knownChange);

      waitUntilObserved(
        changeModel.mergeable$,
        mergeable => mergeable === false
      );
      assert.isTrue(getMergeableStub.calledOnce);
    });
  });

  test('subscribes to change updates provider and shows notification to refetch the change', async () => {
    await waitForLoadingStatus(LoadingStatus.NOT_LOADED);
    const pluginLoader = testResolver(pluginLoaderToken);
    const unsubscribeStub = sinon.stub();
    const callbacks: (() => void)[] = [];
    let subscribeCallCount = 0;
    const subscribeStub = (
      _repo: string,
      _changeNum: number,
      callback: () => void
    ) => {
      subscribeCallCount++;
      callbacks.push(callback);
    };
    stubRestApi('getChangeDetail').returns(
      Promise.resolve(createParsedChange())
    );
    sinon.stub(pluginLoader.pluginsModel, 'getChangeUpdatesPlugins').returns([
      {
        pluginName: 'plugin',
        publisher: {
          unsubscribe: unsubscribeStub,
          subscribe: subscribeStub,
        },
      },
    ]);

    changeModel.updateStateChange(createParsedChange());
    assert.isTrue(unsubscribeStub.calledOnce);
    assert.equal(subscribeCallCount, 1);

    const showRefreshChangeNotificationStub = sinon.stub(
      changeModel,
      'showRefreshChangeNotification'
    );

    for (const callback of callbacks) {
      callback();
    }
    await waitUntil(() => showRefreshChangeNotificationStub.callCount === 1);
  });

  test('fireShowChange from overview', async () => {
    await waitForLoadingStatus(LoadingStatus.NOT_LOADED);
    const pluginLoader = testResolver(pluginLoaderToken);
    const jsApiService = pluginLoader.jsApiService;
    const showChangeStub = sinon.stub(jsApiService, 'handleShowChange');

    changeViewModel.updateState({
      childView: ChangeChildView.OVERVIEW,
      basePatchNum: 2 as BasePatchSetNum,
      patchNum: 3 as PatchSetNumber,
    });
    changeModel.updateState({
      change: createParsedChange(),
      mergeable: true,
    });

    assert.isTrue(showChangeStub.calledOnce);
    const detail: ShowChangeDetail = showChangeStub.lastCall.firstArg;
    assert.equal(detail.change?._number, createParsedChange()._number);
    assert.equal(detail.patchNum, 3 as PatchSetNumber);
    assert.equal(detail.basePatchNum, 2 as BasePatchSetNum);
    assert.equal(detail.info.mergeable, true);
  });

  test('fireShowChange from diff', async () => {
    await waitForLoadingStatus(LoadingStatus.NOT_LOADED);
    const pluginLoader = testResolver(pluginLoaderToken);
    const jsApiService = pluginLoader.jsApiService;
    const showChangeStub = sinon.stub(jsApiService, 'handleShowChange');

    changeViewModel.updateState({
      childView: ChangeChildView.DIFF,
      patchNum: 1 as PatchSetNumber,
    });
    changeModel.updateState({
      change: createParsedChange(),
      mergeable: true,
    });

    assert.isTrue(showChangeStub.calledOnce);
    const detail: ShowChangeDetail = showChangeStub.lastCall.firstArg;
    assert.equal(detail.change?._number, createParsedChange()._number);
    assert.equal(detail.patchNum, 1 as PatchSetNumber);
    assert.equal(detail.basePatchNum, PARENT);
    assert.equal(detail.info.mergeable, true);
  });

  test('load a change', async () => {
    const promise = mockPromise<ParsedChangeInfo | undefined>();
    const stub = stubRestApi('getChangeDetail').callsFake(() => promise);
    let state: ChangeState;

    state = await waitForLoadingStatus(LoadingStatus.NOT_LOADED);
    assert.equal(stub.callCount, 0);
    assert.isUndefined(state?.change);

    testResolver(changeViewModelToken).setState(createChangeViewState());
    state = await waitForLoadingStatus(LoadingStatus.LOADING);
    assert.equal(stub.callCount, 1);
    assert.isUndefined(state?.change);

    promise.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.equal(stub.callCount, 1);
    assert.deepEqual(state?.change, updateRevisionsWithCommitShas(knownChange));
  });

  test('reload a change', async () => {
    // setting up a loaded change
    const promise = mockPromise<ParsedChangeInfo | undefined>();
    const stub = stubRestApi('getChangeDetail').callsFake(() => promise);
    let state: ChangeState;
    testResolver(changeViewModelToken).setState(createChangeViewState());
    promise.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.equal(stub.callCount, 1);

    // Reloading same change
    document.dispatchEvent(new CustomEvent('reload'));
    state = await waitForLoadingStatus(LoadingStatus.LOADING);
    assert.equal(stub.callCount, 3);
    assert.equal(stub.getCall(1).firstArg, undefined);
    assert.equal(stub.getCall(2).firstArg, TEST_NUMERIC_CHANGE_ID);
    assert.deepEqual(state?.change, undefined);

    promise.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.equal(stub.callCount, 3);
    assert.deepEqual(state?.change, updateRevisionsWithCommitShas(knownChange));
  });

  test('load submit requirements (SRs load first)', async () => {
    const promiseDetail = mockPromise<ParsedChangeInfo | undefined>();
    const stubDetail = stubRestApi('getChangeDetail').callsFake(
      () => promiseDetail
    );
    const promiseSrs = mockPromise<SubmittabilityInfo | undefined>();
    const stubSrs = stubRestApi('getSubmittabilityInfo').callsFake(
      () => promiseSrs
    );
    testResolver(changeViewModelToken).setState(createChangeViewState());
    promiseSrs.resolve({
      changeNum: knownChange._number,
      submittable: false,
      submitRequirements: [createSubmitRequirementResultInfo()],
    });
    await waitUntilObserved(
      changeModel.state$,
      state => state.submittabilityInfo !== undefined,
      'SubmitRequirements was never loaded'
    );
    promiseDetail.resolve(knownChange);
    const state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.isTrue(state.submittabilityInfo?.submittable === false);
    assert.isTrue(state.submittabilityInfo?.submitRequirements.length === 1);
    assert.isTrue(state.change?.submittable === false);
    assert.isTrue(state.change?.submit_requirements?.length === 1);
    assert.equal(stubDetail.callCount, 1);
    assert.equal(stubSrs.callCount, 1);
  });

  test('load submit requirements (Detail load first)', async () => {
    const promiseDetail = mockPromise<ParsedChangeInfo | undefined>();
    const stubDetail = stubRestApi('getChangeDetail').callsFake(
      () => promiseDetail
    );
    const promiseSrs = mockPromise<SubmittabilityInfo | undefined>();
    const stubSrs = stubRestApi('getSubmittabilityInfo').callsFake(
      () => promiseSrs
    );
    let state: ChangeState;
    testResolver(changeViewModelToken).setState(createChangeViewState());
    promiseDetail.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    promiseSrs.resolve({
      changeNum: knownChange._number,
      submittable: false,
      submitRequirements: [createSubmitRequirementResultInfo()],
    });
    state = await waitUntilObserved(
      changeModel.state$,
      state => state.submittabilityInfo !== undefined,
      'SubmitRequirements was never loaded'
    );
    assert.isTrue(state.submittabilityInfo?.submittable === false);
    assert.isTrue(state.submittabilityInfo?.submitRequirements.length === 1);
    assert.isTrue(state.change?.submittable === false);
    assert.isTrue(state.change?.submit_requirements?.length === 1);
    assert.equal(stubDetail.callCount, 1);
    assert.equal(stubSrs.callCount, 1);
  });

  test('reload submit requirements', async () => {
    // Set initial state
    const stubDetail = stubRestApi('getChangeDetail').resolves(knownChange);
    const stubSrs = stubRestApi('getSubmittabilityInfo');
    stubSrs.resolves({
      changeNum: knownChange._number,
      submittable: false,
      submitRequirements: [createSubmitRequirementResultInfo()],
    });
    testResolver(changeViewModelToken).setState(createChangeViewState());
    await waitUntilObserved(
      changeModel.state$,
      state => state.submittabilityInfo !== undefined,
      'SubmitRequirements was never loaded'
    );
    await waitForLoadingStatus(LoadingStatus.LOADED);
    stubSrs.resolves({
      changeNum: knownChange._number,
      submittable: true,
      submitRequirements: [createSubmitRequirementResultInfo()],
    });
    changeModel.reloadSubmittability();
    const state = await waitUntilObserved(
      changeModel.state$,
      state => state.submittabilityInfo?.submittable === true,
      'Submittability never reloaded'
    );
    assert.isTrue(state.change?.submittable);
    assert.equal(stubDetail.callCount, 1);
    assert.equal(stubSrs.callCount, 2);
  });

  test('navigating to another change', async () => {
    // setting up a loaded change
    let promise = mockPromise<ParsedChangeInfo | undefined>();
    const stub = stubRestApi('getChangeDetail').callsFake(() => promise);
    let state: ChangeState;
    testResolver(changeViewModelToken).setState(createChangeViewState());
    promise.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);

    // Navigating to other change

    const otherChange: ParsedChangeInfo = {
      ...knownChange,
      _number: 123 as NumericChangeId,
    };
    promise = mockPromise<ParsedChangeInfo | undefined>();
    testResolver(changeViewModelToken).setState({
      ...createChangeViewState(),
      changeNum: otherChange._number,
    });
    state = await waitForLoadingStatus(LoadingStatus.LOADING);
    assert.equal(stub.callCount, 2);
    assert.isUndefined(state?.change);

    promise.resolve(otherChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.equal(stub.callCount, 2);
    assert.deepEqual(state?.change, updateRevisionsWithCommitShas(otherChange));
  });

  test('navigating to dashboard', async () => {
    // setting up a loaded change
    let promise = mockPromise<ParsedChangeInfo | undefined>();
    const stub = stubRestApi('getChangeDetail').callsFake(() => promise);
    let state: ChangeState;
    testResolver(changeViewModelToken).setState(createChangeViewState());
    promise.resolve(knownChange);
    state = await waitForLoadingStatus(LoadingStatus.LOADED);

    // Navigating to dashboard

    promise = mockPromise<ParsedChangeInfo | undefined>();
    promise.resolve(undefined);
    testResolver(changeViewModelToken).setState(undefined);
    state = await waitForLoadingStatus(LoadingStatus.NOT_LOADED);
    assert.equal(stub.callCount, 2);
    assert.isUndefined(state?.change);

    // Navigating back from dashboard to change page

    promise = mockPromise<ParsedChangeInfo | undefined>();
    promise.resolve(knownChange);
    testResolver(changeViewModelToken).setState(createChangeViewState());
    state = await waitForLoadingStatus(LoadingStatus.LOADED);
    assert.equal(stub.callCount, 3);
    assert.deepEqual(state?.change, updateRevisionsWithCommitShas(knownChange));
  });

  test('changeModel.fetchChangeUpdates on latest', async () => {
    stubRestApi('getChange').returns(Promise.resolve(knownChangeNoRevision));
    const result = await changeModel.fetchChangeUpdates(knownChange);
    assert.isTrue(result.isLatest);
    assert.isNotOk(result.newStatus);
    assert.isNotOk(result.newMessages);
  });

  test('changeModel.fetchChangeUpdates not on latest', async () => {
    const actualChange = {
      ...knownChangeNoRevision,
      current_revision_number: 3 as PatchSetNumber,
    };
    stubRestApi('getChange').returns(Promise.resolve(actualChange));
    const result = await changeModel.fetchChangeUpdates(knownChange);
    assert.isFalse(result.isLatest);
    assert.isNotOk(result.newStatus);
    assert.isNotOk(result.newMessages);
  });

  test('changeModel.fetchChangeUpdates new status', async () => {
    const actualChange = {
      ...knownChangeNoRevision,
      status: ChangeStatus.MERGED,
    };
    stubRestApi('getChange').returns(Promise.resolve(actualChange));
    const result = await changeModel.fetchChangeUpdates(knownChange);
    assert.isTrue(result.isLatest);
    assert.equal(result.newStatus, ChangeStatus.MERGED);
    assert.isNotOk(result.newMessages);
  });

  test('changeModel.fetchChangeUpdates new messages', async () => {
    const actualChange = {
      ...knownChangeNoRevision,
      messages: [{...createChangeMessageInfo(), message: 'blah blah'}],
    };
    const getChangeStub = stubRestApi('getChange').returns(
      Promise.resolve(actualChange)
    );
    const result = await changeModel.fetchChangeUpdates(knownChange);
    assert.isTrue(result.isLatest);
    assert.isNotOk(result.newStatus);
    assert.deepEqual(getChangeStub.lastCall.args, [
      42 as NumericChangeId,
      undefined,
      undefined,
    ]);
    assert.deepEqual(result.newMessages, {
      ...createChangeMessageInfo(),
      message: 'blah blah',
    });
  });

  test('changeModel.fetchChangeUpdates new messages with extra options', async () => {
    const actualChange = {
      ...knownChangeNoRevision,
      messages: [{...createChangeMessageInfo(), message: 'blah blah'}],
    };
    const getChangeStub = stubRestApi('getChange').returns(
      Promise.resolve(actualChange)
    );
    const result = await changeModel.fetchChangeUpdates(
      knownChange,
      /* includeExtraOptions=*/ true
    );
    assert.isTrue(result.isLatest);
    assert.isNotOk(result.newStatus);
    assert.deepEqual(getChangeStub.lastCall.args, [
      42 as NumericChangeId,
      undefined,
      '880204',
    ]);
    assert.deepEqual(result.newMessages, {
      ...createChangeMessageInfo(),
      message: 'blah blah',
    });
  });

  // At some point we had forgotten the `select()` wrapper for this selector.
  // And the missing `replay` led to a bug that was hard to find. That is why
  // we are testing this explicitly here.
  test('basePatchNum$ selector', async () => {
    // Let's first wait for the selector to emit. Then we can test the replay
    // below.
    await waitUntilObserved(changeModel.basePatchNum$, x => x === PARENT);

    const spy = sinon.spy();
    changeModel.basePatchNum$.subscribe(spy);

    // test replay
    assert.equal(spy.callCount, 1);
    assert.equal(spy.lastCall.firstArg, PARENT);

    // test update
    testResolver(changeViewModelToken).updateState({
      basePatchNum: 1 as PatchSetNumber,
    });
    assert.equal(spy.callCount, 2);
    assert.equal(spy.lastCall.firstArg, 1 as PatchSetNumber);

    // test distinctUntilChanged
    changeModel.updateStateChange(createParsedChange());
    assert.equal(spy.callCount, 2);
  });

  suite('reloadAndShowEdit', () => {
    let setUrlStub: SinonStub;
    let patchNum: PatchSetNum | undefined;
    const newEdit = {
      ...createEditInfo(),
      commit: {...createEditInfo().commit, commit: 'newEdit' as CommitId},
    };

    setup(() => {
      setUrlStub = sinon.stub(testResolver(navigationToken), 'setUrl');
      stubRestApi('getChangeDetail').callsFake(() => new Promise(() => {}));
      changeModel.patchNum$.subscribe(p => (patchNum = p));
      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: TEST_NUMERIC_CHANGE_ID,
        patchNum: EDIT,
      });
      changeModel.updateStateChange({
        ...knownChange,
        _number: TEST_NUMERIC_CHANGE_ID,
        revisions: {
          ...knownChange.revisions,
          oldEdit: {...createRevision(EDIT), commit: createEditInfo().commit},
        },
        current_revision: 'sha2' as CommitId,
      });
    });

    test('replaces only the edit revision', async () => {
      stubRestApi('getChangeEdit').resolves(newEdit);

      await changeModel.reloadAndShowEdit();

      const change = changeModel.getChange();
      const revisions = change?.revisions ?? {};
      assert.sameMembers(Object.keys(revisions), ['sha1', 'sha2', 'newEdit']);
      assert.equal(revisions['newEdit']._number, EDIT);
      assert.equal(change?.current_revision, 'sha2');
      assert.isFalse(setUrlStub.called);
    });

    test('replaces the edit as the current revision', async () => {
      changeModel.updateStateChange({
        ...knownChange,
        _number: TEST_NUMERIC_CHANGE_ID,
        revisions: {
          ...knownChange.revisions,
          oldEdit: {...createRevision(EDIT), commit: createEditInfo().commit},
        },
        current_revision: 'oldEdit' as CommitId,
      });
      stubRestApi('getChangeEdit').resolves(newEdit);

      await changeModel.reloadAndShowEdit();

      assert.equal(changeModel.getChange()?.current_revision, 'newEdit');
    });

    test('switches to the edit if a patchset is selected', async () => {
      changeViewModel.updateState({patchNum: 1 as PatchSetNumber});
      stubRestApi('getChangeEdit').resolves(createEditInfo());

      await changeModel.reloadAndShowEdit();

      assert.isTrue(setUrlStub.calledOnce);
      assert.equal(setUrlStub.lastCall.firstArg, '/c/test-project/+/42/edit');
    });

    test('switches from the editor to the edit on the change page', async () => {
      changeViewModel.updateState({
        childView: ChangeChildView.EDIT,
        patchNum: 1 as PatchSetNumber,
      });
      stubRestApi('getChangeEdit').resolves(newEdit);

      await changeModel.reloadAndShowEdit();

      assert.isTrue(setUrlStub.calledOnce);
      assert.equal(setUrlStub.lastCall.firstArg, '/c/test-project/+/42/edit');
      assert.equal(patchNum, 1 as PatchSetNumber);
      assert.equal(changeModel.getChange()?.current_revision, 'sha2');
    });

    test('new edit on latest patchset becomes shown patchset', async () => {
      changeViewModel.updateState({patchNum: undefined});
      changeModel.updateStateChange({
        ...knownChange,
        _number: TEST_NUMERIC_CHANGE_ID,
        current_revision: 'sha2' as CommitId,
      });
      assert.equal(patchNum, 2 as PatchSetNumber);
      stubRestApi('getChangeEdit').resolves({
        ...newEdit,
        base_patch_set_number: 2 as BasePatchSetNum,
      });

      await changeModel.reloadAndShowEdit();

      assert.equal(patchNum, EDIT);
      assert.equal(changeModel.getChange()?.current_revision, 'newEdit');
      assert.isFalse(setUrlStub.called);
    });

    test('switches to an edit that is not on the latest patchset', async () => {
      changeViewModel.updateState({patchNum: undefined});
      assert.equal(patchNum, 2 as PatchSetNumber);
      stubRestApi('getChangeEdit').resolves(newEdit);

      await changeModel.reloadAndShowEdit();

      assert.isTrue(setUrlStub.calledOnce);
      assert.equal(setUrlStub.lastCall.firstArg, '/c/test-project/+/42/edit');
    });

    test('falls back to a full reload if the edit is gone', async () => {
      stubRestApi('getChangeEdit').resolves(undefined);

      await changeModel.reloadAndShowEdit();

      assert.isTrue(setUrlStub.calledOnce);
      assert.equal(
        setUrlStub.lastCall.firstArg,
        '/c/test-project/+/42?forceReload=true'
      );
    });

    test('falls back to a full reload if the base is not loaded', async () => {
      stubRestApi('getChangeEdit').resolves({
        ...newEdit,
        base_patch_set_number: 3 as BasePatchSetNum,
      });

      await changeModel.reloadAndShowEdit();

      assert.isTrue(setUrlStub.calledOnce);
      assert.equal(
        setUrlStub.lastCall.firstArg,
        '/c/test-project/+/42?forceReload=true'
      );
    });
  });

  suite('auto merge base', () => {
    // `AUTO_MERGE` only exists for encoding an explicitly chosen auto-merge
    // base in the URL, it must not reach the rest of the app.
    test('basePatchNum$ normalizes AUTO_MERGE to PARENT', async () => {
      changeViewModel.setState({
        ...createChangeViewState(),
        basePatchNum: 2 as BasePatchSetNum,
        patchNum: 3 as PatchSetNumber,
      });
      await waitUntilObserved(
        changeModel.basePatchNum$,
        x => x === (2 as BasePatchSetNum)
      );

      changeViewModel.updateState({basePatchNum: AUTO_MERGE});
      await waitUntilObserved(changeModel.basePatchNum$, x => x === PARENT);
    });
  });

  suite('default base for merges', () => {
    const ps1 = 1 as PatchSetNumber;
    let mergeChange: ParsedChangeInfo;

    setup(() => {
      const revision = createRevision(1);
      mergeChange = {
        ...createParsedChange(),
        revisions: {
          sha1: {
            ...revision,
            commit: {
              ...revision.commit!,
              parents: [
                {commit: 'p1' as CommitId, subject: 'parent 1'},
                {commit: 'p2' as CommitId, subject: 'parent 2'},
              ],
            },
          },
        },
      };
      testResolver(userModelToken).setPreferences({
        ...createDefaultPreferences(),
        default_base_for_merges: DefaultBase.FIRST_PARENT,
      });
      // `basePatchNum$` only emits while the view model and the change agree on
      // the change number.
      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: mergeChange._number,
        basePatchNum: PARENT,
        patchNum: ps1,
      });
    });

    test('basePatchNum$ applies the preference for merges', async () => {
      changeViewModel.updateState({basePatchNum: undefined});
      changeModel.updateStateChange(mergeChange);
      await waitUntilObserved(
        changeModel.basePatchNum$,
        x => x === FIRST_PARENT
      );
    });

    test('basePatchNum$ keeps an explicitly chosen PARENT', async () => {
      changeModel.updateStateChange(mergeChange);
      await waitUntilObserved(changeModel.basePatchNum$, x => x === PARENT);
    });

    test('urlBasePatchNum encodes PARENT as AUTO_MERGE for merges', () => {
      changeModel.updateStateChange(mergeChange);
      assert.equal(changeModel.urlBasePatchNum(PARENT, ps1), AUTO_MERGE);
      // Other bases are never overridden, so they are not affected.
      assert.equal(
        changeModel.urlBasePatchNum(FIRST_PARENT, ps1),
        FIRST_PARENT
      );
      assert.equal(
        changeModel.urlBasePatchNum(2 as BasePatchSetNum, ps1),
        2 as BasePatchSetNum
      );
    });

    test('urlBasePatchNum keeps PARENT for non-merges', () => {
      changeModel.updateStateChange(createParsedChange());
      assert.equal(changeModel.urlBasePatchNum(PARENT, ps1), PARENT);
    });

    // A lone `0` says "auto merge against the latest patchset", so the patchset
    // does not have to be pinned for the base to survive a page load.
    test('changeUrl encodes an auto-merge base as 0', () => {
      changeModel.updateStateChange(mergeChange);
      assert.equal(changeModel.changeUrl(), '/c/test-project/+/42/0');
    });

    test('changeUrl omits the base for non-merges', () => {
      changeModel.updateStateChange(createParsedChange());
      assert.equal(changeModel.changeUrl(), '/c/test-project/+/42');
    });
  });

  suite('urlBaseForCommit', () => {
    const firstParent = {
      ...createDefaultPreferences(),
      default_base_for_merges: DefaultBase.FIRST_PARENT,
    };
    const autoMerge = {
      ...createDefaultPreferences(),
      default_base_for_merges: DefaultBase.AUTO_MERGE,
    };

    test('spells out the base of a merge commit', () => {
      assert.equal(urlBaseForCommit(true, firstParent), FIRST_PARENT);
      assert.equal(urlBaseForCommit(true, autoMerge), AUTO_MERGE);
    });

    test('leaves the base out for a single parent commit', () => {
      assert.isUndefined(urlBaseForCommit(false, firstParent));
      assert.isUndefined(urlBaseForCommit(false, autoMerge));
    });
  });

  test('revision$ selector latest', async () => {
    changeViewModel.updateState({patchNum: undefined});
    changeModel.updateState({change: knownChange});
    await waitUntilObserved(changeModel.revision$, x => x?._number === 2);
  });

  test('revision$ selector 1', async () => {
    changeViewModel.updateState({patchNum: 1 as PatchSetNumber});
    changeModel.updateState({change: knownChange});
    await waitUntilObserved(changeModel.revision$, x => x?._number === 1);
  });

  test('latestRevision$ selector latest', async () => {
    changeViewModel.updateState({patchNum: undefined});
    changeModel.updateState({change: knownChange});
    await waitUntilObserved(changeModel.latestRevision$, x => x?._number === 2);
  });

  test('latestRevision$ selector 1', async () => {
    changeViewModel.updateState({patchNum: 1 as PatchSetNumber});
    changeModel.updateState({change: knownChange});
    await waitUntilObserved(changeModel.latestRevision$, x => x?._number === 2);
  });

  suite('loadRevisionParents', () => {
    test('does not fetch parents_data when basePatchNum is PARENT', async () => {
      stubRestApi('getChangeDetail').resolves(knownChange);
      const getChangeStub = stubRestApi('getChange').resolves(undefined);
      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: knownChange._number,
        basePatchNum: PARENT,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);
      assert.isFalse(getChangeStub.called);
    });

    test('lazily fetches parents_data when switching basePatchNum to a patchset', async () => {
      stubRestApi('getChangeDetail').resolves(knownChange);
      const parentsData1 = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent1' as CommitId,
          is_merged_in_target_branch: true,
        },
      ];
      const parentsData2 = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent2' as CommitId,
          is_merged_in_target_branch: true,
        },
      ];
      const getChangeStub = stubRestApi('getChange').resolves({
        ...createChange(),
        _number: knownChange._number,
        revisions: {
          sha1: {
            ...createRevision(1),
            description: 'patch 1',
            parents_data: parentsData1,
          },
          sha2: {
            ...createRevision(2),
            description: 'patch 2',
            parents_data: parentsData2,
          },
        },
      });

      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: knownChange._number,
        basePatchNum: PARENT,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);
      assert.isFalse(getChangeStub.called);

      // Switch basePatchNum to Patchset 1 in SPA mode.
      changeViewModel.updateState({basePatchNum: 1 as BasePatchSetNum});

      await waitUntilObserved(
        changeModel.baseRevision$,
        rev => rev?.parents_data !== undefined
      );
      await waitUntilObserved(
        changeModel.revision$,
        rev => rev?.parents_data !== undefined
      );
      assert.isTrue(getChangeStub.calledOnce);
      assert.deepEqual(getChangeStub.lastCall.args, [
        knownChange._number,
        undefined,
        listChangesOptionsToHex(
          ListChangesOption.ALL_REVISIONS,
          ListChangesOption.PARENTS,
          ListChangesOption.SKIP_DIFFSTAT
        ),
      ]);
      assert.equal(changeModel.getState().loadingStatus, LoadingStatus.LOADED);
    });

    test('does not fetch parents_data when already present on revisions', async () => {
      const getChangeStub = stubRestApi('getChange').resolves(undefined);
      const parentsData = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent1' as CommitId,
          is_merged_in_target_branch: true,
        },
      ];
      const changeWithParents: ParsedChangeInfo = {
        ...knownChange,
        revisions: {
          sha1: {...knownChange.revisions['sha1'], parents_data: parentsData},
          sha2: {...knownChange.revisions['sha2'], parents_data: parentsData},
        },
      };
      stubRestApi('getChangeDetail').resolves(changeWithParents);
      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: knownChange._number,
        basePatchNum: 1 as BasePatchSetNum,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);
      assert.isFalse(getChangeStub.called);
    });

    test('recovers and fetches parents_data after a transient getChange error', async () => {
      stubRestApi('getChangeDetail').resolves(knownChange);
      const parentsData = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent1' as CommitId,
          is_merged_in_target_branch: true,
        },
      ];
      const getChangeStub = stubRestApi('getChange');
      getChangeStub.onFirstCall().rejects(new Error('transient network error'));
      getChangeStub.onSecondCall().resolves({
        ...createChange(),
        _number: knownChange._number,
        revisions: {
          sha1: {
            ...createRevision(1),
            description: 'patch 1',
            parents_data: parentsData,
          },
          sha2: {
            ...createRevision(2),
            description: 'patch 2',
            parents_data: parentsData,
          },
        },
      });

      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: knownChange._number,
        basePatchNum: PARENT,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);

      // First patchset comparison fails transiently.
      changeViewModel.updateState({basePatchNum: 1 as BasePatchSetNum});
      await waitUntil(() => getChangeStub.callCount === 1);

      // Switching back to PARENT and re-selecting patchset 1 retries and succeeds.
      changeViewModel.updateState({basePatchNum: PARENT});
      changeViewModel.updateState({basePatchNum: 1 as BasePatchSetNum});

      await waitUntilObserved(
        changeModel.revision$,
        rev => rev?.parents_data !== undefined
      );
      assert.equal(getChangeStub.callCount, 2);
    });

    test('lazily fetches CURRENT_REVISION parents_data when open non-WIP change is submittable', async () => {
      const openChange: ParsedChangeInfo = {
        ...knownChange,
        current_revision: 'sha2' as CommitId,
      };
      stubRestApi('getChangeDetail').resolves(openChange);
      stubRestApi('getSubmittabilityInfo').resolves({
        changeNum: openChange._number,
        submittable: true,
        submitRequirements: [],
      });
      const parentsData2 = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent2' as CommitId,
          is_merged_in_target_branch: false,
          change_number: 100 as NumericChangeId,
        },
      ];
      const getChangeStub = stubRestApi('getChange').resolves({
        ...createChange(),
        _number: openChange._number,
        revisions: {
          sha2: {
            ...createRevision(2),
            description: 'patch 2',
            parents_data: parentsData2,
          },
        },
      });

      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: openChange._number,
        basePatchNum: PARENT,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);
      await waitUntilObserved(
        changeModel.revision$,
        rev => rev?.parents_data !== undefined
      );

      assert.isTrue(getChangeStub.calledOnce);
      assert.deepEqual(getChangeStub.lastCall.args, [
        openChange._number,
        undefined,
        listChangesOptionsToHex(
          ListChangesOption.CURRENT_REVISION,
          ListChangesOption.PARENTS,
          ListChangesOption.SKIP_DIFFSTAT
        ),
      ]);
    });

    test('does not fetch parents_data on PARENT base when WIP, merged, non-submittable, edit, or stale submittabilityInfo', async () => {
      const getChangeStub = stubRestApi('getChange').resolves(undefined);
      const edit = createEditInfo();
      const baseChange: ParsedChangeInfo = {
        ...knownChange,
        current_revision: 'sha2' as CommitId,
      };

      // 1. Not submittable.
      changeModel.updateState({
        change: baseChange,
        submittabilityInfo: {
          changeNum: baseChange._number,
          submittable: false,
          submitRequirements: [],
        },
      });
      // 2. Work in progress even if submittable is true.
      changeModel.updateState({
        change: {...baseChange, work_in_progress: true},
        submittabilityInfo: {
          changeNum: baseChange._number,
          submittable: true,
          submitRequirements: [],
        },
      });
      // 3. Merged status.
      changeModel.updateState({
        change: {...baseChange, status: ChangeStatus.MERGED},
        submittabilityInfo: {
          changeNum: baseChange._number,
          submittable: true,
          submitRequirements: [],
        },
      });
      // 4. Active EDIT as current_revision.
      const changeWithEdit = updateChangeWithEdit({...baseChange}, edit)!;
      changeModel.updateState({
        change: changeWithEdit,
        submittabilityInfo: {
          changeNum: baseChange._number,
          submittable: true,
          submitRequirements: [],
        },
      });
      // 5. Stale submittabilityInfo from a different changeNum.
      changeModel.updateState({
        change: baseChange,
        submittabilityInfo: {
          changeNum: 999999 as NumericChangeId,
          submittable: true,
          submitRequirements: [],
        },
      });

      assert.isFalse(getChangeStub.called);
    });

    test('does not cancel or duplicate in-flight ALL_REVISIONS fetch when submittability resolves', async () => {
      const openChange: ParsedChangeInfo = {
        ...knownChange,
        current_revision: 'sha2' as CommitId,
      };
      stubRestApi('getChangeDetail').resolves(openChange);
      const srsPromise = mockPromise<SubmittabilityInfo | undefined>();
      stubRestApi('getSubmittabilityInfo').callsFake(() => srsPromise);
      const getChangePromise = mockPromise<ChangeInfo | undefined>();
      const getChangeStub = stubRestApi('getChange').callsFake(
        () => getChangePromise
      );

      changeViewModel.setState({
        ...createChangeViewState(),
        changeNum: openChange._number,
        basePatchNum: 1 as BasePatchSetNum,
        patchNum: 2 as PatchSetNumber,
      });
      await waitForLoadingStatus(LoadingStatus.LOADED);
      assert.equal(getChangeStub.callCount, 1);

      // Submittability resolves while ALL_REVISIONS fetch is still in flight.
      srsPromise.resolve({
        changeNum: openChange._number,
        submittable: true,
        submitRequirements: [],
      });
      await waitUntilObserved(
        changeModel.submittable$,
        submittable => submittable === true
      );
      assert.equal(getChangeStub.callCount, 1);

      const parentsData = [
        {
          branch_name: 'refs/heads/main' as BranchName,
          commit_id: 'parent1' as CommitId,
          is_merged_in_target_branch: true,
        },
      ];
      getChangePromise.resolve({
        ...createChange(),
        _number: openChange._number,
        revisions: {
          sha1: {
            ...createRevision(1),
            description: 'patch 1',
            parents_data: parentsData,
          },
          sha2: {
            ...createRevision(2),
            description: 'patch 2',
            parents_data: parentsData,
          },
        },
      });
      await waitUntilObserved(
        changeModel.revision$,
        rev => rev?.parents_data !== undefined
      );
      assert.equal(getChangeStub.callCount, 1);
    });
  });
});
