// Copyright (C) 2026 The Android Open Source Project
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

package com.google.gerrit.acceptance.api.change;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.acceptance.GitUtil.pushHead;
import static com.google.gerrit.acceptance.GitUtil.pushOne;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allowCapability;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.block;
import static com.google.gerrit.server.group.SystemGroupBackend.CHANGE_OWNER;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;
import static com.google.gerrit.testing.GerritJUnit.assertThrows;

import com.google.common.collect.ImmutableList;
import com.google.common.collect.ImmutableSet;
import com.google.common.collect.Iterables;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.PushOneCommit;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.account.AccountOperations;
import com.google.gerrit.acceptance.testsuite.change.ChangeOperations;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.acceptance.testsuite.request.RequestScopeOperations;
import com.google.gerrit.common.data.GlobalCapability;
import com.google.gerrit.entities.Account;
import com.google.gerrit.entities.BranchNameKey;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Patch;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.entities.Project;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.extensions.api.accounts.DeleteDraftCommentsInput;
import com.google.gerrit.extensions.api.changes.ChangeIdentifier;
import com.google.gerrit.extensions.api.changes.DeleteCommentInput;
import com.google.gerrit.extensions.api.changes.DraftInput;
import com.google.gerrit.extensions.api.changes.FixInput;
import com.google.gerrit.extensions.api.changes.HashtagsInput;
import com.google.gerrit.extensions.api.changes.MoveInput;
import com.google.gerrit.extensions.api.changes.RebaseInput;
import com.google.gerrit.extensions.api.changes.ReviewInput;
import com.google.gerrit.extensions.api.changes.SubmitInput;
import com.google.gerrit.extensions.api.projects.ConfigInput;
import com.google.gerrit.extensions.api.projects.DeleteChangesInput;
import com.google.gerrit.extensions.client.ChangeStatus;
import com.google.gerrit.extensions.client.InheritableBoolean;
import com.google.gerrit.extensions.client.ListChangesOption;
import com.google.gerrit.extensions.common.ChangeMessageInfo;
import com.google.gerrit.extensions.common.CommentInfo;
import com.google.gerrit.extensions.restapi.AuthException;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import com.google.inject.Inject;
import java.util.Collections;
import java.util.List;
import org.apache.http.Header;
import org.apache.http.message.BasicHeader;
import org.eclipse.jgit.junit.TestRepository;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.transport.PushResult;
import org.eclipse.jgit.transport.RefSpec;
import org.eclipse.jgit.transport.RemoteRefUpdate;
import org.junit.Test;

/**
 * Tests for the {@code change.requireWriteChange} project option: when set, every change write
 * requires the {@code Write Change} permission on the destination ref, with no owner or
 * administrator exemption. Covers the {@code BatchUpdate} chokepoint plus the paths that check
 * separately ({@code Move}, change edits, bulk delete, git {@code %edit}).
 */
public class RequireWriteChangeIT extends AbstractDaemonTest {
  @Inject private RequestScopeOperations requestScopeOperations;
  @Inject private ProjectOperations projectOperations;
  @Inject private AccountOperations accountOperations;
  @Inject private ChangeOperations changeOperations;

