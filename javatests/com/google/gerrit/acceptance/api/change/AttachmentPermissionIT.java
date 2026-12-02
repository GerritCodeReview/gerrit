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
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.NoHttpd;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.server.IdentifiedUser;
import com.google.gerrit.server.notedb.ChangeNotes;
import com.google.gerrit.server.permissions.ChangePermission;
import com.google.gerrit.server.permissions.PermissionBackend;
import com.google.inject.Inject;
import org.junit.Test;

@NoHttpd
public class AttachmentPermissionIT extends AbstractDaemonTest {
  @Inject private ProjectOperations projectOperations;
  @Inject private PermissionBackend permissions;
  @Inject private IdentifiedUser.GenericFactory userFactory;

  @Test
  public void requiresExplicitGrantOnChangeDestination() throws Exception {
    var created = createChange();
    var notes = notesFactory.create(project, created.getChange().getId());

    assertThat(
            permissions
                .user(userFactory.create(user.id()))
                .change(notes)
                .test(ChangePermission.UPLOAD_ATTACHMENT))
        .isFalse();

    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.UPLOAD_ATTACHMENT).ref("refs/heads/master").group(REGISTERED_USERS))
        .update();

    assertThat(
            permissions
                .user(userFactory.create(user.id()))
                .change(notes)
                .test(ChangePermission.UPLOAD_ATTACHMENT))
        .isTrue();
  }
}
