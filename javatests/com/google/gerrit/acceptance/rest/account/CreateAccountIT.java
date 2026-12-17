// Copyright (C) 2018 The Android Open Source Project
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

package com.google.gerrit.acceptance.rest.account;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.entities.Account;
import com.google.gerrit.extensions.api.accounts.AccountInput;
import com.google.gerrit.extensions.auth.AuthTokenInput;
import com.google.gerrit.server.account.AuthTokenAccessor;
import com.google.gerrit.server.account.ServiceUserClassifier;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.inject.Inject;
import java.time.Instant;
import java.util.List;
import org.junit.Test;

public class CreateAccountIT extends AbstractDaemonTest {
  @Inject AuthTokenAccessor tokenAccessor;

  @Test
  public void createAccountRestApi() throws Exception {
    AccountInput input = new AccountInput();
    input.username = "foo";
    assertThat(accountCache.getByUsername(input.username)).isEmpty();
    RestResponse r = adminRestSession.put("/accounts/" + input.username, input);
    r.assertCreated();
    assertThat(accountCache.getByUsername(input.username)).isPresent();
  }

  @Test
  public void createAccountWithTokenAsAdminSucceeds() throws Exception {
    AccountInput input = new AccountInput();
    input.username = "foo";
    AuthTokenInput token = new AuthTokenInput();
    token.id = "test";
    token.token = "secret";
    input.tokens = List.of(token);
    RestResponse r = adminRestSession.put("/accounts/" + input.username, input);
    r.assertCreated();

    JsonObject json = JsonParser.parseReader(r.getReader()).getAsJsonObject();
    assertThat(tokenAccessor.getToken(Account.id(json.get("_account_id").getAsInt()), token.id))
        .isNotNull();
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "1")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void createServiceAccountWithTokensBeyondLimits() throws Exception {
    AccountInput input = new AccountInput();
    input.username = "bot";
    input.groups = List.of(ServiceUserClassifier.SERVICE_USERS);
    AuthTokenInput unlimited = new AuthTokenInput();
    unlimited.id = "unlimited";
    unlimited.token = "secret";
    unlimited.lifetime = "unlimited";
    AuthTokenInput longLived = new AuthTokenInput();
    longLived.id = "longLived";
    longLived.token = "anotherSecret";
    longLived.lifetime = "3y";
    AuthTokenInput defaultLifetime = new AuthTokenInput();
    defaultLifetime.id = "defaultLifetime";
    defaultLifetime.token = "defaultSecret";
    input.tokens = List.of(unlimited, longLived, defaultLifetime);

    Instant before = Instant.now();
    RestResponse response = adminRestSession.put("/accounts/" + input.username, input);
    response.assertCreated();
    Account.Id accountId =
        Account.id(
            JsonParser.parseReader(response.getReader())
                .getAsJsonObject()
                .get("_account_id")
                .getAsInt());
    assertThat(tokenAccessor.getTokens(accountId)).hasSize(3);
    assertThat(tokenAccessor.getToken(accountId, unlimited.id).get().expirationDate()).isEmpty();
    assertThat(tokenAccessor.getToken(accountId, longLived.id).get().expirationDate()).isPresent();
    Instant expiration =
        tokenAccessor.getToken(accountId, defaultLifetime.id).get().expirationDate().get();
    assertThat(expiration).isAtLeast(before.plusSeconds(3600));
    assertThat(expiration).isAtMost(Instant.now().plusSeconds(3600));
  }

  @Test
  @GerritConfig(name = "auth.userNameToLowerCase", value = "false")
  public void createAccountRestApiUserNameToLowerCaseFalse() throws Exception {
    AccountInput input = new AccountInput();
    input.username = "JohnDoe";
    assertThat(accountCache.getByUsername(input.username)).isEmpty();
    RestResponse r = adminRestSession.put("/accounts/" + input.username, input);
    r.assertCreated();
    assertThat(accountCache.getByUsername(input.username)).isPresent();
  }

  @Test
  @GerritConfig(name = "auth.userNameToLowerCase", value = "true")
  public void createAccountRestApiUserNameToLowerCaseTrue() throws Exception {
    testUserNameToLowerCase("John1", "John1", "john1");
    assertThat(accountCache.getByUsername("John1")).isEmpty();

    testUserNameToLowerCase("john2", "John2", "john2");
    assertThat(accountCache.getByUsername("John2")).isEmpty();

    testUserNameToLowerCase("John3", "john3", "john3");
    assertThat(accountCache.getByUsername("John3")).isEmpty();

    testUserNameToLowerCase("John4", "johN4", "john4");
    assertThat(accountCache.getByUsername("John4")).isEmpty();
    assertThat(accountCache.getByUsername("johN4")).isEmpty();

    testUserNameToLowerCase("john5", "john5", "john5");
  }

  private void testUserNameToLowerCase(String usernameUrl, String usernameInput, String usernameDb)
      throws Exception {
    AccountInput input = new AccountInput();
    input.username = usernameInput;
    assertThat(accountCache.getByUsername(usernameDb)).isEmpty();
    RestResponse r = adminRestSession.put("/accounts/" + usernameUrl, input);
    r.assertCreated();
    assertThat(accountCache.getByUsername(usernameDb)).isPresent();
  }
}
