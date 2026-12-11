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

package com.google.gerrit.server.update;

import static com.google.common.truth.Truth.assertThat;

import com.google.common.collect.ImmutableList;
import com.google.gerrit.server.submit.MergeOpRepoManager;
import java.util.Collection;
import java.util.Optional;
import org.junit.Test;

public class SubmissionExecutorTest {

  private static class RecordingSubmissionListener implements SubmissionListener {
    int beforeBatchUpdatesCalls;
    int afterSubmissionCalls;

    @Override
    public void setDryrun() {}

    @Override
    public void beforeBatchUpdates(Collection<BatchUpdate> updates) {
      beforeBatchUpdatesCalls++;
    }

    @Override
    public void afterSubmission(MergeOpRepoManager orm) {
      afterSubmissionCalls++;
    }

    @Override
    public Optional<BatchUpdateListener> listensToBatchUpdates() {
      return Optional.empty();
    }
  }

  @Test
  public void afterExecutionsNotifiesListenersWhenUpdatesWereExecuted() throws Exception {
    RecordingSubmissionListener listener = new RecordingSubmissionListener();
    SubmissionExecutor executor =
        new SubmissionExecutor(
            new BatchUpdates(/* changeDataFactory= */ null, /* pendingIndexUpdate= */ null),
            /* dryrun= */ false,
            ImmutableList.of(listener));

    executor.execute(ImmutableList.of());
    executor.execute(ImmutableList.of());
    executor.afterExecutions(/* orm= */ null);

    assertThat(listener.beforeBatchUpdatesCalls).isEqualTo(2);
    assertThat(listener.afterSubmissionCalls).isEqualTo(1);
  }

  @Test
  public void afterExecutionsDoesNotNotifyListenersWhenNoUpdateWasExecuted() {
    RecordingSubmissionListener listener = new RecordingSubmissionListener();
    SubmissionExecutor executor =
        new SubmissionExecutor(
            new BatchUpdates(/* changeDataFactory= */ null, /* pendingIndexUpdate= */ null),
            /* dryrun= */ false,
            ImmutableList.of(listener));

    executor.afterExecutions(/* orm= */ null);

    assertThat(listener.beforeBatchUpdatesCalls).isEqualTo(0);
    assertThat(listener.afterSubmissionCalls).isEqualTo(0);
  }
}
