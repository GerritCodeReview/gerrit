// Copyright (C) 2013 The Android Open Source Project
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package com.google.gerrit.acceptance.rest.change;

import static com.google.common.truth.Truth.assertThat;
import static com.google.common.truth.Truth.assertWithMessage;
import static com.google.gerrit.acceptance.GitUtil.getChangeId;
import static com.google.gerrit.acceptance.GitUtil.pushHead;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allowLabel;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.block;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;

import com.google.common.cache.Cache;
import com.google.common.collect.ImmutableList;
import com.google.gerrit.acceptance.PushOneCommit;
import com.google.gerrit.acceptance.TestAccount;
import com.google.gerrit.acceptance.TestProjectInput;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.acceptance.testsuite.request.RequestScopeOperations;
import com.google.gerrit.entities.BranchNameKey;
import com.google.gerrit.entities.PatchSet;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.entities.Project;
import com.google.gerrit.extensions.api.projects.BranchInput;
import com.google.gerrit.extensions.api.projects.ConfigInput;
import com.google.gerrit.extensions.client.ChangeStatus;
import com.google.gerrit.extensions.client.InheritableBoolean;
import com.google.gerrit.extensions.client.SubmitType;
import com.google.gerrit.extensions.common.ChangeInfo;
import com.google.gerrit.server.change.MergeabilityComputationBehavior;
import com.google.gerrit.server.project.testing.TestLabels;
import com.google.gerrit.server.query.change.ConflictKey;
import com.google.gerrit.server.query.change.ConflictsCacheImpl;
import com.google.inject.Inject;
import com.google.inject.name.Named;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.revwalk.RevCommit;
import org.eclipse.jgit.revwalk.RevWalk;
import org.junit.Test;

public abstract class AbstractSubmitByRebase extends AbstractSubmit {
  @Inject private ProjectOperations projectOperations;
  @Inject private RequestScopeOperations requestScopeOperations;

  @Inject
  @Named(ConflictsCacheImpl.NAME)
  private Cache<ConflictKey, Boolean> conflictsCache;

