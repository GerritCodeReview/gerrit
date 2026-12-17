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

package com.google.gerrit.acceptance;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allowCapability;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.block;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;

import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.common.data.GlobalCapability;
import com.google.gerrit.entities.AccountGroup;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.entities.Project;
import com.google.inject.Inject;

/** Shared fixtures for REST and SSH project listing with Read As. */
public abstract class AbstractReadAsProjectsTest extends AbstractDaemonTest {
  @Inject protected ProjectOperations projectOperations;

  protected void createAmbiguousAccounts() throws Exception {
    TestAccount first =
        accountCreator.create(name("first"), name("first") + "@example.com", "ambiguous", null);
    TestAccount second =
        accountCreator.create(name("second"), name("second") + "@example.com", "ambiguous", null);
    assertThat(first.id()).isNotEqualTo(second.id());
  }

  protected Project.NameKey privateProject(AccountGroup.UUID group) throws Exception {
    Project.NameKey p = projectOperations.newProject().createEmptyCommit(true).create();
    projectOperations
        .project(p)
        .forUpdate()
        .add(block(Permission.READ).ref("refs/*").group(REGISTERED_USERS))
        .add(allow(Permission.READ).ref("refs/*").group(group))
        .update();
    return p;
  }

  protected void allowReadAs(AccountGroup.UUID group) throws Exception {
    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.READ_AS).group(group))
        .update();
  }
}
