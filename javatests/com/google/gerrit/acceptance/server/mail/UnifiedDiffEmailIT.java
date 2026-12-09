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

package com.google.gerrit.acceptance.server.mail;

import static com.google.common.truth.Truth.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.ExtensionRegistry;
import com.google.gerrit.acceptance.ExtensionRegistry.Registration;
import com.google.gerrit.acceptance.PushOneCommit;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.request.RequestScopeOperations;
import com.google.gerrit.extensions.api.changes.ReviewInput;
import com.google.gerrit.server.logging.PerformanceLogger;
import com.google.gerrit.testing.FakeEmailSender.Message;
import com.google.inject.Inject;
import org.junit.Test;
import org.mockito.ArgumentCaptor;

public class UnifiedDiffEmailIT extends AbstractDaemonTest {
  private static final String FORMAT_UNIFIED_DIFF = "Format unified diff for email";

  @Inject private ExtensionRegistry extensionRegistry;
  @Inject private RequestScopeOperations requestScopeOperations;

  @Test
  @GerritConfig(name = "tracing.performanceLogging", value = "true")
  public void unifiedDiffNotFormattedWhenDiffIsNotIncluded() throws Exception {
    assertThat(unifiedDiffFormatsOnDeleteVote()).isEqualTo(0);
  }

  @Test
  @GerritConfig(name = "tracing.performanceLogging", value = "true")
  @GerritConfig(name = "sendemail.includeDiff", value = "true")
  public void unifiedDiffFormattedOnceWhenDiffIsIncluded() throws Exception {
    assertThat(unifiedDiffFormatsOnDeleteVote()).isEqualTo(1);
  }

  @Test
  @GerritConfig(name = "sendemail.includeDiff", value = "true")
  public void newChangeEmailContainsDiffWhenDiffIsIncluded() throws Exception {
    Message message = newChangeEmail();
    assertThat(message.body()).contains("diff --git a/a.txt b/a.txt");
    assertThat(message.htmlBody()).contains("diff --git a/a.txt b/a.txt");
  }

  @Test
  public void newChangeEmailHasNoDiffWhenDiffIsNotIncluded() throws Exception {
    Message message = newChangeEmail();
    assertThat(message.body()).doesNotContain("diff --git");
    assertThat(message.htmlBody()).doesNotContain("diff --git");
  }

  private Message newChangeEmail() throws Exception {
    sender.clear();
    PushOneCommit.Result r =
        pushFactory
            .create(admin.newIdent(), testRepo, "New change", "a.txt", "content")
            .to("refs/for/master%r=" + user.email());
    r.assertOkStatus();
    assertThat(sender.getMessages()).hasSize(1);
    return sender.getMessages().get(0);
  }

  private int unifiedDiffFormatsOnDeleteVote() throws Exception {
    PushOneCommit.Result r = createChange();
    requestScopeOperations.setApiUser(user.id());
    gApi.changes().id(r.getChangeId()).current().review(ReviewInput.recommend());
    requestScopeOperations.setApiUser(admin.id());
    sender.clear();

    PerformanceLogger performanceLogger = mock(PerformanceLogger.class);
    try (Registration registration = extensionRegistry.newRegistration().add(performanceLogger)) {
      // Use REST rather than gApi: performance logs are only collected for REST/SSH requests.
      adminRestSession
          .delete(
              "/changes/"
                  + r.getChangeId()
                  + "/reviewers/"
                  + user.id().get()
                  + "/votes/Code-Review")
          .assertNoContent();
    }
    assertThat(sender.getMessages()).hasSize(1);

    ArgumentCaptor<String> operations = ArgumentCaptor.forClass(String.class);
    verify(performanceLogger, atLeastOnce())
        .logNanos(operations.capture(), anyLong(), any(), any());
    return (int) operations.getAllValues().stream().filter(FORMAT_UNIFIED_DIFF::equals).count();
  }
}
