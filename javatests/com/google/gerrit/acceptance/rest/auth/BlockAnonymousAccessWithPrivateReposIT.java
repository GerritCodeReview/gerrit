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

package com.google.gerrit.acceptance.rest.auth;

import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.permissionKey;
import static com.google.gerrit.entities.Permission.OWNER;
import static com.google.gerrit.entities.Permission.READ;
import static com.google.gerrit.server.group.SystemGroupBackend.ANONYMOUS_USERS;
import static com.google.gerrit.server.group.SystemGroupBackend.PROJECT_OWNERS;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;
import static javax.servlet.http.HttpServletResponse.SC_UNAUTHORIZED;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.TestAccount;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.entities.AccountGroup;
import com.google.gerrit.entities.Project;
import com.google.inject.Inject;
import org.junit.Before;
import org.junit.Test;

/**
 * Acceptance tests for the scenario where an admin:
 *
 * <ol>
 *   <li>Enables {@code auth.blockAnonymousAccess} to redirect/reject unauthenticated HTTP traffic.
 *   <li>Makes all repositories private by default: removes the default public READ grants from
 *       {@code All-Projects} and replaces them with a grant only for {@code Project Owners}.
 *   <li>Relies on individual project owners to open up read access for specific groups.
 * </ol>
 */
public class BlockAnonymousAccessWithPrivateReposIT extends AbstractDaemonTest {

  @Inject private ProjectOperations projectOperations;

  private TestAccount projectOwnerAccount;
  private TestAccount readerAccount;
  private TestAccount outsiderAccount;
  private AccountGroup.UUID readersGroup;
  private Project.NameKey privateProject;

  @Before
  public void setUpPrivateByDefault() throws Exception {
    projectOperations
        .project(allProjects)
        .forUpdate()
        .remove(permissionKey(READ).ref("refs/heads/*").group(ANONYMOUS_USERS))
        .remove(permissionKey(READ).ref("refs/heads/*").group(REGISTERED_USERS))
        .remove(permissionKey(READ).ref("refs/meta/version").group(ANONYMOUS_USERS))
        .add(allow(READ).ref("refs/*").group(PROJECT_OWNERS))
        .update();

    projectOwnerAccount =
        accountCreator.create(name("project-owner"), "owner@test.com", "Owner", null);
    readerAccount = accountCreator.create(name("reader"), "reader@test.com", "Reader", null);
    outsiderAccount =
        accountCreator.create(name("outsider"), "outsider@test.com", "Outsider", null);

    readersGroup = AccountGroup.uuid(gApi.groups().create(name("readers")).get().id);
    gApi.groups().id(readersGroup.get()).addMembers(readerAccount.username());

    privateProject = projectOperations.newProject().name(name("private-project")).create();
    AccountGroup.UUID projectOwnerGroup =
        AccountGroup.uuid(gApi.groups().create(name("project-owners")).get().id);
    gApi.groups().id(projectOwnerGroup.get()).addMembers(projectOwnerAccount.username());
    projectOperations
        .project(privateProject)
        .forUpdate()
        .add(allow(OWNER).ref("refs/*").group(projectOwnerGroup))
        .update();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void anonymousRequest_isRejectedWithUnauthorized() throws Exception {
    anonymousRestSession.get("/projects/" + privateProject.get()).assertStatus(SC_UNAUTHORIZED);
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void authenticatedUser_notProjectOwner_cannotSeePrivateProject() throws Exception {
    // outsider is authenticated but has no READ grant anywhere.
    server
        .createRestSession(outsiderAccount)
        .get("/projects/" + privateProject.get())
        .assertNotFound();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void projectOwner_canSeePrivateProject() throws Exception {
    // projectOwnerAccount has the Owner permission on privateProject, so it
    // is a member of the PROJECT_OWNERS system group for that project, which
    // is granted READ in All-Projects.
    server
        .createRestSession(projectOwnerAccount)
        .get("/projects/" + privateProject.get())
        .assertOK();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void projectOwner_canGrantReadToGroup_andGroupMemberCanSeeProject() throws Exception {
    projectOperations
        .project(privateProject)
        .forUpdate()
        .add(allow(READ).ref("refs/*").group(readersGroup))
        .update();

    server.createRestSession(readerAccount).get("/projects/" + privateProject.get()).assertOK();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void projectOwner_grantsReadToGroup_outsiderWithoutGrantCannotSeeProject()
      throws Exception {
    projectOperations
        .project(privateProject)
        .forUpdate()
        .add(allow(READ).ref("refs/*").group(readersGroup))
        .update();

    // outsider is not a member of readersGroup.
    server
        .createRestSession(outsiderAccount)
        .get("/projects/" + privateProject.get())
        .assertNotFound();
  }

  @Test
  @GerritConfig(name = "auth.blockAnonymousAccess", value = "true")
  public void projectOwner_grantsReadToGroup_anonymousRequestIsStillRejected() throws Exception {
    projectOperations
        .project(privateProject)
        .forUpdate()
        .add(allow(READ).ref("refs/*").group(readersGroup))
        .update();

    anonymousRestSession.get("/projects/" + privateProject.get()).assertStatus(SC_UNAUTHORIZED);
  }
}
