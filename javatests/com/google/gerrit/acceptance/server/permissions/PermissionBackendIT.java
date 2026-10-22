// Copyright (C) 2020 The Android Open Source Project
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

package com.google.gerrit.acceptance.server.permissions;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;

import com.google.common.collect.Iterables;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.testsuite.account.AccountOperations;
import com.google.gerrit.acceptance.testsuite.group.GroupOperations;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.entities.Account;
import com.google.gerrit.entities.BranchNameKey;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.extensions.api.projects.ConfigInput;
import com.google.gerrit.extensions.client.InheritableBoolean;
import com.google.gerrit.server.notedb.ChangeNotes;
import com.google.gerrit.server.permissions.ChangePermission;
import com.google.gerrit.server.permissions.PermissionBackend;
import com.google.gerrit.server.query.change.ChangeData;
import com.google.inject.Inject;
import org.eclipse.jgit.junit.TestRepository;
import org.eclipse.jgit.lib.ObjectId;
import org.junit.Test;

/** Asserts behavior on {@link PermissionBackend} using a fully-started Gerrit. */
public class PermissionBackendIT extends AbstractDaemonTest {
  @Inject PermissionBackend pb;
  @Inject ChangeNotes.Factory changeNotesFactory;
  @Inject AccountOperations accountOperations;
  @Inject ProjectOperations projectOperations;
  @Inject GroupOperations groupOperations;

  @Test
  public void changeDataFromIndex_canCheckReviewerState() throws Exception {
    Change.Id changeId = createChange().getChange().getId();
    gApi.changes().id(changeId.get()).setPrivate(true);
    gApi.changes().id(changeId.get()).addReviewer(user.email());

    ChangeData changeData =
        Iterables.getOnlyElement(queryProvider.get().byLegacyChangeId(changeId));
    boolean reviewerCanSee =
        pb.absentUser(user.id()).change(changeData).test(ChangePermission.READ);
    assertThat(reviewerCanSee).isTrue();
  }

  @Test
  public void changeDataFromNoteDb_canCheckReviewerState() throws Exception {
    Change.Id changeId = createChange().getChange().getId();
    gApi.changes().id(changeId.get()).setPrivate(true);
    gApi.changes().id(changeId.get()).addReviewer(user.email());

    ChangeNotes notes = changeNotesFactory.create(project, changeId);
    ChangeData changeData = changeDataFactory.create(notes);
    boolean reviewerCanSee =
        pb.absentUser(user.id()).change(changeData).test(ChangePermission.READ);
    assertThat(reviewerCanSee).isTrue();
  }

  @Test
  public void nonPrivateChangeDataWithoutChange_canCheckReadWithoutLoadingChange()
      throws Exception {

    Change.Id nonExistentChangeId = Change.id(Integer.MAX_VALUE);
    ChangeData changeData =
        changeDataFactory.createNonPrivate(
            BranchNameKey.create(project, "refs/heads/master"),
            nonExistentChangeId,
            ObjectId.zeroId());

    boolean canSee =
        pb.absentUser(user.id()).project(project).change(changeData).test(ChangePermission.READ);
    assertThat(canSee).isTrue();
  }

  @Test
  public void changeNotes_canCheckReviewerState() throws Exception {
    Change.Id changeId = createChange().getChange().getId();
    gApi.changes().id(changeId.get()).setPrivate(true);
    gApi.changes().id(changeId.get()).addReviewer(user.email());

    ChangeNotes notes = changeNotesFactory.create(project, changeId);
    boolean reviewerCanSee = pb.absentUser(user.id()).change(notes).test(ChangePermission.READ);
    assertThat(reviewerCanSee).isTrue();
  }

  @Test
  public void writeChangeNotGatedWhenOptionOff() throws Exception {
    // With requireWriteChange off the gate imposes no restriction: any identity resolves Write
    // Change without a grant.
    ChangeNotes notes = userChangeOnMaster();
    Account.Id stranger = accountOperations.newAccount().create();
    assertThat(mayWrite(stranger, notes)).isTrue();
  }

  @Test
  public void writeChangeResolvesForChangeOwnerWhenEnabled() throws Exception {
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    assertThat(mayWrite(user.id(), notes)).isTrue();
  }

  @Test
  public void writeChangeResolvesForAdminWhenEnabled() throws Exception {
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    assertThat(mayWrite(admin.id(), notes)).isTrue();
  }

  @Test
  public void writeChangeDeniedForUserWithoutGrantWhenEnabled() throws Exception {
    // A plain registered user with no grant and no ownership is denied.
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    Account.Id stranger = accountOperations.newAccount().create();
    assertThat(mayWrite(stranger, notes)).isFalse();
  }

  @Test
  public void writeChangeResolvesForBranchOwnerWhenEnabled() throws Exception {
    // A branch owner (Owner on the change's destination ref) is exempt.
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    Account.Id branchOwner = grant(Permission.OWNER, "refs/heads/master");
    assertThat(mayWrite(branchOwner, notes)).isTrue();
  }

  @Test
  public void writeChangeResolvesForProjectOwnerWhenEnabled() throws Exception {
    // A project owner (Owner on refs/*) is exempt.
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    Account.Id projectOwner = grant(Permission.OWNER, "refs/*");
    assertThat(mayWrite(projectOwner, notes)).isTrue();
  }

  @Test
  public void writeChangeResolvesOnlyOnDestinationRef() throws Exception {
    // The Write Change grant resolves against the change's own destination ref: a grant on a
    // different branch does not apply, while a grant on refs/heads/master does. Each grantee is a
    // distinct account, so the two assertions are independent (no shared or accumulated state).
    ChangeNotes notes = userChangeOnMaster();
    enableRequireWriteChange();
    Account.Id otherBranchGrantee = grant(Permission.WRITE_CHANGE, "refs/heads/other");
    Account.Id masterGrantee = grant(Permission.WRITE_CHANGE, "refs/heads/master");
    assertThat(mayWrite(otherBranchGrantee, notes)).isFalse();
    assertThat(mayWrite(masterGrantee, notes)).isTrue();
  }

  /** A change owned by a non-admin user, targeting {@code refs/heads/master}. */
  private ChangeNotes userChangeOnMaster() throws Exception {
    TestRepository<?> userRepo = cloneProject(project, user);
    Change.Id changeId =
        pushFactory.create(user.newIdent(), userRepo).to("refs/for/master").getChange().getId();
    return changeNotesFactory.create(project, changeId);
  }

  private boolean mayWrite(Account.Id who, ChangeNotes notes) throws Exception {
    return pb.absentUser(who).change(notes).test(ChangePermission.WRITE_CHANGE);
  }

  /** Creates a new account and grants it {@code permission} on {@code ref} via a fresh group. */
  private Account.Id grant(String permission, String ref) throws Exception {
    Account.Id who = accountOperations.newAccount().create();
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(permission).ref(ref).group(groupOperations.newGroup().addMember(who).create()))
        .update();
    return who;
  }

  private void enableRequireWriteChange() throws Exception {
    ConfigInput input = new ConfigInput();
    input.requireWriteChange = InheritableBoolean.TRUE;
    gApi.projects().name(project.get()).config(input);
  }
}
