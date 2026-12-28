// Copyright (C) 2017 The Android Open Source Project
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

package com.google.gerrit.acceptance.rest.change;

import static com.google.common.truth.Truth.assertThat;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.extensions.client.ListChangesOption.CURRENT_REVISION;
import static org.eclipse.jgit.lib.Constants.R_TAGS;

import com.google.common.collect.ImmutableList;
import com.google.common.collect.ImmutableListMultimap;
import com.google.common.collect.ImmutableSet;
import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.ExtensionRegistry;
import com.google.gerrit.acceptance.NoHttpd;
import com.google.gerrit.acceptance.PushOneCommit.Result;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.entities.BranchNameKey;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.entities.Project;
import com.google.gerrit.extensions.api.changes.ReviewInput;
import com.google.gerrit.extensions.api.projects.TagInput;
import com.google.gerrit.extensions.common.ChangeInfo;
import com.google.gerrit.extensions.config.ExternalIncludedIn;
import com.google.gerrit.server.change.FilterIncludedIn;
import com.google.inject.Inject;
import java.util.Collection;
import java.util.function.Predicate;
import org.eclipse.jgit.revwalk.RevCommit;
import org.junit.Test;

@NoHttpd
public class ChangeIncludedInIT extends AbstractDaemonTest {

  @Inject private ProjectOperations projectOperations;
  @Inject private ExtensionRegistry extensionRegistry;

  private static class TestFilter implements FilterIncludedIn {
    @Override
    public Predicate<String> getBranchFilter(Project.NameKey project, RevCommit commit) {
      return branch -> !branch.startsWith("t");
    }

    @Override
    public Predicate<String> getTagFilter(Project.NameKey project, RevCommit commit) {
      return tag -> !tag.startsWith("bad");
    }
  }

  /** Captures the arguments this extension point was actually invoked with. */
  private static class CapturingExternalIncludedIn implements ExternalIncludedIn {
    String capturedProject;
    String capturedCommit;
    Collection<String> capturedTags;
    Collection<String> capturedBranches;
    private Integer capturedChangeNumber;

    @Override
    public ImmutableListMultimap<String, String> getIncludedIn(
        String project,
        @Nullable Integer changeNumber,
        String commit,
        Collection<String> tags,
        Collection<String> branches) {
      capturedChangeNumber = changeNumber;
      capturedProject = project;
      capturedCommit = commit;
      capturedTags = tags;
      capturedBranches = branches;
      return ImmutableListMultimap.of();
    }
  }

  @Test
  public void includedInOpenChange() throws Exception {
    Result result = createChange();
    assertThat(gApi.changes().id(result.getChangeId()).includedIn().branches).isEmpty();
    assertThat(gApi.changes().id(result.getChangeId()).includedIn().tags).isEmpty();
  }

  private String baseTestCase() throws Exception {
    Result result = createChange();
    gApi.changes()
        .id(result.getChangeId())
        .revision(result.getCommit().name())
        .review(ReviewInput.approve());
    gApi.changes().id(result.getChangeId()).revision(result.getCommit().name()).submit();

    assertThat(gApi.changes().id(result.getChangeId()).includedIn().branches)
        .containsExactly("master");
    assertThat(gApi.changes().id(result.getChangeId()).includedIn().tags).isEmpty();

    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.CREATE_TAG).ref(R_TAGS + "*").group(adminGroupUuid()))
        .update();
    gApi.projects().name(project.get()).tag("test-tag").create(new TagInput());

    createBranch(BranchNameKey.create(project, "test-branch"));
    return result.getChangeId();
  }

  @Test
  public void includedInMergedChange() throws Exception {
    String changeId = baseTestCase();
    assertThat(gApi.changes().id(changeId).includedIn().tags).containsExactly("test-tag");

    assertThat(gApi.changes().id(changeId).includedIn().branches)
        .containsExactly("master", "test-branch");
  }

  @Test
  public void includedInSortsNumbersByValue() throws Exception {
    String changeId = baseTestCase();
    for (String tag : ImmutableList.of("v1.10", "v1.9", "v1.100")) {
      gApi.projects().name(project.get()).tag(tag).create(new TagInput());
    }
    createBranch(BranchNameKey.create(project, "stable-3.10"));
    createBranch(BranchNameKey.create(project, "stable-3.9"));

    assertThat(gApi.changes().id(changeId).includedIn().tags)
        .containsExactly("test-tag", "v1.9", "v1.10", "v1.100")
        .inOrder();
    assertThat(gApi.changes().id(changeId).includedIn().branches)
        .containsExactly("master", "stable-3.9", "stable-3.10", "test-branch")
        .inOrder();
  }

  @Test
  public void includedInFiltered() throws Exception {
    String changeId = baseTestCase();
    gApi.projects().name(project.get()).tag("bad-tag").create(new TagInput());
    assertThat(gApi.changes().id(changeId).includedIn().tags)
        .containsExactly("bad-tag", "test-tag");
    try (ExtensionRegistry.Registration registration =
        extensionRegistry.newRegistration().add(new TestFilter())) {
      assertThat(gApi.changes().id(changeId).includedIn().tags).containsExactly("test-tag");

      assertThat(gApi.changes().id(changeId).includedIn().branches).containsExactly("master");
    }
  }

  @Test
  public void externalIncludedInReceivesCorrectParameters() throws Exception {
    String changeId = baseTestCase();
    ChangeInfo changeInfo = gApi.changes().id(changeId).get(CURRENT_REVISION);
    CapturingExternalIncludedIn externalIncludedIn = new CapturingExternalIncludedIn();
    try (ExtensionRegistry.Registration registration =
        extensionRegistry.newRegistration().add(externalIncludedIn)) {
      var unused = gApi.changes().id(changeId).includedIn();
    }

    assertThat(externalIncludedIn.capturedProject).isEqualTo(project.get());
    assertThat(externalIncludedIn.capturedChangeNumber).isEqualTo(changeInfo._number);
    assertThat(externalIncludedIn.capturedCommit).isEqualTo(changeInfo.currentRevision);
    assertThat(ImmutableSet.copyOf(externalIncludedIn.capturedTags)).containsExactly("test-tag");
    assertThat(ImmutableSet.copyOf(externalIncludedIn.capturedBranches))
        .containsExactly("master", "test-branch");
  }
}