  @Override
  protected abstract SubmitType getSubmitType();

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitWithRebase() throws Throwable {
    submitWithRebase(admin);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitWithRebaseWithoutAddPatchSetPermission() throws Throwable {
    projectOperations
        .project(project)
        .forUpdate()
        .add(block(Permission.ADD_PATCH_SET).ref("refs/*").group(REGISTERED_USERS))
        .add(allow(Permission.SUBMIT).ref("refs/heads/*").group(REGISTERED_USERS))
        .add(
            allowLabel(TestLabels.codeReview().getName())
                .ref("refs/heads/*")
                .group(REGISTERED_USERS)
                .range(-2, 2))
        .update();

    submitWithRebase(user);
  }

  protected ImmutableList<PushOneCommit.Result> submitWithRebase(TestAccount submitter)
      throws Throwable {
    requestScopeOperations.setApiUser(submitter.id());
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change = createChange("Change 1", "a.txt", "content");
    submit(change.getChangeId());

    RevCommit headAfterFirstSubmit = projectOperations.project(project).getHead("master");
    testRepo.reset(initialHead);
    PushOneCommit.Result change2 = createChange("Change 2", "b.txt", "other content");
    submit(change2.getChangeId());
    assertRebase(testRepo, false);
    RevCommit headAfterSecondSubmit = projectOperations.project(project).getHead("master");
    assertThat(headAfterSecondSubmit.getParent(0)).isEqualTo(headAfterFirstSubmit);
    assertApproved(change2.getChangeId(), submitter);
    assertCurrentRevision(change2.getChangeId(), 2, headAfterSecondSubmit);
    assertSubmitter(change2.getChangeId(), 1, submitter);
    assertSubmitter(change2.getChangeId(), 2, submitter);
    assertPersonEquals(admin.newIdent(), headAfterSecondSubmit.getAuthorIdent());
    assertPersonEquals(submitter.newIdent(), headAfterSecondSubmit.getCommitterIdent());

    assertRefUpdatedEvents(
        initialHead, headAfterFirstSubmit, headAfterFirstSubmit, headAfterSecondSubmit);
    assertChangeMergedEvents(
        change.getChangeId(),
        headAfterFirstSubmit.name(),
        change2.getChangeId(),
        headAfterSecondSubmit.name());
    return ImmutableList.of(change, change2);
  }

  @Test
  public void submitWithRebaseMultipleChanges() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content");
    submit(change1.getChangeId());
    RevCommit headAfterFirstSubmit = projectOperations.project(project).getHead("master");
    if (getSubmitType() == SubmitType.REBASE_ALWAYS) {
      assertCurrentRevision(change1.getChangeId(), 2, headAfterFirstSubmit);
    } else {
      assertThat(headAfterFirstSubmit.name()).isEqualTo(change1.getCommit().name());
    }

    testRepo.reset(initialHead);
    PushOneCommit.Result change2 = createChange("Change 2", "b.txt", "other content");
    assertThat(change2.getCommit().getParent(0)).isNotEqualTo(change1.getCommit());
    PushOneCommit.Result change3 = createChange("Change 3", "c.txt", "third content");
    PushOneCommit.Result change4 = createChange("Change 4", "d.txt", "fourth content");
    approve(change2.getChangeId());
    approve(change3.getChangeId());
    submit(change4.getChangeId());

    assertRebase(testRepo, false);
    assertApproved(change2.getChangeId());
    assertApproved(change3.getChangeId());
    assertApproved(change4.getChangeId());

    RevCommit headAfterSecondSubmit = parse(projectOperations.project(project).getHead("master"));
    assertThat(headAfterSecondSubmit.getShortMessage()).isEqualTo("Change 4");
    assertThat(headAfterSecondSubmit).isNotEqualTo(change4.getCommit());
    assertCurrentRevision(change4.getChangeId(), 2, headAfterSecondSubmit);

    RevCommit parent = parse(headAfterSecondSubmit.getParent(0));
    assertThat(parent.getShortMessage()).isEqualTo("Change 3");
    assertThat(parent).isNotEqualTo(change3.getCommit());
    assertCurrentRevision(change3.getChangeId(), 2, parent);

    RevCommit grandparent = parse(parent.getParent(0));
    assertThat(grandparent).isNotEqualTo(change2.getCommit());
    assertCurrentRevision(change2.getChangeId(), 2, grandparent);

    RevCommit greatgrandparent = parse(grandparent.getParent(0));
    assertThat(greatgrandparent).isEqualTo(headAfterFirstSubmit);
    if (getSubmitType() == SubmitType.REBASE_ALWAYS) {
      assertCurrentRevision(change1.getChangeId(), 2, greatgrandparent);
    } else {
      assertCurrentRevision(change1.getChangeId(), 1, greatgrandparent);
    }

    assertRefUpdatedEvents(
        initialHead, headAfterFirstSubmit, headAfterFirstSubmit, headAfterSecondSubmit);
    assertChangeMergedEvents(
        change1.getChangeId(),
        headAfterFirstSubmit.name(),
        change2.getChangeId(),
        headAfterSecondSubmit.name(),
        change3.getChangeId(),
        headAfterSecondSubmit.name(),
        change4.getChangeId(),
        headAfterSecondSubmit.name());
  }

  @Test
  public void submitMergeCommitThatDependsOnNormalChangeViaTheFirstParent() throws Throwable {
    /*
         *  change2 (merge, rebased)
         | \
         *  \  change1 (rebased)
         |   |
         *   | change3 (new tip, rebased if 'Merge Always')
         |   |
         | * | change2 (merge)
         | |\|
         | | |
         | * | change1
          \|/
           * initialHead
    */
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change1 = createChange("Added a", "a.txt", "");

    PushOneCommit change2Push =
        pushFactory.create(admin.newIdent(), testRepo, "Merge to master", "m.txt", "");
    change2Push.setParents(ImmutableList.of(change1.getCommit(), initialHead));
    PushOneCommit.Result change2 = change2Push.to("refs/for/master");

    testRepo.reset(initialHead);
    PushOneCommit.Result change3 = createChange("New tip", "b.txt", "");

    approve(change3.getChangeId());
    submit(change3.getChangeId());

    approve(change1.getChangeId());
    approve(change2.getChangeId());
    submit(change2.getChangeId());

    RevCommit newHead = projectOperations.project(project).getHead("master");
    assertThat(newHead.getParentCount()).isEqualTo(2);

    RevCommit headParent1 = parse(newHead.getParent(0).getId());
    RevCommit headParent2 = parse(newHead.getParent(1).getId());

    assertCurrentRevision(change1.getChangeId(), 2, headParent1.getId());
    assertThat(headParent2.getId()).isEqualTo(initialHead.getId());

    assertThat(headParent1.getParentCount()).isEqualTo(1);
    RevCommit headGrandparent1 = parse(headParent1.getParent(0).getId());
    if (getSubmitType() == SubmitType.REBASE_ALWAYS) {
      assertCurrentRevision(change3.getChangeId(), 2, headGrandparent1.getId());
    } else {
      assertThat(change3.getCommit().getId()).isEqualTo(headGrandparent1.getId());
    }

    assertThat(headGrandparent1.getParentCount()).isEqualTo(1);
    assertThat(headGrandparent1.getParent(0).getId()).isEqualTo(initialHead.getId());
  }

