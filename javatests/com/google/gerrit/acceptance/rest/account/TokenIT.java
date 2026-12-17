// Copyright (C) 2025 The Android Open Source Project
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
import static com.google.gerrit.testing.GerritJUnit.assertThrows;

import com.google.errorprone.annotations.MustBeClosed;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.ExtensionRegistry;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.extensions.auth.AuthTokenInput;
import com.google.gerrit.extensions.events.GitReferenceUpdatedListener;
import com.google.gerrit.server.account.AuthTokenAccessor;
import com.google.gerrit.server.account.AuthTokenConflictException;
import com.google.gerrit.server.account.InvalidAuthTokenException;
import com.google.gerrit.server.account.ServiceUserClassifier;
import com.google.gerrit.server.config.AuthConfig;
import com.google.gerrit.server.config.ConfigUtil;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.inject.Inject;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.Before;
import org.junit.Test;

public class TokenIT extends AbstractDaemonTest {
  @Inject AuthTokenAccessor tokenAccessor;
  @Inject ExtensionRegistry extensionRegistry;
  @Inject AuthConfig authConfig;

  private AuthTokenInput authTokenInput;
  private RefUpdateCounter refUpdateCounter;

  private static class RefUpdateCounter implements GitReferenceUpdatedListener {
    private final AtomicInteger counter = new AtomicInteger();
    private final String projectName;
    private final String refPrefix;

    RefUpdateCounter(String projectName, String refPrefix) {
      this.projectName = projectName;
      this.refPrefix = refPrefix;
    }

    @Override
    public void onGitReferenceUpdated(Event event) {
      if (event.getProjectName().equals(projectName) && event.getRefName().startsWith(refPrefix)) {
        counter.incrementAndGet();
      }
    }

    public int getCount() {
      return counter.get();
    }

    public void reset() {
      counter.set(0);
    }
  }

  @Before
  public void setup() throws Exception {
    addUserTokens();
    addAdminTokens();

    String id = "testToken";
    authTokenInput = new AuthTokenInput();
    authTokenInput.id = id;

    refUpdateCounter = new RefUpdateCounter(allUsers.name(), RefNames.refsUsers(user.id()));
  }

  @Test
  public void assertGenerateOwnTokenSucceeds() throws Exception {

    assertRefUpdateEventFired(
        () -> {
          RestResponse resp =
              userRestSession.put(
                  String.format("/accounts/self/tokens/%s", authTokenInput.id), authTokenInput);
          resp.assertCreated();

          JsonObject createdToken = JsonParser.parseReader(resp.getReader()).getAsJsonObject();
          assertThat(createdToken.get("id").getAsString()).isEqualTo(authTokenInput.id);
          assertThat(createdToken.get("token").getAsString()).isNotNull();

          assertThat(tokenAccessor.getToken(user.id(), authTokenInput.id)).isPresent();
        });
  }

  @Test
  public void assertCreateTokenForOtherUserFailsForNonAdmins() throws Exception {
    assertNoRefUpdateEvents(
        () ->
            userRestSession
                .put(
                    String.format("/accounts/%d/tokens/%s", admin.id().get(), authTokenInput.id),
                    authTokenInput)
                .assertForbidden());
  }

  @Test
  public void assertCreateTokenForOtherUserSucceedsForAdmins() throws Exception {
    assertRefUpdateEventFired(
        () ->
            adminRestSession
                .put(
                    String.format("/accounts/%d/tokens/%s", user.id().get(), authTokenInput.id),
                    authTokenInput)
                .assertCreated());
  }

  @Test
  public void assertSetSpecificTokenFailsForNonAdmins() throws Exception {
    authTokenInput.token = "secret";
    assertNoRefUpdateEvents(
        () ->
            userRestSession
                .put(
                    String.format("/accounts/%d/tokens/%s", user.id().get(), authTokenInput.id),
                    authTokenInput)
                .assertForbidden());
  }