  @Test
  public void userWithoutWriteChangeCannotWriteWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("spam")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void userWithWriteChangeCanWriteWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange();
    enableRequireWriteChange(project);
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();

    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("granted ok"));
    assertMessagePosted(r.getChangeId(), "granted ok");
  }

  @Test
  public void ownerCannotWriteOwnChangeWithoutGrantWhenEnabled() throws Exception {
    // A change owned by a non-admin user who has no Write Change permission. Under pure ACL the
    // change owner is no longer exempt.
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("owner")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void writesAreUnaffectedWhenDisabled() throws Exception {
    PushOneCommit.Result r = createChange();

    // Default: option off -> an ordinary user can still comment, and the permission is irrelevant.
    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("disabled ok"));
    assertMessagePosted(r.getChangeId(), "disabled ok");
  }

  @Test
  public void userCanStillReadWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange();
    enableRequireWriteChange(project);

    // Read is never restricted by the write guard.
    requestScopeOperations.setApiUser(user.id());
    assertThat(gApi.changes().id(r.getChangeId()).get().subject).isNotNull();
  }

  @Test
  public void adminIsRestrictedWithoutGrantWhenEnabled() throws Exception {
    // Change owned by a non-admin, so this exercises the admin case independently of the owner
    // case. Under pure ACL even a server administrator is blocked without the grant.
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    r.assertOkStatus();
    enableRequireWriteChange(project);

    // Default API user is admin: not the owner, no Write Change, and no longer exempt.
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("admin")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void projectOwnerCannotWriteWithoutGrantWhenEnabled() throws Exception {
    // Make the non-admin user a project owner, with no Write Change permission. Project ownership
    // no longer exempts under pure ACL.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.OWNER).ref("refs/*").group(REGISTERED_USERS))
        .update();
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("project owner")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void changeEditRequiresWriteChange() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    // Give the non-owner the ability to edit, so only Write Change is in question.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.ADD_PATCH_SET).ref("refs/*").group(REGISTERED_USERS))
        .update();
    // Control: with the option off, the non-owner can create a change edit.
    requestScopeOperations.setApiUser(user.id());
    gApi.changes()
        .id(r.getChangeId())
        .edit()
        .modifyCommitMessage("Edited before\n\nChange-Id: " + r.getChangeId() + "\n");

    // Enable the option as admin (writing refs/meta/config), then retry as the non-owner.
    requestScopeOperations.setApiUser(admin.id());
    enableRequireWriteChange(project);
    requestScopeOperations.setApiUser(user.id());

    // With the option on and no Write Change, editing another user's change is refused. The edit
    // ref write would otherwise bypass the BatchUpdate guard entirely.
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .edit()
                    .modifyCommitMessage("Edited after\n\nChange-Id: " + r.getChangeId() + "\n"));
    assertThat(thrown).hasMessageThat().contains("edit not permitted");

    // Granting Write Change lets the same non-owner edit again, confirming the earlier denial was
    // the Write Change gate rather than the still-held Add Patch Set permission.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    gApi.changes()
        .id(r.getChangeId())
        .edit()
        .modifyCommitMessage("Edited granted\n\nChange-Id: " + r.getChangeId() + "\n");
  }

  @Test
  public void branchOwnerCannotWriteWithoutGrantWhenEnabled() throws Exception {
    // Make the non-admin user a branch owner of the change's branch only (not a project owner),
    // with no Write Change permission. Branch ownership no longer exempts under pure ACL.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.OWNER).ref("refs/heads/master").group(REGISTERED_USERS))
        .update();
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("branch owner")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void directPushAutoCloseIsNotBlockedWhenEnabled() throws Exception {
    // A change created through review, owned by the admin.
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();
    String changeId = r.getChangeId();

    // A non-admin who may push directly to the branch, but has no Write Change.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.PUSH).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    // As the non-admin (non-owner) user, push the change's own commit straight to the branch, which
    // triggers auto-close of the admin-owned change.
    TestRepository<?> userRepo = cloneProject(project, user);
    userRepo.git().fetch().setRefSpecs(new RefSpec("refs/changes/*:refs/changes/*")).call();
    userRepo.reset(r.getCommit());
    pushHead(userRepo, "refs/heads/master", false);

    // Auto-close bookkeeping must complete: the change is MERGED, not stranded as NEW.
    assertThat(gApi.changes().id(changeId).get().status).isEqualTo(ChangeStatus.MERGED);
  }

  @Test
  public void rebaseOnBehalfOfUploaderRequiresWriteChangeForRealUser() throws Exception {
    // Everyone may rebase, so only Write Change is in question. Grant it to the Change Owner so the
    // effective (uploader) identity passes and ONLY the real user (rebaser) failing can produce the
    // rejection, isolating the real-user leg.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.REBASE).ref("refs/heads/*").group(REGISTERED_USERS))
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/*").group(CHANGE_OWNER))
        .update();

    Account.Id uploader = accountOperations.newAccount().create();
    Account.Id rebaser = accountOperations.newAccount().create();

    requestScopeOperations.setApiUser(uploader);
    ChangeIdentifier base = changeOperations.newChange().project(project).owner(uploader).create();
    ChangeIdentifier toRebase =
        changeOperations.newChange().project(project).owner(uploader).create();

    // Submit the base as admin so toRebase actually needs a rebase.
    requestScopeOperations.setApiUser(admin.id());
    gApi.changes().id(base).current().review(ReviewInput.approve());
    gApi.changes().id(base).current().submit();
    enableRequireWriteChange(project);

    // The rebaser is not the owner and has no Write Change. Rebasing on behalf of the uploader must
    // not let the real user ride the uploader's identity to bypass the real-user check.
    requestScopeOperations.setApiUser(rebaser);
    RebaseInput in = new RebaseInput();
    in.onBehalfOfUploader = true;
    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(toRebase).rebase(in));
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  public void moveToProtectedBranchRequiresWriteChangeOnDestination() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    // Change on master, owned by admin (the attacker is not the owner).
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();

    // Attacker may write changes on master and may abandon + create on the destination, but has no
    // Write Change on the destination branch.
    grantMoveWithoutDestinationWriteChange(restricted);
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    MoveInput in = new MoveInput();
    in.destinationBranch = restricted.shortName();
    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(r.getChangeId()).move(in));
    assertThat(thrown).hasMessageThat().contains("requires the Write Change permission on");
  }

  @Test
  public void impersonatedMoveChecksRealUserOnDestination() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();

    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.RUN_AS).group(REGISTERED_USERS))
        .update();
    grantMoveWithoutDestinationWriteChange(restricted);
    // Give the effective user (admin) Write Change on the destination too, so the effective-user
    // arm
    // passes and ONLY the real user (user) failing the destination check can produce the 403. This
    // isolates the real-user leg of the two-sided impersonation check.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref(restricted.branch()).group(adminGroupUuid()))
        .update();
    enableRequireWriteChange(project);

    // Act as the non-admin user, impersonating the admin. The effective user now passes on the
    // destination, so the real user must still be checked for the move to be refused.
    MoveInput in = new MoveInput();
    in.destinationBranch = restricted.shortName();
    RestResponse res =
        userRestSession.postWithHeaders(
            "/changes/" + r.getChangeId() + "/move", in, runAsHeader(admin.id()));
    res.assertForbidden();
    // Pin the 403 to the Write Change guard, not an unrelated permission failure.
    assertThat(res.getEntityContent()).contains("requires the Write Change permission on");
  }

  @Test
  public void submitRequiresWriteChangeWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    // Make the change submittable, then let a non-owner submit but without Write Change.
    gApi.changes().id(r.getChangeId()).current().review(ReviewInput.approve());
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.SUBMIT).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class, () -> gApi.changes().id(r.getChangeId()).current().submit());
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  @GerritConfig(name = "change.enforceWholeTopicSubmit", value = "true")
  public void mixedTopicSubmitFromUnrestrictedMemberRejectsBeforePublishing() throws Exception {
    assertMixedTopicSubmitRejectsBeforePublishing(false);
  }

  @Test
  @GerritConfig(name = "change.enforceWholeTopicSubmit", value = "true")
  public void mixedTopicSubmitFromRestrictedMemberRejectsBeforePublishing() throws Exception {
    assertMixedTopicSubmitRejectsBeforePublishing(true);
  }

  private void assertMixedTopicSubmitRejectsBeforePublishing(boolean submitRestricted)
      throws Exception {
    Project.NameKey restricted = projectOperations.newProject().createEmptyCommit(true).create();
    String topic = name("mixed-write-change");
    ChangeIdentifier unrestrictedChange =
        changeOperations.newChange().project(project).owner(admin.id()).topic(topic).create();
    ChangeIdentifier restrictedChange =
        changeOperations.newChange().project(restricted).owner(admin.id()).topic(topic).create();
    for (ChangeIdentifier change : ImmutableList.of(unrestrictedChange, restrictedChange)) {
      gApi.changes().id(change).current().review(ReviewInput.approve());
    }
    for (Project.NameKey p : ImmutableList.of(project, restricted)) {
      projectOperations
          .project(p)
          .forUpdate()
          .add(allow(Permission.SUBMIT).ref("refs/heads/*").group(REGISTERED_USERS))
          .update();
    }
    enableRequireWriteChange(restricted);

    requestScopeOperations.setApiUser(user.id());
    gApi.changes()
        .id(unrestrictedChange)
        .current()
        .review(new ReviewInput().message("still writable"));
    String unrestrictedMeta =
        RefNames.changeMetaRef(Change.id(gApi.changes().id(unrestrictedChange).get()._number));
    String restrictedMeta =
        RefNames.changeMetaRef(Change.id(gApi.changes().id(restrictedChange).get()._number));
    ObjectId unrestrictedHead = projectOperations.project(project).getHead("master").copy();
    ObjectId restrictedHead = projectOperations.project(restricted).getHead("master").copy();
    ObjectId unrestrictedMetaHead =
        projectOperations.project(project).getHead(unrestrictedMeta).copy();
    ObjectId restrictedMetaHead =
        projectOperations.project(restricted).getHead(restrictedMeta).copy();
    ChangeIdentifier submitted = submitRestricted ? restrictedChange : unrestrictedChange;

    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(submitted).current().submit());
    assertThat(thrown).hasMessageThat().contains("Write Change");
    for (ChangeIdentifier change : ImmutableList.of(unrestrictedChange, restrictedChange)) {
      assertThat(gApi.changes().id(change).get().status).isEqualTo(ChangeStatus.NEW);
      assertThat(gApi.changes().id(change).get().topic).isEqualTo(topic);
    }
    assertThat(projectOperations.project(project).getHead("master")).isEqualTo(unrestrictedHead);
    assertThat(projectOperations.project(restricted).getHead("master")).isEqualTo(restrictedHead);
    assertThat(projectOperations.project(project).getHead(unrestrictedMeta))
        .isEqualTo(unrestrictedMetaHead);
    assertThat(projectOperations.project(restricted).getHead(restrictedMeta))
        .isEqualTo(restrictedMetaHead);

    requestScopeOperations.setApiUser(admin.id());
    projectOperations
        .project(restricted)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(submitted).current().submit();
    assertThat(gApi.changes().id(unrestrictedChange).get().status).isEqualTo(ChangeStatus.MERGED);
    assertThat(gApi.changes().id(restrictedChange).get().status).isEqualTo(ChangeStatus.MERGED);
  }

  @Test
  public void moveSucceedsWithWriteChangeOnDestination() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    // The mover holds Write Change on both branches, plus abandon on source and create on dest.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .add(allow(Permission.ABANDON).ref("refs/heads/master").group(REGISTERED_USERS))
        .add(allow(Permission.PUSH).ref("refs/for/" + restricted.branch()).group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    MoveInput in = new MoveInput();
    in.destinationBranch = restricted.shortName();
    gApi.changes().id(r.getChangeId()).move(in);
    assertThat(gApi.changes().id(r.getChangeId()).get().branch).isEqualTo("restricted");
  }

  @Test
  public void inheritedRequireWriteChangeIsEnforcedOnChild() throws Exception {
    // Enabled on the parent. The child inherits it through the default INHERIT value.
    Project.NameKey child = projectOperations.newProject().parent(project).create();
    // Create the change before enabling, since creation is itself gated once the option is on.
    ChangeIdentifier changeId =
        changeOperations.newChange().project(child).owner(admin.id()).create();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () -> gApi.changes().id(changeId).current().review(new ReviewInput().message("spam")));
    assertThat(thrown).hasMessageThat().contains("Write Change permission");
  }

  @Test
  public void changeCreationIsGatedWhenEnabled() throws Exception {
    // Fully read-only: creating a change routes through the BatchUpdate guard (the new change
    // produces change-meta), so it needs Write Change on the target ref just like any other write.
    enableRequireWriteChange(project);
    TestRepository<?> userRepo = cloneProject(project, user);

    // Without the grant the push that would create the change is rejected.
    pushFactory.create(user.newIdent(), userRepo).to("refs/for/master").assertErrorStatus();

    // With Write Change granted, the same push creates the change.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    pushFactory.create(user.newIdent(), userRepo).to("refs/for/master").assertOkStatus();
  }

  @Test
  public void deletingChangeIsGatedWhenEnabled() throws Exception {
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    r.assertOkStatus(); // created before the gate, owned by user
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.DELETE_OWN_CHANGES).ref("refs/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    String triplet = project.get() + "~master~" + r.getChangeId();
    gApi.accounts().self().starChange(triplet);
    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(r.getChangeId()).delete());
    assertThat(thrown).hasMessageThat().contains("Write Change");
    // No side effect ran: the change and its star survive (DeleteChangeOp never executed).
    assertThat(info(triplet).starred).isTrue();
  }

  @Test
  public void deletingPublishedCommentIsGatedWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    ReviewInput.CommentInput ci = new ReviewInput.CommentInput();
    ci.path = Patch.COMMIT_MSG;
    ci.line = 1;
    ci.message = "to delete";
    ReviewInput review = new ReviewInput();
    review.comments = Collections.singletonMap(ci.path, Collections.singletonList(ci));
    gApi.changes().id(r.getChangeId()).current().review(review);
    String commentId =
        Iterables.getOnlyElement(gApi.changes().id(r.getChangeId()).current().commentsAsList()).id;

    enableRequireWriteChange(project);

    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .comment(commentId)
                    .delete(new DeleteCommentInput("reason")));
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  public void deletingChangeEditIsGatedWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    gApi.changes().id(r.getChangeId()).edit().create();
    enableRequireWriteChange(project);

    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(r.getChangeId()).edit().delete());
    assertThat(thrown).hasMessageThat().contains("Write Change");

    // With the grant the same deletion succeeds, proving the gate was the only obstacle.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    gApi.changes().id(r.getChangeId()).edit().delete();
  }

  @Test
  public void gitDeleteChangeEditIsGatedWhenEnabled() throws Exception {
    // Deleting a change edit directly over git (refs/users/.../edit-...) is gated like the REST
    // DeleteChangeEdit path, so git and REST agree. Admin is not exempt.
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    gApi.changes().id(r.getChangeId()).edit().create();
    enableRequireWriteChange(project);

    String editRef = RefNames.refsEdit(admin.id(), r.getChange().getId(), r.getPatchSetId());
    PushResult pr = pushOne(testRepo, "", editRef, false, true, ImmutableList.of());
    RemoteRefUpdate rru = pr.getRemoteUpdate(editRef);
    assertThat(rru.getStatus()).isEqualTo(RemoteRefUpdate.Status.REJECTED_OTHER_REASON);
    assertThat(rru.getMessage()).contains("requires the Write Change permission");
  }

  @Test
  public void revertSubmissionRequiresWriteChangeWhenEnabled() throws Exception {
    // Revert-submission authorizes every reverted change up front, so a multi-branch revert cannot
    // commit one branch before a later branch is refused. Admin is not exempt.
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    gApi.changes().id(r.getChangeId()).current().review(ReviewInput.approve());
    gApi.changes().id(r.getChangeId()).current().submit();
    enableRequireWriteChange(project);

    AuthException thrown =
        assertThrows(
            AuthException.class, () -> gApi.changes().id(r.getChangeId()).revertSubmission());
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  public void changeOwnerGrantAllowsOwnerWriteWhenEnabled() throws Exception {
    // An explicit Change Owner grant must match, because canWriteChange() passes change ownership
    // into ACL evaluation. This is not an automatic owner exemption: a non-owner (here admin) with
    // no matching grant is still denied.
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    r.assertOkStatus(); // owned by user
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(CHANGE_OWNER))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("owner ok"));
    assertMessagePosted(r.getChangeId(), "owner ok");

    // Admin is not the change owner, so the Change Owner rule does not match and the write is
    // refused: the grant is owner-scoped, not a blanket grant.
    requestScopeOperations.setApiUser(admin.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("admin")));
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  public void changeOwnerBlockRuleBlocksOwnerWhenEnabled() throws Exception {
    Project.NameKey parent = projectOperations.newProject().create();
    Project.NameKey child = projectOperations.newProject().parent(parent).create();

    // Create the change before enabling the option, so creation itself is not gated.
    TestRepository<?> childRepo = cloneProject(child, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), childRepo).to("refs/for/master");
    r.assertOkStatus(); // owned by user

    projectOperations
        .project(parent)
        .forUpdate()
        .add(block(Permission.WRITE_CHANGE).ref("refs/*").group(CHANGE_OWNER))
        .update();
    projectOperations
        .project(child)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(child);

    // Owner matches the inherited Change Owner block, so the Registered Users allow does not help.
    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("owner")));
    assertThat(thrown).hasMessageThat().contains("Write Change");

    // A non-owner registered user is not the change owner, so the block does not match and the
    // allow lets the write through.
    requestScopeOperations.setApiUser(admin.id());
    gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("non-owner ok"));
    assertMessagePosted(r.getChangeId(), "non-owner ok");
  }

  @Test
  public void bulkDeleteMixedBranchesRejectedBeforeSideEffects() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result a = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    a.assertOkStatus();
    PushOneCommit.Result b =
        pushFactory.create(user.newIdent(), userRepo).to("refs/for/restricted");
    b.assertOkStatus();
    // The owner may delete both changes and holds Write Change on master only, not on restricted.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.DELETE_OWN_CHANGES).ref("refs/*").group(REGISTERED_USERS))
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/master").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    String tripletA = project.get() + "~master~" + a.getChangeId();
    gApi.accounts().self().starChange(tripletA);
    DeleteChangesInput in = new DeleteChangesInput();
    in.changes = List.of(a.getChangeId(), b.getChangeId());
    AuthException thrown =
        assertThrows(
            AuthException.class, () -> gApi.projects().name(project.get()).deleteChanges(in));
    assertThat(thrown).hasMessageThat().contains("Write Change");
    // Nothing ran: both changes remain and A's star survives (DeleteChangeOp never executed).
    assertThat(gApi.changes().id(a.getChangeId()).get().status).isEqualTo(ChangeStatus.NEW);
    assertThat(gApi.changes().id(b.getChangeId()).get().status).isEqualTo(ChangeStatus.NEW);
    assertThat(info(tripletA).starred).isTrue();
  }

  @Test
  public void impersonatedBulkDeleteChecksRealUserBeforeSideEffects() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    PushOneCommit.Result a = createChange(); // master, owned by admin
    a.assertOkStatus();
    PushOneCommit.Result b =
        pushFactory.create(admin.newIdent(), testRepo).to("refs/for/restricted");
    b.assertOkStatus();
    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.RUN_AS).group(REGISTERED_USERS))
        .update();
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/*").group(adminGroupUuid()))
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/master").group(REGISTERED_USERS))
        .add(allow(Permission.DELETE_CHANGES).ref("refs/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    String tripletA = project.get() + "~master~" + a.getChangeId();
    gApi.accounts().self().starChange(tripletA); // admin stars A

    DeleteChangesInput in = new DeleteChangesInput();
    in.changes = List.of(a.getChangeId(), b.getChangeId());
    // Real user `user` impersonates admin.
    RestResponse res =
        userRestSession.postWithHeaders(
            "/projects/" + project.get() + "/changes:delete", in, runAsHeader(admin.id()));
    res.assertForbidden();
    // A survived intact: its star is untouched, proving DeleteChangeOp never ran for A.
    assertThat(gApi.changes().id(a.getChangeId()).get().status).isEqualTo(ChangeStatus.NEW);
    assertThat(info(tripletA).starred).isTrue();
  }

  @Test
  public void consistencyCheckReadSucceedsWithoutWriteChangeWhenEnabled() throws Exception {
    // A read-only consistency check (GET) must not be gated by the write guard, and must not error
    // out because its internal no-op delete batch would otherwise hit the guard.
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    assertThat(gApi.changes().id(r.getChangeId()).check().problems).isEmpty();
  }

  @Test
  public void consistencyRepairIsGatedWhenEnabled() throws Exception {
    // A POST /check repair mutates the change (for example rewriting a patch-set ref directly), so
    // it is gated. The owner (admin) passes the endpoint owner check but is refused without Write
    // Change. The gate runs before the checker, so no ref is touched on denial.
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    enableRequireWriteChange(project);

    FixInput fix = new FixInput();
    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(r.getChangeId()).check(fix));
    assertThat(thrown).hasMessageThat().contains("Write Change");

    // With the grant the repair request is authorized. A healthy change reports no problems.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    assertThat(gApi.changes().id(r.getChangeId()).check(fix).problems).isEmpty();
  }

  @Test
  public void submitOnBehalfOfNonGranteeIsBlockedWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    gApi.changes().id(r.getChangeId()).current().review(ReviewInput.approve());
    allowSubmitOnBehalfOf();
    // Give the real user (admin) Write Change, so the real leg passes and ONLY the effective
    // non-grantee failing can produce the rejection. This isolates the effective-user leg.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(adminGroupUuid()))
        .update();
    enableRequireWriteChange(project);

    // Admin is the real user and submits on behalf of a non-grantee. The effective user is checked
    // independently via THIS_USER, so the write is refused even though the real user qualifies.
    SubmitInput in = new SubmitInput();
    in.onBehalfOf = user.email();
    AuthException thrown =
        assertThrows(
            AuthException.class, () -> gApi.changes().id(r.getChangeId()).current().submit(in));
    assertThat(thrown).hasMessageThat().contains("Write Change");
  }

  @Test
  public void submitOnBehalfOfGranteeSucceedsWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    gApi.changes().id(r.getChangeId()).current().review(ReviewInput.approve());
    allowSubmitOnBehalfOf();
    // Positive control: the effective (on-behalf-of) user holds Write Change, so both identities
    // qualify and the submit succeeds.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    SubmitInput in = new SubmitInput();
    in.onBehalfOf = user.email();
    gApi.changes().id(r.getChangeId()).current().submit(in);
    assertThat(gApi.changes().id(r.getChangeId()).get().status).isEqualTo(ChangeStatus.MERGED);
  }

  @Test
  public void impersonatedMoveChecksEffectiveUserOnDestination() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();

    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.RUN_AS).group(REGISTERED_USERS))
        .update();
    grantMoveWithoutDestinationWriteChange(restricted);
    // Give the real requester (admin) Write Change on the destination, so the real leg passes and
    // ONLY the effective on-behalf-of user failing the destination check can produce the 403. This
    // isolates the effective-user leg of the two-sided impersonation check.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref(restricted.branch()).group(adminGroupUuid()))
        .update();
    enableRequireWriteChange(project);

    MoveInput in = new MoveInput();
    in.destinationBranch = restricted.shortName();
    RestResponse res =
        adminRestSession.postWithHeaders(
            "/changes/" + r.getChangeId() + "/move", in, runAsHeader(user.id()));
    res.assertForbidden();
    assertThat(res.getEntityContent()).contains("requires the Write Change permission on");
  }

  @Test
  public void writesReopenWhenDisabledAfterEnabling() throws Exception {
    PushOneCommit.Result r = createChange();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    assertThrows(
        AuthException.class,
        () -> gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("x")));

    // Disabling the option restores writes for a non-grantee.
    requestScopeOperations.setApiUser(admin.id());
    ConfigInput input = new ConfigInput();
    input.requireWriteChange = InheritableBoolean.FALSE;
    gApi.projects().name(project.get()).config(input);

    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("reopened"));
    assertMessagePosted(r.getChangeId(), "reopened");
  }

  @Test
  public void hashtagEditRequiresWriteChangeWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange();
    // Grant the hashtag action itself, so only Write Change is in question.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.EDIT_HASHTAGS).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .setHashtags(new HashtagsInput(ImmutableSet.of("spam"))));
    assertThat(thrown).hasMessageThat().contains("Write Change");

    // Control: with Write Change granted, the same op succeeds.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    gApi.changes().id(r.getChangeId()).setHashtags(new HashtagsInput(ImmutableSet.of("ok")));
    assertThat(gApi.changes().id(r.getChangeId()).getHashtags()).contains("ok");
  }

  @Test
  public void deletingPreexistingDraftCommentIsNotGatedWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();

    // A plain non-grantee user leaves a draft on another user's change before the option is on.
    requestScopeOperations.setApiUser(user.id());
    DraftInput di = new DraftInput();
    di.path = Patch.COMMIT_MSG;
    di.line = 1;
    di.message = "my draft";
    CommentInfo draft = gApi.changes().id(r.getChangeId()).current().createDraft(di).get();
    DraftInput di2 = new DraftInput();
    di2.path = Patch.COMMIT_MSG;
    di2.line = 2;
    di2.message = "my second draft";
    gApi.changes().id(r.getChangeId()).current().createDraft(di2);

    // Turn the gate on (as admin) with Write Change granted to no one.
    requestScopeOperations.setApiUser(admin.id());
    enableRequireWriteChange(project);

    // A draft is per-user private data, not a change write, so deleting it must still work with the
    // gate on and no grant. Exercise the single-draft path on one draft and the bulk path on the
    // other, so the bulk path actually deletes something.
    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().draft(draft.id).delete();
    gApi.accounts().self().deleteDraftComments(new DeleteDraftCommentsInput());
    assertThat(gApi.changes().id(r.getChangeId()).current().draftsAsList()).isEmpty();
  }

  @Test
  @GerritConfig(name = "accounts.enableDelete", value = "true")
  public void deleteOwnAccountSucceedsWithPreexistingDraftWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();

    // A fresh non-grantee account leaves a draft, then the gate is turned on with no grant.
    Account.Id self = accountOperations.newAccount().create();
    requestScopeOperations.setApiUser(self);
    DraftInput di = new DraftInput();
    di.path = Patch.COMMIT_MSG;
    di.line = 1;
    di.message = "draft before deletion";
    gApi.changes().id(r.getChangeId()).current().createDraft(di);

    requestScopeOperations.setApiUser(admin.id());
    enableRequireWriteChange(project);

    // Self-deletion cleans up the account's drafts. That draft cleanup must not trip the write
    // gate,
    // which previously left the account half-deleted (keys and tokens removed, draft deletion then
    // failing with an AuthException).
    requestScopeOperations.setApiUser(self);
    gApi.accounts().self().delete();

    requestScopeOperations.setApiUser(admin.id());
    assertThrows(ResourceNotFoundException.class, () -> gApi.accounts().id(self.get()).get());
  }

  @Test
  public void draftCreateEditDeleteNotGatedWhenEnabled() throws Exception {
    // A non-grantee may create, edit, and delete their own draft while the gate is on. Drafts are
    // per-user data, not change meta, so none of these ops are gated.
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    DraftInput di = new DraftInput();
    di.path = Patch.COMMIT_MSG;
    di.line = 1;
    di.message = "draft v1";
    CommentInfo draft = gApi.changes().id(r.getChangeId()).current().createDraft(di).get();
    DraftInput edit = new DraftInput();
    edit.path = Patch.COMMIT_MSG;
    edit.line = 1;
    edit.message = "draft v2";
    gApi.changes().id(r.getChangeId()).current().draft(draft.id).update(edit);
    gApi.changes().id(r.getChangeId()).current().draft(draft.id).delete();
    assertThat(gApi.changes().id(r.getChangeId()).current().draftsAsList()).isEmpty();
  }

  @Test
  public void moveOutOfProtectedSourceRequiresWriteChangeOnSource() throws Exception {
    BranchNameKey restricted = BranchNameKey.create(project, "restricted");
    createBranch(restricted);
    PushOneCommit.Result r = createChange(); // on master (the protected source), owned by admin
    r.assertOkStatus();

    // The mover holds Write Change on the DESTINATION (restricted) and may abandon on master and
    // create on the destination, but has NO Write Change on master (the source). Moving a change
    // out
    // of master writes master, so the source check must refuse it even though the destination check
    // passes.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref(restricted.branch()).group(REGISTERED_USERS))
        .add(allow(Permission.ABANDON).ref("refs/heads/master").group(REGISTERED_USERS))
        .add(allow(Permission.PUSH).ref("refs/for/" + restricted.branch()).group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    MoveInput in = new MoveInput();
    in.destinationBranch = restricted.shortName();
    AuthException thrown =
        assertThrows(AuthException.class, () -> gApi.changes().id(r.getChangeId()).move(in));
    // The source-branch (BatchUpdate chokepoint) message, distinct from Move's destination message.
    assertThat(thrown)
        .hasMessageThat()
        .contains("writing to changes requires the Write Change permission");
  }

  @Test
  public void gitEditUploadIsGatedWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    enableRequireWriteChange(project);

    // A refs/for/...%edit push creates/replaces a change edit. It adds a reindex change op, so the
    // BatchUpdate chokepoint already gates it, and ReceiveCommits rejects the push early with a
    // clear git-protocol error. Without the grant the admin pusher (who owns the change but is not
    // exempt) is rejected.
    amendChange(r.getChangeId(), "refs/for/master%edit", admin, testRepo)
        .assertErrorStatus("requires the Write Change permission");

    // With Write Change granted, the %edit push creates the edit, and a second one replaces it.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/*").group(REGISTERED_USERS))
        .update();
    amendChange(r.getChangeId(), "refs/for/master%edit", admin, testRepo).assertOkStatus();
    amendChange(r.getChangeId(), "refs/for/master%edit", admin, testRepo).assertOkStatus();
  }

  @Test
  public void requireWriteChangeWithNoGrantMakesChangeReadOnlyForEveryone() throws Exception {
    // Read-only-project case: with the option on and Write Change granted to no one, every identity
    // is read-only on changes, including the change owner, a project owner, and an admin.
    TestRepository<?> userRepo = cloneProject(project, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), userRepo).to("refs/for/master");
    r.assertOkStatus();
    // user is both the change owner and a project owner, still without a Write Change grant.
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.OWNER).ref("refs/*").group(REGISTERED_USERS))
        .update();
    enableRequireWriteChange(project);

    // The change owner (also a project owner) is blocked.
    requestScopeOperations.setApiUser(user.id());
    assertThrows(
        AuthException.class,
        () -> gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("o")));
    // A server administrator is blocked.
    requestScopeOperations.setApiUser(admin.id());
    assertThrows(
        AuthException.class,
        () -> gApi.changes().id(r.getChangeId()).current().review(new ReviewInput().message("a")));
    // Reading is never affected.
    requestScopeOperations.setApiUser(user.id());
    assertThat(gApi.changes().id(r.getChangeId()).get().subject).isNotNull();
  }

  @Test
  public void configuredDenialMessageIsShownWhenEnabled() throws Exception {
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();
    setRequireWriteChangeMessage(project, "ask #gerrit-admins for Write Change");
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")));
    assertThat(thrown).hasMessageThat().isEqualTo("ask #gerrit-admins for Write Change");
  }

  @Test
  public void configuredDenialMessageInheritsFromParent() throws Exception {
    Project.NameKey parent = projectOperations.newProject().create();
    Project.NameKey child = projectOperations.newProject().parent(parent).create();
    TestRepository<?> childRepo = cloneProject(child, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), childRepo).to("refs/for/master");
    r.assertOkStatus();
    setRequireWriteChangeMessage(parent, "inherited write-access message");
    enableRequireWriteChange(child);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")));
    assertThat(thrown).hasMessageThat().isEqualTo("inherited write-access message");
  }

  @Test
  public void defaultDenialMessageWhenUnconfigured() throws Exception {
    PushOneCommit.Result r = createChange();
    r.assertOkStatus();
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")));
    assertThat(thrown)
        .hasMessageThat()
        .isEqualTo("writing to changes requires the Write Change permission");
  }

  @Test
  public void childMessageOverridesParentMessage() throws Exception {
    Project.NameKey parent = projectOperations.newProject().create();
    Project.NameKey child = projectOperations.newProject().parent(parent).create();
    TestRepository<?> childRepo = cloneProject(child, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), childRepo).to("refs/for/master");
    r.assertOkStatus();
    setRequireWriteChangeMessage(parent, "parent message");
    setRequireWriteChangeMessage(child, "child message");
    enableRequireWriteChange(child);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")));
    assertThat(thrown).hasMessageThat().isEqualTo("child message");
  }

  @Test
  public void blankChildMessageInheritsParentMessage() throws Exception {
    Project.NameKey parent = projectOperations.newProject().create();
    Project.NameKey child = projectOperations.newProject().parent(parent).create();
    TestRepository<?> childRepo = cloneProject(child, user);
    PushOneCommit.Result r = pushFactory.create(user.newIdent(), childRepo).to("refs/for/master");
    r.assertOkStatus();
    setRequireWriteChangeMessage(parent, "parent message");
    setRequireWriteChangeMessage(child, "   "); // blank inherits the parent value
    enableRequireWriteChange(child);

    requestScopeOperations.setApiUser(user.id());
    AuthException thrown =
        assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")));
    assertThat(thrown).hasMessageThat().isEqualTo("parent message");
  }

  @Test
  public void configuredDenialMessageReflectsFreshEdits() throws Exception {
    PushOneCommit.Result r = createChange(); // owned by admin
    r.assertOkStatus();
    setRequireWriteChangeMessage(project, "first message");
    enableRequireWriteChange(project);

    requestScopeOperations.setApiUser(user.id());
    assertThat(assertReviewRejected(r)).isEqualTo("first message");

    // A replacement is picked up without a cache to invalidate.
    requestScopeOperations.setApiUser(admin.id());
    setRequireWriteChangeMessage(project, "second message");
    requestScopeOperations.setApiUser(user.id());
    assertThat(assertReviewRejected(r)).isEqualTo("second message");

    // Removing the message falls back to the default.
    requestScopeOperations.setApiUser(admin.id());
    setRequireWriteChangeMessage(project, null);
    requestScopeOperations.setApiUser(user.id());
    assertThat(assertReviewRejected(r))
        .isEqualTo("writing to changes requires the Write Change permission");
  }

  private String assertReviewRejected(PushOneCommit.Result r) {
    return assertThrows(
            AuthException.class,
            () ->
                gApi.changes()
                    .id(r.getChangeId())
                    .current()
                    .review(new ReviewInput().message("blocked")))
        .getMessage();
  }

  private void setRequireWriteChangeMessage(Project.NameKey name, String message) throws Exception {
    try (ProjectConfigUpdate u = updateProject(name)) {
      u.getConfig().setRequireWriteChangeMessage(message);
      u.save();
    }
  }

  private void assertMessagePosted(String changeId, String text) throws Exception {
    boolean found = false;
    for (ChangeMessageInfo m :
        gApi.changes().id(changeId).get(ListChangesOption.MESSAGES).messages) {
      if (m.message.contains(text)) {
        found = true;
        break;
      }
    }
    assertThat(found).isTrue();
  }

  private void allowSubmitOnBehalfOf() throws Exception {
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.SUBMIT_AS).ref("refs/heads/*").group(REGISTERED_USERS))
        .add(allow(Permission.SUBMIT).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
  }

  /**
   * Grants everything a move needs EXCEPT Write Change on {@code restricted} (the destination):
   * Write Change and abandon on the source branch, and push on the destination's magic ref.
   */
  private void grantMoveWithoutDestinationWriteChange(BranchNameKey restricted) throws Exception {
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.WRITE_CHANGE).ref("refs/heads/master").group(REGISTERED_USERS))
        .add(allow(Permission.ABANDON).ref("refs/heads/master").group(REGISTERED_USERS))
        .add(allow(Permission.PUSH).ref("refs/for/" + restricted.branch()).group(REGISTERED_USERS))
        .update();
  }

  private static Header runAsHeader(Object user) {
    return new BasicHeader("X-Gerrit-RunAs", user.toString());
  }
}