  @Test
  public void submitMergeCommitThatDependsOnNormalChangeViaTheSecondParent() throws Throwable {
    /*
       *  change2 (merge, rebased)
       | \
       *  \  change3 (new tip, rebased if 'Rebase Always')
       |   |
       | * | change2 (merge)
       | |\|
       | | * change1
       | |/
       | |
       |/
       * initialHead
    */
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change1 = createChange("Added a", "a.txt", "");

    PushOneCommit change2Push =
        pushFactory.create(admin.newIdent(), testRepo, "Merge to master", "m.txt", "");
    change2Push.setParents(ImmutableList.of(initialHead, change1.getCommit()));
    PushOneCommit.Result change2 = change2Push.to("refs/for/master");

    testRepo.reset(initialHead);
    PushOneCommit.Result change3 = createChange("New tip", "b.txt", "");

    approve(change3.getChangeId());
    submit(change3.getChangeId());

    approve(change1.getChangeId());
    approve(change2.getChangeId());
    submit(change2.getChangeId());

    RevCommit newHead = projectOperations.project(project).getHead("master");
    assertThat(newHead.getParentCount()).isEqualTo(2);

    RevCommit headParent1 = parse(newHead.getParent(0).getId());
    RevCommit headParent2 = parse(newHead.getParent(1).getId());

    if (getSubmitType() == SubmitType.REBASE_ALWAYS) {
      assertCurrentRevision(change3.getChangeId(), 2, headParent1.getId());
    } else {
      assertThat(change3.getCommit().getId()).isEqualTo(headParent1.getId());
    }
    assertThat(headParent1.getParentCount()).isEqualTo(1);
    assertThat(headParent1.getParent(0)).isEqualTo(initialHead);

    assertThat(headParent2.getId()).isEqualTo(change1.getCommit().getId());
    assertThat(headParent2.getParentCount()).isEqualTo(1);

    RevCommit headGrandparent = parse(headParent2.getParent(0).getId());

    assertThat(headGrandparent.getId()).isEqualTo(initialHead.getId());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitWithContentMerge_Conflict() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change = createChange("Change 1", "a.txt", "content");
    submit(change.getChangeId());

    RevCommit headAfterFirstSubmit = projectOperations.project(project).getHead("master");
    testRepo.reset(initialHead);
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "other content");
    submitWithConflict(
        change2.getChangeId(),
        String.format(
            """
            Cannot rebase %s: Change %s could not be rebased due to a conflict during merge.

            merge conflict(s):
            * a.txt
            """,
            change2.getCommit().name(), change2.getChange().getId()));
    RevCommit head = projectOperations.project(project).getHead("master");
    assertThat(head).isEqualTo(headAfterFirstSubmit);
    assertCurrentRevision(change2.getChangeId(), 1, change2.getCommit());
    assertNoSubmitter(change2.getChangeId(), 1);