  @Test
  public void assertSetSpecificTokenSucceedsForAdmins() throws Exception {
    assertRefUpdateEventFired(
        () -> {
          authTokenInput.token = "secret";
          RestResponse resp =
              adminRestSession.put(
                  String.format("/accounts/%d/tokens/%s", user.id().get(), authTokenInput.id),
                  authTokenInput);

          resp.assertCreated();

          JsonObject createdToken = JsonParser.parseReader(resp.getReader()).getAsJsonObject();
          assertThat(createdToken.get("id").getAsString()).isEqualTo(authTokenInput.id);
          assertThat(createdToken.get("token").getAsString()).isEqualTo(authTokenInput.token);

          assertThat(tokenAccessor.getToken(user.id(), authTokenInput.id)).isPresent();
        });
  }

  @Test
  public void assertListTokensSucceeds() throws Exception {
    RestResponse resp = userRestSession.get(String.format("/accounts/%d/tokens", user.id().get()));
    resp.assertOK();

    JsonArray json = JsonParser.parseReader(resp.getReader()).getAsJsonArray();
    assertThat(json.size()).isEqualTo(1);
    assertThat(json.get(0).getAsJsonObject().get("id").getAsString()).isEqualTo("userToken1");
  }

  @Test
  public void assertListTokensForOtherUserSucceedsForAdmins() throws Exception {
    adminRestSession.get(String.format("/accounts/%d/tokens", user.id().get())).assertOK();
  }

  @Test
  public void assertListTokensForOtherUserFailsForNonAdmins() throws Exception {
    userRestSession.get(String.format("/accounts/%d/tokens", admin.id().get())).assertForbidden();
  }

  @Test
  public void assertDeleteTokenSucceeds() throws Exception {
    assertRefUpdateEventFired(
        () ->
            userRestSession
                .delete(String.format("/accounts/%d/tokens/userToken1", user.id().get()))
                .assertNoContent());
    assertThat(tokenAccessor.getToken(user.id(), "userToken1")).isEmpty();
  }

  @Test
  public void assertDeleteTokenForOtherUserSucceedsForAdmins() throws Exception {
    assertRefUpdateEventFired(
        () ->
            adminRestSession
                .delete(String.format("/accounts/%d/tokens/userToken1", user.id().get()))
                .assertNoContent());
  }

  @Test
  public void assertDeleteTokenForOtherUserFailsForNonAdmins() throws Exception {
    assertNoRefUpdateEvents(
        () ->
            userRestSession
                .delete(String.format("/accounts/%d/tokens/adminToken1", admin.id().get()))
                .assertForbidden());
  }

  @Test
  public void assertCreateTokensWithLifetimeSucceeds() throws Exception {
    assertRefUpdateEventsCount(
        5,
        () -> {
          for (String lifetime : List.of("5min", "1h", "1d", "1mon", "3y")) {
            authTokenInput.lifetime = lifetime;
            authTokenInput.id = String.format("testToken_%s", lifetime);
            RestResponse resp =
                userRestSession.put(
                    String.format("/accounts/self/tokens/%s", authTokenInput.id), authTokenInput);
            resp.assertCreated();

            JsonObject createdToken = JsonParser.parseReader(resp.getReader()).getAsJsonObject();
            assertThat(createdToken.get("id").getAsString()).isEqualTo(authTokenInput.id);
            assertThat(createdToken.get("token").getAsString()).isNotNull();
            assertThat(
                    TimeUnit.NANOSECONDS.toMinutes(
                        Math.abs(
                            Timestamp.valueOf(createdToken.get("expiration").getAsString())
                                .toInstant()
                                .compareTo(
                                    Instant.now()
                                        .plusSeconds(
                                            ConfigUtil.getTimeUnit(
                                                lifetime, 0, TimeUnit.SECONDS))))))
                .isLessThan(1L);

            assertThat(tokenAccessor.getToken(user.id(), authTokenInput.id)).isPresent();
          }
        });
  }

