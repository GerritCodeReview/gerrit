// Copyright (C) 2021 The Android Open Source Project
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
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allowCapability;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.NoHttpd;
import com.google.gerrit.acceptance.TestAccount;
import com.google.gerrit.acceptance.UseSsh;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.common.data.GlobalCapability;
import com.google.gerrit.entities.Account;
import com.google.gerrit.server.account.AuthToken;
import com.google.gerrit.server.account.AuthTokenAccessor;
import com.google.gerrit.server.account.ServiceUserClassifier;
import com.google.gerrit.server.account.externalids.ExternalIds;
import com.google.inject.Inject;
import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.Test;

@UseSsh
@NoHttpd
public class SetAccountIT extends AbstractDaemonTest {
  @Inject private ExternalIds externalIds;
  @Inject private ProjectOperations projectOperations;
  @Inject private AuthTokenAccessor tokenAccessor;

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "1")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void serviceUserTokensAreUnlimited() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(user.username());

    userSshSession.exec(
        "gerrit set-account --generate-token first --token-lifetime unlimited user");
    userSshSession.assertSuccess();
    adminSshSession.exec(
        "gerrit set-account --generate-token second --token secret --token-lifetime unlimited"
            + " user");
    adminSshSession.assertSuccess();

    List<AuthToken> tokens = tokenAccessor.getTokens(user.id());
    assertThat(tokens).hasSize(3);
    for (AuthToken token : tokens) {
      assertThat(token.expirationDate()).isEmpty();
    }
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "1")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void regularUserTokensRemainLimited() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(admin.username());
    for (String lifetime : List.of("2h", "unlimited")) {
      adminSshSession.exec(
          "gerrit set-account --generate-token first --token-lifetime " + lifetime + " user");
      adminSshSession.assertFailure();
      assertThat(tokenAccessor.getToken(user.id(), "first")).isEmpty();
    }
    adminSshSession.exec("gerrit set-account --generate-token first user");
    adminSshSession.assertSuccess();
    assertThat(tokenAccessor.getToken(user.id(), "first").get().expirationDate()).isPresent();

    adminSshSession.exec("gerrit set-account --generate-token second user");
    adminSshSession.assertFailure();
    assertThat(tokenAccessor.getTokens(user.id())).hasSize(1);
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void serviceUserTokensUseConfiguredDefaultUnlessOverridden() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(user.username());
    Instant before = Instant.now();
    userSshSession.exec("gerrit set-account --generate-token defaultLifetime user");
    userSshSession.assertSuccess();
    Instant expiration =
        tokenAccessor.getToken(user.id(), "defaultLifetime").get().expirationDate().get();
    assertThat(expiration).isAtLeast(before.plusSeconds(3600));
    assertThat(expiration).isAtMost(Instant.now().plusSeconds(3600));

    before = Instant.now();
    userSshSession.exec("gerrit set-account --generate-token longLived --token-lifetime 2h user");
    userSshSession.assertSuccess();
    expiration = tokenAccessor.getToken(user.id(), "longLived").get().expirationDate().get();
    assertThat(expiration).isAtLeast(before.plusSeconds(7200));
    assertThat(expiration).isAtMost(Instant.now().plusSeconds(7200));
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void createServiceAccountWithTokenLifetimes() throws Exception {
    for (String lifetime : List.of("", "unlimited", "2h")) {
      String username = "bot" + lifetime;
      String option = lifetime.isEmpty() ? "" : " --token-lifetime " + lifetime;
      Instant before = Instant.now();
      adminSshSession.exec(
          "gerrit create-account --group 'Service Users' --token secret --token-id first"
              + option
              + " "
              + username);
      adminSshSession.assertSuccess();

      Account.Id botId = accountCache.getByUsername(username).get().account().id();
      var expiration = tokenAccessor.getToken(botId, "first").get().expirationDate();
      if (lifetime.equals("unlimited")) {
        assertThat(expiration).isEmpty();
      } else {
        long seconds = lifetime.isEmpty() ? 3600 : 7200;
        assertThat(expiration.get()).isAtLeast(before.plusSeconds(seconds));
        assertThat(expiration.get()).isAtMost(Instant.now().plusSeconds(seconds));
      }
    }
  }

  @Test
  public void tokenLifetimeRequiresTokenCreation() throws Exception {
    userSshSession.exec("gerrit set-account --token-lifetime unlimited user");
    userSshSession.assertFailure();
    assertThat(userSshSession.getError())
        .contains("--token-lifetime requires --token or --generate-token");

    adminSshSession.exec(
        "gerrit create-account --group 'Service Users' --token-lifetime unlimited bot");
    adminSshSession.assertFailure();
    assertThat(accountCache.getByUsername("bot")).isEmpty();
  }

  @Test
  public void setAccount_deleteExternalId_all() throws Exception {
    TestAccount testAccount = accountCreator.create("user1", "user1@example.com", null, null);
    adminSshSession.exec("gerrit set-account --delete-external-id ALL user1");
    adminSshSession.assertSuccess();
    assertThat(externalIds.byAccount(testAccount.id()).isEmpty()).isTrue();
  }

  @Test
  public void setAccount_deleteExternalId_single() throws Exception {
    TestAccount testAccount = accountCreator.create("user2", "user2@example.com", null, null);
    List<String> extIdKeys = getExternalIdKeys(testAccount);
    assertThat(extIdKeys.contains("username:user2")).isTrue();
    assertThat(extIdKeys.contains("mailto:user2@example.com")).isTrue();
    adminSshSession.exec("gerrit set-account --delete-external-id username:user2 user2");
    adminSshSession.assertSuccess();
    extIdKeys = getExternalIdKeys(testAccount);
    assertThat(extIdKeys.contains("username:user3")).isFalse();
    assertThat(extIdKeys.contains("mailto:user3@example.com")).isFalse();
  }

  @Test
  public void setAccount_deleteExternalId_multiple() throws Exception {
    TestAccount testAccount = accountCreator.create("user3", "user3@example.com", null, null);
    List<String> extIdKeys = getExternalIdKeys(testAccount);
    assertThat(extIdKeys.contains("username:user3")).isTrue();
    assertThat(extIdKeys.contains("mailto:user3@example.com")).isTrue();
    adminSshSession.exec(
        "gerrit set-account --delete-external-id username:user3 --delete-external-id"
            + " mailto:user3@example.com user3");
    adminSshSession.assertSuccess();
    extIdKeys = getExternalIdKeys(testAccount);
    assertThat(extIdKeys.contains("username:user3")).isFalse();
    assertThat(extIdKeys.contains("mailto:user3@example.com")).isFalse();
  }

  @Test
  public void setAccount_deleteExternalId_byUser() throws Exception {
    userSshSession.exec("gerrit set-account --delete-external-id mailto:admin@example.com admin");
    userSshSession.assertFailure();
    projectOperations
        .allProjectsForUpdate()
        .add(allowCapability(GlobalCapability.MODIFY_ACCOUNT).group(REGISTERED_USERS))
        .update();
    userSshSession.exec("gerrit set-account --delete-external-id mailto:admin@example.com admin");
    userSshSession.assertSuccess();
    userSshSession.exec("gerrit set-account --delete-external-id username:admin admin");
    userSshSession.assertFailure();
  }

  private List<String> getExternalIdKeys(TestAccount account) throws Exception {
    return externalIds.byAccount(account.id()).stream()
        .map(e -> e.key().get())
        .collect(Collectors.toList());
  }
}