    assertRefUpdatedEvents(initialHead, headAfterFirstSubmit);
    assertChangeMergedEvents(change.getChangeId(), headAfterFirstSubmit.name());
  }

  protected RevCommit parse(ObjectId id) throws Throwable {
    try (Repository repo = repoManager.openRepository(project);
        RevWalk rw = new RevWalk(repo)) {
      RevCommit c = rw.parseCommit(id);
      rw.parseBody(c);
      return c;
    }
  }

  @Test
  public void submitAfterReorderOfCommits() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    // Create two commits and push.
    RevCommit c1 = commitBuilder().add("a.txt", "1").message("subject: 1").create();
    RevCommit c2 = commitBuilder().add("b.txt", "2").message("subject: 2").create();
    pushHead(testRepo, "refs/for/master", false);

    String id1 = getChangeId(testRepo, c1).get();
    String id2 = getChangeId(testRepo, c2).get();

    // Swap the order of commits and push again.
    testRepo.reset("HEAD~2");
    testRepo.cherryPick(c2);
    testRepo.cherryPick(c1);
    pushHead(testRepo, "refs/for/master", false);

    approve(id1);
    approve(id2);
    submit(id1);
    RevCommit headAfterSubmit = projectOperations.project(project).getHead("master");

    assertRefUpdatedEvents(initialHead, headAfterSubmit);
    assertChangeMergedEvents(id2, headAfterSubmit.name(), id1, headAfterSubmit.name());
  }

  @Test
  public void submitChangesAfterBranchOnSecond() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change = createChange();
    approve(change.getChangeId());

    PushOneCommit.Result change2 = createChange();
    approve(change2.getChangeId());
    Project.NameKey project = change2.getChange().change().getProject();
    BranchNameKey branch = BranchNameKey.create(project, "branch");
    createBranchWithRevision(branch, change2.getCommit().getName());
    gApi.changes().id(change2.getChangeId()).current().submit();
    assertMerged(change2.getChangeId());
    assertMerged(change.getChangeId());

    RevCommit newHead = projectOperations.project(this.project).getHead("master");
    assertRefUpdatedEvents(initialHead, newHead);
    assertChangeMergedEvents(
        change.getChangeId(), newHead.name(), change2.getChangeId(), newHead.name());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitFastForwardIdenticalTree() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "a");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "a");

    assertThat(change1.getCommit().getTree()).isEqualTo(change2.getCommit().getTree());

    // for rebase if necessary, otherwise, the manual rebase of change2 will
    // fail since change1 would be merged as fast forward
    testRepo.reset(initialHead);
    PushOneCommit.Result change0 = createChange("Change 0", "b.txt", "b");
    submit(change0.getChangeId());
    RevCommit headAfterChange0 = projectOperations.project(project).getHead("master");
    assertThat(headAfterChange0.getShortMessage()).isEqualTo("Change 0");

    submit(change1.getChangeId());
    RevCommit headAfterChange1 = projectOperations.project(project).getHead("master");
    assertThat(headAfterChange1.getShortMessage()).isEqualTo("Change 1");
    assertThat(headAfterChange0).isEqualTo(headAfterChange1.getParent(0));

    // Do manual rebase first.
    gApi.changes().id(change2.getChangeId()).current().rebase();
    submit(change2.getChangeId());
    RevCommit headAfterChange2 = projectOperations.project(project).getHead("master");
    assertThat(headAfterChange2.getShortMessage()).isEqualTo("Change 2");
    assertThat(headAfterChange1).isEqualTo(headAfterChange2.getParent(0));

    ChangeInfo info2 = info(change2.getChangeId());
    assertThat(info2.status).isEqualTo(ChangeStatus.MERGED);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitChainOneByOne() throws Throwable {
    PushOneCommit.Result change1 = createChange("subject 1", "fileName 1", "content 1");
    PushOneCommit.Result change2 = createChange("subject 2", "fileName 2", "content 2");
    submit(change1.getChangeId());
    submit(change2.getChangeId());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitChainFailsOnRework() throws Throwable {
    PushOneCommit.Result change1 = createChange("subject 1", "fileName 1", "content 1");
    RevCommit headAfterChange1 = change1.getCommit();
    PushOneCommit.Result change2 = createChange("subject 2", "fileName 2", "content 2");
    testRepo.reset(headAfterChange1);
    change1 =
        amendChange(change1.getChangeId(), "subject 1 amend", "fileName 2", "rework content 2");
    submit(change1.getChangeId());
    headAfterChange1 = projectOperations.project(project).getHead("master");

    submitWithConflict(
        change2.getChangeId(),
        String.format(
            """
            Cannot rebase %s: Change %s could not be rebased due to a conflict during merge.

            merge conflict(s):
            * fileName 2
            """,
            change2.getCommit().name(), change2.getChange().getId()));
    assertThat(projectOperations.project(project).getHead("master")).isEqualTo(headAfterChange1);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitChainOneByOneManualRebase() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");
    PushOneCommit.Result change1 = createChange("subject 1", "fileName 1", "content 1");
    PushOneCommit.Result change2 = createChange("subject 2", "fileName 2", "content 2");

    // for rebase if necessary, otherwise, the manual rebase of change2 will
    // fail since change1 would be merged as fast forward
    testRepo.reset(initialHead);
    PushOneCommit.Result change = createChange();
    submit(change.getChangeId());

    submit(change1.getChangeId());
    // Do manual rebase first.
    gApi.changes().id(change2.getChangeId()).current().rebase();
    submit(change2.getChangeId());
  }

  @Test
  public void dependencyOnOutdatedPatchSetPreventsRebase() throws Throwable {
    // Create a change
    PushOneCommit change = pushFactory.create(user.newIdent(), testRepo, "fix", "a.txt", "foo");
    PushOneCommit.Result changeResult = change.to("refs/for/master");
    PatchSet.Id patchSetId = changeResult.getPatchSetId();

    // Create a successor change.
    PushOneCommit change2 =
        pushFactory.create(user.newIdent(), testRepo, "feature", "b.txt", "bar");
    PushOneCommit.Result change2Result = change2.to("refs/for/master");

    // Create new patch set for first change.
    testRepo.reset(changeResult.getCommit().name());
    amendChange(changeResult.getChangeId());

    // Approve both changes
    approve(changeResult.getChangeId());
    approve(change2Result.getChangeId());

    // submit button is disabled.
    if (mcb != MergeabilityComputationBehavior.NEVER) {
      assertSubmitDisabled(change2Result.getChangeId());
    }

    submitWithConflict(
        change2Result.getChangeId(),
        "Failed to submit 2 changes due to the following problems:\n"
            + "Change "
            + change2Result.getChange().getId()
            + ": Depends on commit that cannot be merged."
            + " Commit "
            + change2Result.getCommit().name()
            + " depends on commit "
            + changeResult.getCommit().name()
            + ", which is outdated patch set "
            + patchSetId.get()
            + " of change "
            + changeResult.getChange().getId()
            + ". The latest patch set is "
            + changeResult.getPatchSetId().get()
            + ".");

    assertRefUpdatedEvents();
    assertChangeMergedEvents();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitStackedChanges() throws Throwable {
    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    assertMergeable(change1.getChangeId());
    assertMergeable(change2.getChangeId());

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    assertMergeable(change2.getChangeId());

    approve(change2.getChangeId());
    submit(change2.getChangeId());

    verifyStackedSubmissionHistory(change1, change2, /* hasConcurrentCommit= */ false);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitStackedChangesWithConcurrentCommit() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    assertMergeable(change1.getChangeId());
    assertMergeable(change2.getChangeId());

    // Submitting Change 1 forces a rebase onto the concurrent commit under both strategies,
    // rewriting Change 1's SHA on master.
    approve(change1.getChangeId());
    submit(change1.getChangeId());

    // Stacked child Change 2 must remain mergeable despite Change 1's SHA changing on submit.
    assertMergeable(change2.getChangeId());

    approve(change2.getChangeId());
    submit(change2.getChangeId());

    verifyStackedSubmissionHistory(change1, change2, /* hasConcurrentCommit= */ true);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.FALSE)
  public void submitStackedChangesWithConcurrentCommitWithoutContentMerge() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    assertMergeable(change1.getChangeId());
    assertMergeable(change2.getChangeId());

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    assertMergeable(change2.getChangeId());

    approve(change2.getChangeId());
    submit(change2.getChangeId());

    verifyStackedSubmissionHistory(change1, change2, /* hasConcurrentCommit= */ true);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void stackedChangeConflictingWithCommitAfterRebasedAncestor() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    // Change 1 is rebased on submit, so Change 2 is only mergeable via the rebased-ancestor base.
    approve(change1.getChangeId());
    submit(change1.getChangeId());
    assertMergeable(change2.getChangeId());

    // A later commit rewrites the line that Change 2 edits. The retry with the rebased ancestor
    // as the merge base must still report this real conflict.
    testRepo.git().fetch().call();
    testRepo.reset(projectOperations.project(project).getHead("master"));
    PushOneCommit.Result conflicting = createChange("Conflicting Commit", "a.txt", "other");
    approve(conflicting.getChangeId());
    submit(conflicting.getChangeId());
    assertNotMergeable(change2.getChangeId());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitStackedChangesTogether() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    approve(change1.getChangeId());
    approve(change2.getChangeId());

    // Submitting child Change 2 directly submits and rebases both changes in topological order.
    submit(change2.getChangeId());

    verifyStackedSubmissionHistory(change1, change2, /* hasConcurrentCommit= */ true);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitStackedChangesWithContentMergeConflict() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Conflicting Commit", "a.txt", "conflicting content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    RevCommit headAfterConcurrent = projectOperations.project(project).getHead("master");

    submitWithConflict(
        change1.getChangeId(),
        String.format(
            """
            Cannot rebase %s: Change %s could not be rebased due to a conflict during merge.

            merge conflict(s):
            * a.txt
            """,
            change1.getCommit().name(), change1.getChange().getId()));

    assertThat(projectOperations.project(project).getHead("master")).isEqualTo(headAfterConcurrent);
    assertNew(change1.getChangeId());
    assertNew(change2.getChangeId());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void submitDeeplyStackedChanges() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");
    PushOneCommit.Result change3 =
        createChange("Change 3", "a.txt", "content 1\ncontent 2\ncontent 3");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    // Change 1 was rebased on submit, so neither its child nor its grandchild shares a commit with
    // master after the original base. Both must still be reported as mergeable.
    assertMergeable(change2.getChangeId());
    assertMergeable(change3.getChangeId());

    approve(change2.getChangeId());
    submit(change2.getChangeId());

    assertMergeable(change3.getChangeId());

    approve(change3.getChangeId());
    submit(change3.getChangeId());

    RevCommit masterHead = parse(projectOperations.project(project).getHead("master"));
    assertThat(masterHead.getShortMessage()).isEqualTo("Change 3");

    RevCommit masterParent = parse(masterHead.getParent(0));
    assertThat(masterParent.getShortMessage()).isEqualTo("Change 2");

    RevCommit masterGrandparent = parse(masterParent.getParent(0));
    assertThat(masterGrandparent.getShortMessage()).isEqualTo("Change 1");

    RevCommit masterGreatGrandparent = parse(masterGrandparent.getParent(0));
    assertThat(masterGreatGrandparent.getShortMessage()).isEqualTo("Concurrent Commit");

    // Both strategies rebase deep chains to Patchset 2 when forced by concurrent commits.
    assertCurrentRevision(change3.getChangeId(), 2, masterHead);
    assertCurrentRevision(change2.getChangeId(), 2, masterParent);
    assertCurrentRevision(change1.getChangeId(), 2, masterGrandparent);
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void stackedChangeOnAbandonedChangeAfterRebasedAncestor() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 1\ncontent 2");
    PushOneCommit.Result change3 =
        createChange("Change 3", "a.txt", "content 1\ncontent 2\ncontent 3");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    // Abandon before change1's submit so the post-submit reindex evaluates change3 while change2
    // is already abandoned.
    gApi.changes().id(change2.getChangeId()).abandon();

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    assertMergeable(change3.getChangeId());
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsDoesNotReportAncestorOfQueriedChange() throws Throwable {
    createChange("Change 1", "a.txt", "content 1");
    PushOneCommit.Result change2 = createChange("Change 2", "a.txt", "content 2");

    // change1 can only be submitted together with or before change2, so they cannot conflict even
    // though change2 rewrites the line that change1 adds.
    assertThat(gApi.changes().query("conflicts:" + change2.getChange().getId().get()).get())
        .isEmpty();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithRebasedAncestorIsSymmetric_queryStackedChangeFirst() throws Throwable {
    String[] ids =
        createStackedAndIndependentChangeAfterRebasedAncestor("line 1\nline 2\nline 3 changed");
    assertThat(gApi.changes().query("conflicts:" + ids[0]).get()).isEmpty();
    assertThat(gApi.changes().query("conflicts:" + ids[1]).get()).isEmpty();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithRebasedAncestorIsSymmetric_queryIndependentChangeFirst()
      throws Throwable {
    String[] ids =
        createStackedAndIndependentChangeAfterRebasedAncestor("line 1\nline 2\nline 3 changed");
    assertThat(gApi.changes().query("conflicts:" + ids[1]).get()).isEmpty();
    assertThat(gApi.changes().query("conflicts:" + ids[0]).get()).isEmpty();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithRebasedAncestorReportsRealConflict_queryStackedChangeFirst()
      throws Throwable {
    String[] ids =
        createStackedAndIndependentChangeAfterRebasedAncestor("line 1 other\nline 2\nline 3");
    assertThat(conflictNumbers(ids[0])).containsExactly(Integer.parseInt(ids[1]));
    assertThat(conflictNumbers(ids[1])).containsExactly(Integer.parseInt(ids[0]));
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithRebasedAncestorReportsRealConflict_queryIndependentChangeFirst()
      throws Throwable {
    String[] ids =
        createStackedAndIndependentChangeAfterRebasedAncestor("line 1 other\nline 2\nline 3");
    assertThat(conflictNumbers(ids[1])).containsExactly(Integer.parseInt(ids[0]));
    assertThat(conflictNumbers(ids[0])).containsExactly(Integer.parseInt(ids[1]));
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithSubmittedMiddleAncestorNotInTarget_queryStackedChangeFirst()
      throws Throwable {
    String[] ids =
        createDeepStackWithSubmittedMiddleAncestor(
            "line 1\nline 2\nline 3\nline 4\nline 5 changed");
    assertThat(gApi.changes().query("conflicts:" + ids[0]).get()).isEmpty();
    assertThat(gApi.changes().query("conflicts:" + ids[1]).get()).isEmpty();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithSubmittedMiddleAncestorNotInTarget_queryIndependentChangeFirst()
      throws Throwable {
    String[] ids =
        createDeepStackWithSubmittedMiddleAncestor(
            "line 1\nline 2\nline 3\nline 4\nline 5 changed");
    assertThat(gApi.changes().query("conflicts:" + ids[1]).get()).isEmpty();
    assertThat(gApi.changes().query("conflicts:" + ids[0]).get()).isEmpty();
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithSubmittedMiddleAncestorNotInTargetReportsRealConflict()
      throws Throwable {
    String[] ids =
        createDeepStackWithSubmittedMiddleAncestor("line 1\nline 2\nline 3 other\nline 4\nline 5");
    assertThat(conflictNumbers(ids[0])).containsExactly(Integer.parseInt(ids[1]));
    assertThat(conflictNumbers(ids[1])).containsExactly(Integer.parseInt(ids[0]));
  }

  @Test
  @TestProjectInput(useContentMerge = InheritableBoolean.TRUE)
  public void conflictsWithTwoOutdatedPatchSetsOfSameMergedChangeIsSymmetric() throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    // Push commit R to another branch so two different patch sets of change C can be stacked on R,
    // and R itself can later be uploaded as PS 3 of C and submitted.
    ConfigInput configInput = new ConfigInput();
    configInput.rejectImplicitMerges = InheritableBoolean.FALSE;
    gApi.projects().name(project.get()).config(configInput);

    BranchInput in = new BranchInput();
    in.revision = initialHead.getName();
    gApi.projects().name(project.get()).branch("refs/heads/other").create(in);
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.PUSH).ref("refs/heads/other").group(REGISTERED_USERS))
        .update();

    testRepo.reset(initialHead);
    String changeId = "I" + "1".repeat(40);
    RevCommit commitR =
        commitBuilder().message("Commit R\n\nChange-Id: " + changeId).add("a.txt", "r").create();
    pushHead(testRepo, "refs/heads/other", false);

    // PS 1 of C (commit P) + child B modifying a.txt.
    commitBuilder().message("Change C PS1\n\nChange-Id: " + changeId).add("a.txt", "p").create();
    pushHead(testRepo, "refs/for/master%base=" + commitR.name(), false);
    PushOneCommit.Result changeB = createChange("Change B", "a.txt", "b");

    // PS 2 of C (commit Q) + child A touching an unrelated file (inherits a.txt = "q").
    testRepo.reset(commitR);
    commitBuilder().message("Change C PS2\n\nChange-Id: " + changeId).add("a.txt", "q").create();
    pushHead(testRepo, "refs/for/master%base=" + commitR.name(), false);
    PushOneCommit.Result changeA = createChange("Change A", "other.txt", "a");

    // PS 3 of C (commit R) submitted to master.
    testRepo.reset(commitR);
    pushHead(testRepo, "refs/for/master%base=" + initialHead.name(), false);
    approve(changeId);
    submit(changeId);

    // Both A and B have an outdated patch set of merged change C in their ancestry; regardless of
    // query order (with a cold conflicts cache), conflicts: must give a symmetric answer for
    // (A, B).
    int numA = changeA.getChange().getId().get();
    int numB = changeB.getChange().getId().get();
    boolean bInConflictsA = conflictNumbers(String.valueOf(numA)).contains(numB);
    conflictsCache.invalidateAll();
    boolean aInConflictsB = conflictNumbers(String.valueOf(numB)).contains(numA);
    assertThat(bInConflictsA).isEqualTo(aInConflictsB);
  }

  private ImmutableList<Integer> conflictNumbers(String changeId) throws Exception {
    return gApi.changes().query("conflicts:" + changeId).get().stream()
        .map(c -> c._number)
        .collect(ImmutableList.toImmutableList());
  }

  /**
   * Creates a stack Change 1 <- Change 2 <- Change 3, submits Change 1 so it is rebased onto a
   * concurrent commit, creates Change 4 on top of that branch tip with {@code change4Content}, and
   * then submits Change 2 so its rebased commit is not in Change 4 (or Change 1).
   *
   * @return the change numbers of Change 3 and Change 4
   */
  private String[] createDeepStackWithSubmittedMiddleAncestor(String change4Content)
      throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 =
        createChange("Change 1", "a.txt", "line 1\nline 2\nline 3\nline 4\nline 5");
    PushOneCommit.Result change2 =
        createChange("Change 2", "a.txt", "line 1 changed\nline 2\nline 3\nline 4\nline 5");
    PushOneCommit.Result change3 =
        createChange("Change 3", "a.txt", "line 1 changed\nline 2\nline 3 changed\nline 4\nline 5");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    testRepo.git().fetch().call();
    testRepo.reset(projectOperations.project(project).getHead("master"));
    PushOneCommit.Result change4 = createChange("Change 4", "a.txt", change4Content);

    approve(change2.getChangeId());
    submit(change2.getChangeId());

    return new String[] {
      String.valueOf(change3.getChange().getId().get()),
      String.valueOf(change4.getChange().getId().get())
    };
  }

  /**
   * Creates Change 2 stacked on Change 1, submits Change 1 so that it is rebased onto a concurrent
   * commit, and then creates Change 3 on top of the new branch tip with {@code change3Content}.
   *
   * @return the change numbers of Change 2 and Change 3
   */
  private String[] createStackedAndIndependentChangeAfterRebasedAncestor(String change3Content)
      throws Throwable {
    RevCommit initialHead = projectOperations.project(project).getHead("master");

    PushOneCommit.Result change1 = createChange("Change 1", "a.txt", "line 1\nline 2\nline 3");
    PushOneCommit.Result change2 =
        createChange("Change 2", "a.txt", "line 1 changed\nline 2\nline 3");

    testRepo.reset(initialHead);
    PushOneCommit.Result concurrent =
        createChange("Concurrent Commit", "b.txt", "concurrent content");
    approve(concurrent.getChangeId());
    submit(concurrent.getChangeId());

    approve(change1.getChangeId());
    submit(change1.getChangeId());

    testRepo.git().fetch().call();
    testRepo.reset(projectOperations.project(project).getHead("master"));
    PushOneCommit.Result change3 = createChange("Change 3", "a.txt", change3Content);

    // The conflicts cache is keyed by the sorted pair of commits, so the first query decides the
    // answer for both; callers run the queries in both orders.
    return new String[] {
      String.valueOf(change2.getChange().getId().get()),
      String.valueOf(change3.getChange().getId().get())
    };
  }

  /**
   * Asserts that the change is mergeable both in the index and when computed on demand in a
   * request.
   *
   * <p>The index is checked first: the reindex after a ref update computes mergeability without a
   * user in scope, and the Mergeable REST endpoint recomputes it in request scope and reindexes the
   * change if the value differs, which would hide a wrong indexed value.
   */
  private void assertMergeable(String changeId) throws Exception {
    if (mcb.includeInIndex()) {
      assertWithMessage("change %s is not indexed as mergeable", changeId)
          .that(gApi.changes().query("is:mergeable change:" + changeId).get())
          .hasSize(1);
    }
    assertThat(gApi.changes().id(changeId).current().mergeable().mergeable).isTrue();
  }

  private void assertNotMergeable(String changeId) throws Exception {
    if (mcb.includeInIndex()) {
      assertWithMessage("change %s is indexed as mergeable", changeId)
          .that(gApi.changes().query("is:mergeable change:" + changeId).get())
          .isEmpty();
    }
    assertThat(gApi.changes().id(changeId).current().mergeable().mergeable).isFalse();
  }

  private void verifyStackedSubmissionHistory(
      PushOneCommit.Result change1, PushOneCommit.Result change2, boolean hasConcurrentCommit)
      throws Throwable {
    RevCommit masterHead = parse(projectOperations.project(project).getHead("master"));
    assertThat(masterHead.getShortMessage()).isEqualTo("Change 2");

    assertThat(masterHead.getParentCount()).isEqualTo(1);
    RevCommit masterParent = parse(masterHead.getParent(0));
    assertThat(masterParent.getShortMessage()).isEqualTo("Change 1");

    assertThat(masterParent.getParentCount()).isEqualTo(1);
    RevCommit masterGrandparent = parse(masterParent.getParent(0));

    SubmitType submitType = getSubmitType();

    if (submitType == SubmitType.REBASE_ALWAYS) {
      // REBASE_ALWAYS always forces a rebase, creating a new PatchSet (PatchSet 2)
      assertCurrentRevision(change2.getChangeId(), 2, masterHead);
      assertCurrentRevision(change1.getChangeId(), 2, masterParent);

      if (hasConcurrentCommit) {
        assertThat(masterGrandparent.getShortMessage()).isEqualTo("Concurrent Commit");
      }
    } else if (submitType == SubmitType.REBASE_IF_NECESSARY) {
      if (hasConcurrentCommit) {
        // Concurrent commit forces a rebase for both changes (PatchSet 2)
        assertCurrentRevision(change2.getChangeId(), 2, masterHead);
        assertCurrentRevision(change1.getChangeId(), 2, masterParent);
        assertThat(masterGrandparent.getShortMessage()).isEqualTo("Concurrent Commit");
      } else {
        // Without a concurrent commit, both changes can fast-forward (PatchSet 1)
        assertCurrentRevision(change2.getChangeId(), 1, masterHead);
        assertCurrentRevision(change1.getChangeId(), 1, masterParent);
        assertThat(masterHead.getId()).isEqualTo(change2.getCommit());
        assertThat(masterParent.getId()).isEqualTo(change1.getCommit());
      }
    }
  }
}
