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

package com.google.gerrit.acceptance.ssh;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.acceptance.AbstractReadAsProjectsTest;
import com.google.gerrit.acceptance.TestAccount;
import com.google.gerrit.acceptance.UseSsh;
import com.google.gerrit.acceptance.testsuite.group.GroupOperations;
import com.google.gerrit.entities.AccountGroup;
import com.google.gerrit.entities.Project;
import com.google.inject.Inject;
import java.util.List;
import org.junit.Test;

@UseSsh
public class ReadAsProjectsIT extends AbstractReadAsProjectsTest {
  @Inject private GroupOperations groupOperations;

  @Test
  public void requiresReadAs() throws Exception {
    userSshSession.exec("gerrit ls-projects --read-as does-not-exist");
    userSshSession.assertFailure("read as not permitted");
    assertThat(userSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  public void unknownReadAsAccount() throws Exception {
    adminSshSession.exec("gerrit ls-projects --read-as does-not-exist");
    adminSshSession.assertFailure("Account 'does-not-exist' not found");
    assertThat(adminSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  public void ambiguousReadAsAccount() throws Exception {
    createAmbiguousAccounts();
    adminSshSession.exec("gerrit ls-projects --read-as ambiguous");
    adminSshSession.assertFailure("Account 'ambiguous' is ambiguous");
    assertThat(adminSshSession.getError()).doesNotContain("internal server error");
  }

  @Test
  public void listAsTarget() throws Exception {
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
}