  @Test
  public void assertInvalidLifetimeFormatReturnsBadRequest() throws Exception {
    assertNoRefUpdateEvents(
        () -> {
          authTokenInput.lifetime = "1invalid";
          RestResponse resp =
              userRestSession.put(
                  String.format("/accounts/self/tokens/%s", authTokenInput.id), authTokenInput);
          resp.assertBadRequest();
        });
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "2")
  public void assertCreatingMoreTokensThanAllowedFails() throws Exception {
    assertRefUpdateEventsCount(
        3,
        () -> {
          RestResponse resp =
              userRestSession.put(
                  String.format("/accounts/self/tokens/%s", authTokenInput.id), authTokenInput);
          resp.assertCreated();

          AuthTokenInput tokenInput2 = new AuthTokenInput();
          tokenInput2.id = "testToken2";
          resp =
              userRestSession.put(
                  String.format("/accounts/self/tokens/%s", tokenInput2.id), tokenInput2);
          resp.assertBadRequest();

          resp =
              userRestSession.delete(String.format("/accounts/self/tokens/%s", authTokenInput.id));
          resp.assertNoContent();

          resp =
              userRestSession.put(
                  String.format("/accounts/self/tokens/%s", tokenInput2.id), tokenInput2);
          resp.assertCreated();
        });
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "2")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void serviceUserCanCreateTokensBeyondLimits() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(user.username());

    for (String id : List.of("unlimited", "longLived")) {
      AuthTokenInput input = new AuthTokenInput();
      input.lifetime = id.equals("longLived") ? "3y" : "unlimited";
      RestResponse response = userRestSession.put("/accounts/self/tokens/" + id, input);
      response.assertCreated();
    }

    assertThat(tokenAccessor.getTokens(user.id())).hasSize(3);
    assertThat(tokenAccessor.getToken(user.id(), "unlimited").get().expirationDate()).isEmpty();
    assertThat(tokenAccessor.getToken(user.id(), "longLived").get().expirationDate().get())
        .isGreaterThan(Instant.now().plusSeconds(TimeUnit.DAYS.toSeconds(365)));

    assertThrows(
        AuthTokenConflictException.class,
        () -> tokenAccessor.addPlainToken(user.id(), "unlimited", "secret", Optional.empty()));
    AuthTokenInput invalidInput = new AuthTokenInput();
    invalidInput.lifetime = "invalid";
    userRestSession.put("/accounts/self/tokens/invalid", invalidInput).assertBadRequest();
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void tokenLifetimeDefaultsApplyToAllUsers() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(user.username());

