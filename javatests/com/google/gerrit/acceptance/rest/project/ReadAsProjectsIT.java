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

package com.google.gerrit.acceptance.rest.project;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allowCapability;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.block;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.Sandboxed;
import com.google.gerrit.acceptance.TestAccount;
import com.google.gerrit.acceptance.UseSsh;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.group.GroupOperations;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.common.data.GlobalCapability;
import com.google.gerrit.entities.AccountGroup;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.entities.Project;
import com.google.gerrit.extensions.api.projects.BranchInput;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.inject.Inject;
import java.util.ArrayList;
import java.util.List;
import org.junit.Test;

@Sandboxed
public class ReadAsProjectsIT extends AbstractDaemonTest {
  @Inject private ProjectOperations projectOperations;
  @Inject private GroupOperations groupOperations;

  @Test
  public void requiresReadAs() throws Exception {
    for (String options : new String[] {"", "&query="}) {
      userRestSession.get("/projects/?read-as=does-not-exist" + options).assertForbidden();
    }
  }

  @Test
  public void anonymousCallerCannotReadAs() throws Exception {
    for (String options : new String[] {"", "&query="}) {
      anonymousRestSession.get("/projects/?read-as=" + admin.id() + options).assertForbidden();
    }
  }

  @Test
  public void unknownReadAsAccount() throws Exception {
    for (String options : new String[] {"", "&query="}) {
      adminRestSession
          .get("/projects/?read-as=does-not-exist" + options)
          .assertUnprocessableEntity();
    }
  }

  @Test
  public void ambiguousReadAsAccount() throws Exception {
    createAmbiguousAccounts();
    for (String options : new String[] {"", "&query="}) {
      adminRestSession.get("/projects/?read-as=ambiguous" + options).assertUnprocessableEntity();
    }
  }

  @Test
  @UseSsh
  public void sshRequiresReadAs() throws Exception {
    userSshSession.exec("gerrit ls-projects --read-as does-not-exist");
    userSshSession.assertFailure("read as not permitted");
    assertThat(userSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  @UseSsh
  public void sshUnknownReadAsAccount() throws Exception {
    adminSshSession.exec("gerrit ls-projects --read-as does-not-exist");
    adminSshSession.assertFailure("Account 'does-not-exist' not found");
    assertThat(adminSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  @UseSsh
  public void sshAmbiguousReadAsAccount() throws Exception {
    createAmbiguousAccounts();
    adminSshSession.exec("gerrit ls-projects --read-as ambiguous");
    adminSshSession.assertFailure("Account 'ambiguous' is ambiguous");
    assertThat(adminSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  @UseSsh
  public void sshListAsTarget() throws Exception {
    TestAccount target = accountCreator.create(name("target"));
    AccountGroup.UUID callerGroup = groupOperations.newGroup().addMember(user.id()).create();
    AccountGroup.UUID targetGroup = groupOperations.newGroup().addMember(target.id()).create();
    allowReadAs(callerGroup);
    Project.NameKey callerOnly = privateProject(callerGroup);
    Project.NameKey targetOnly = privateProject(targetGroup);

    String result = userSshSession.exec("gerrit ls-projects --read-as " + target.id());
    userSshSession.assertSuccess();
    assertThat(List.of(result.split("\\n"))).contains(targetOnly.get());
    assertThat(List.of(result.split("\\n"))).doesNotContain(callerOnly.get());
  }

  private void createAmbiguousAccounts() throws Exception {
    TestAccount first =
        accountCreator.create(name("first"), name("first") + "@example.com", "ambiguous", null);
    TestAccount second =
        accountCreator.create(name("second"), name("second") + "@example.com", "ambiguous", null);
    assertThat(first.id()).isNotEqualTo(second.id());
  }

  @Test
  public void listAsTarget() throws Exception {
    assertTargetVisibility("");
  }

  @Test
  @GerritConfig(name = "gerrit.listProjectsFromIndex", value = "true")
  public void listAsTargetFromIndex() throws Exception {
    assertTargetVisibility("");
  }

  @Test
  public void queryAsTarget() throws Exception {
    assertTargetVisibility("&query=");
  }

  @Test
  public void branchVisibilityUsesTarget() throws Exception {
    TestAccount target = accountCreator.create(name("target"));
    AccountGroup.UUID callerGroup = groupOperations.newGroup().addMember(user.id()).create();
    AccountGroup.UUID targetGroup = groupOperations.newGroup().addMember(target.id()).create();
    allowReadAs(callerGroup);
    Project.NameKey p = projectOperations.newProject().createEmptyCommit(true).create();
    gApi.projects().name(p.get()).branch("secret").create(new BranchInput());
    projectOperations
        .project(p)
        .forUpdate()
        .add(block(Permission.READ).ref("refs/heads/secret").group(REGISTERED_USERS))
        .add(allow(Permission.READ).ref("refs/heads/master").group(targetGroup))
        .add(allow(Permission.READ).ref("refs/heads/master").group(callerGroup))
        .add(allow(Permission.READ).ref("refs/heads/secret").group(callerGroup))
        .update();

    JsonObject result = listAs(target, "&b=master&b=secret").getAsJsonObject();
    assertThat(result.keySet()).contains(p.get());
    JsonObject branches = result.getAsJsonObject(p.get()).getAsJsonObject("branches");
    assertThat(branches.has("master")).isTrue();
    assertThat(branches.has("secret")).isFalse();
  }

  private void assertTargetVisibility(String options) throws Exception {
    TestAccount target = accountCreator.create(name("target"));
    AccountGroup.UUID callerGroup = groupOperations.newGroup().addMember(user.id()).create();
    AccountGroup.UUID targetGroup = groupOperations.newGroup().addMember(target.id()).create();
    allowReadAs(callerGroup);
    Project.NameKey callerOnly = privateProject(callerGroup);
    Project.NameKey targetOnly = privateProject(targetGroup);
    Project.NameKey shared = projectOperations.newProject().create();

    JsonElement result = listAs(target, options);
    if (options.isEmpty()) {
      assertThat(result.getAsJsonObject().keySet()).containsAtLeast(targetOnly.get(), shared.get());
      assertThat(result.getAsJsonObject().keySet()).doesNotContain(callerOnly.get());
    } else {
      List<String> names = new ArrayList<>();
      result
          .getAsJsonArray()
          .forEach(p -> names.add(p.getAsJsonObject().get("name").getAsString()));
      assertThat(names).containsAtLeast(targetOnly.get(), shared.get());
      assertThat(names).doesNotContain(callerOnly.get());
    }
  }

  private JsonElement listAs(TestAccount target, String options) throws Exception {
    RestResponse response = userRestSession.get("/projects/?read-as=" + target.id() + options);
    response.assertOK();
    return JsonParser.parseReader(response.getReader());
  }

  private Project.NameKey privateProject(AccountGroup.UUID group) throws Exception {
    Project.NameKey p = projectOperations.newProject().createEmptyCommit(true).create();
    projectOperations
        .project(p)
        .forUpdate()
        .add(block(Permission.READ).ref("refs/*").group(REGISTERED_USERS))
        .add(allow(Permission.READ).ref("refs/*").group(group))
        .update();
    return p;
  }

  private void allowReadAs(AccountGroup.UUID group) throws Exception {
    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.READ_AS).group(group))
        .update();
  }
}