    for (var account : List.of(user, admin)) {
      for (String id : List.of("omittedLifetime", "emptyLifetime")) {
        AuthTokenInput input = new AuthTokenInput();
        input.lifetime = id.equals("emptyLifetime") ? "" : null;
        Instant before = Instant.now();
        adminRestSession
            .put(String.format("/accounts/%d/tokens/%s", account.id().get(), id), input)
            .assertCreated();
        Instant expiration = tokenAccessor.getToken(account.id(), id).get().expirationDate().get();
        assertThat(expiration).isAtLeast(before.plusSeconds(3600));
        assertThat(expiration).isAtMost(Instant.now().plusSeconds(3600));
      }
    }
  }

  @Test
  public void explicitUnlimitedLifetimeIsAllowedWithoutConfiguredLimit() throws Exception {
    authTokenInput.lifetime = "unlimited";
    userRestSession.put("/accounts/self/tokens/testToken", authTokenInput).assertCreated();
    assertThat(tokenAccessor.getToken(user.id(), "testToken").get().expirationDate()).isEmpty();
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "1")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void adminCanCreateUnlimitedTokenForServiceSubgroupMember() throws Exception {
    gApi.groups().create("Bots").addMembers(user.username());
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addGroups("Bots");
    authTokenInput.lifetime = "unlimited";

    adminRestSession
        .put(
            String.format("/accounts/%d/tokens/%s", user.id().get(), authTokenInput.id),
            authTokenInput)
        .assertCreated();
    assertThat(tokenAccessor.getToken(user.id(), authTokenInput.id).get().expirationDate())
        .isEmpty();
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void serviceUserAdminCannotBypassLifetimeForRegularUser() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(admin.username());

    String url = String.format("/accounts/%d/tokens/%s", user.id().get(), authTokenInput.id);
    authTokenInput.lifetime = "2h";
    adminRestSession.put(url, authTokenInput).assertBadRequest();
    authTokenInput.lifetime = "unlimited";
    adminRestSession.put(url, authTokenInput).assertBadRequest();

    authTokenInput.lifetime = null;
    Instant before = Instant.now();
    adminRestSession.put(url, authTokenInput).assertCreated();
    Instant expiration =
        tokenAccessor.getToken(user.id(), authTokenInput.id).get().expirationDate().get();
    assertThat(expiration).isAtLeast(before.plusSeconds(3600));
    assertThat(expiration).isAtMost(Instant.now().plusSeconds(3600));

    assertThrows(
        InvalidAuthTokenException.class,
        () -> tokenAccessor.addPlainToken(user.id(), "unlimited", "secret", Optional.empty()));
  }

  @Test
  @GerritConfig(name = "auth.maxAuthTokensPerAccount", value = "2")
  @GerritConfig(name = "auth.maxAuthTokenLifetime", value = "1h")
  public void removingServiceMembershipRestoresLimitsForNewTokens() throws Exception {
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).addMembers(user.username());
    authTokenInput.lifetime = "unlimited";
    userRestSession.put("/accounts/self/tokens/testToken", authTokenInput).assertCreated();
    gApi.groups().id(ServiceUserClassifier.SERVICE_USERS).removeMembers(user.username());

    userRestSession.put("/accounts/self/tokens/extra", new AuthTokenInput()).assertBadRequest();
    assertThat(tokenAccessor.getToken(user.id(), "testToken").get().expirationDate()).isEmpty();

    userRestSession.delete("/accounts/self/tokens/testToken").assertNoContent();
    AuthTokenInput input = new AuthTokenInput();
    input.lifetime = "2h";
    userRestSession.put("/accounts/self/tokens/extra", input).assertBadRequest();
  }

  private void addUserTokens() throws Exception {
    @SuppressWarnings("unused")
    var unused =
        tokenAccessor.addPlainToken(
            user.id(),
            "userToken1",
            "http-pass",
            authConfig.getMaxAuthTokenLifetime().map(lifetime -> Instant.now().plus(lifetime)));
  }

  private void addAdminTokens() throws Exception {
    @SuppressWarnings("unused")
    var unused =
        tokenAccessor.addPlainToken(
            admin.id(),
            "adminToken1",
            "http-pass",
            authConfig.getMaxAuthTokenLifetime().map(lifetime -> Instant.now().plus(lifetime)));
  }

  @MustBeClosed
  private ExtensionRegistry.Registration registerRefUpdateCounter() {
    return extensionRegistry.newRegistration().add(refUpdateCounter);
  }

  @FunctionalInterface
  private interface CheckedVoidFunction {
    void apply() throws Exception;
  }

  private void assertNoRefUpdateEvents(CheckedVoidFunction body) throws Exception {
    assertRefUpdateEventsCount(0, body);
  }

  private void assertRefUpdateEventFired(CheckedVoidFunction body) throws Exception {
    assertRefUpdateEventsCount(1, body);
  }

  private void assertRefUpdateEventsCount(int expectedEventsCount, CheckedVoidFunction body)
      throws Exception {
    try (ExtensionRegistry.Registration unused = registerRefUpdateCounter()) {
      refUpdateCounter.reset();
      body.apply();
      assertThat(refUpdateCounter.getCount()).isEqualTo(expectedEventsCount);
    }
  }
}
