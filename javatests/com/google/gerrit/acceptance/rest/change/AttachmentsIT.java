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

package com.google.gerrit.acceptance.rest.change;

import static com.google.common.truth.Truth.assertThat;
import static java.nio.charset.StandardCharsets.UTF_8;
import static org.junit.Assert.assertThrows;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Project;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.extensions.api.changes.DraftInput;
import com.google.gerrit.extensions.api.changes.ReviewInput;
import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.extensions.registration.RegistrationHandle;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import com.google.gerrit.server.change.AttachmentCleanupRunner;
import com.google.gerrit.server.change.AttachmentIndex;
import com.google.gerrit.server.change.AttachmentStorage;
import com.google.gerrit.server.git.GitRepositoryManager;
import com.google.gerrit.server.git.WorkQueue;
import com.google.gerrit.server.update.context.RefUpdateContext;
import com.google.gerrit.server.update.context.RefUpdateContext.RefUpdateType;
import com.google.gson.JsonParser;
import com.google.inject.Inject;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.time.Instant;
import java.util.Arrays;
import java.util.Optional;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.FileMode;
import org.eclipse.jgit.lib.TreeFormatter;
import org.junit.Test;

public class AttachmentsIT extends AbstractDaemonTest {
  private static final byte[] PNG =
      new byte[] {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3};
  private static final byte[] PDF = "%PDF-1.7\n".getBytes(UTF_8);

  @Inject private DynamicItem<AttachmentStorage> storage;
  @Inject private AttachmentIndex attachmentIndex;
  @Inject private AttachmentCleanupRunner cleanup;
  @Inject private GitRepositoryManager gitManager;
  @Inject private WorkQueue workQueue;

  @Test
  public void disabledByDefault() throws Exception {
    String change = createChange().getChangeId();
    adminRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachmentsCleanup.interval", value = "2 days")
  @GerritConfig(name = "attachmentsCleanup.startTime", value = "04:30")
  public void configurableCleanupIsScheduled() {
    assertThat(
            workQueue.getTasks().stream()
                .anyMatch(t -> t.toString().contains("AttachmentCleanupRunner")))
        .isTrue();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachmentsCleanup.interval", value = "0")
  public void invalidCleanupScheduleIsNotRegistered() {
    assertThat(
            workQueue.getTasks().stream()
                .anyMatch(t -> t.toString().contains("AttachmentCleanupRunner")))
        .isFalse();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void uploadAndRead() throws Exception {
    String change = createChange().getChangeId();
    String id = upload(change, PNG);
    String url = "/changes/" + change + "/attachments/" + id;
    RestResponse download = adminRestSession.get(url);
    download.assertOK();
    assertThat(download.getHeader("Content-Type")).contains("image/png");
    ByteBuffer contents = download.getRawContent();
    byte[] actual = new byte[contents.remaining()];
    contents.get(actual);
    assertThat(actual).isEqualTo(PNG);
    assertThat(upload(change, PNG)).isEqualTo(id);
    adminRestSession.get("/changes/" + change + "/attachments/" + "a".repeat(40)).assertNotFound();
    adminRestSession.get("/changes/" + change + "/attachments/../../meta").assertNotFound();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.maxSize", value = "11")
  public void siteMaxSizeAppliesToUploads() throws Exception {
    String url = "/changes/" + createChange().getChangeId() + "/attachments";
    byte[] tooLarge = Arrays.copyOf(PNG, PNG.length + 1);
    adminRestSession.postRaw(url, RawInputUtil.create(tooLarge, "image/png")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/png")).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void pluginStorageIsUsedBehindChangePermissions() throws Exception {
    TestStorage plugin = new TestStorage();
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      String change = createChange().getChangeId();
      String id = upload(change, PNG);
      assertThat(plugin.uploads).isEqualTo(1);
      adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
      assertThat(plugin.reads).isEqualTo(1);
      gApi.changes().id(change).setPrivate(true, null);
      anonymousRestSession.get("/changes/" + change + "/attachments/" + id).assertNotFound();
      assertThat(plugin.reads).isEqualTo(1);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void directUrlRedirectsAfterCheckingChangeVisibility() throws Exception {
    var plugin = new TestStorage();
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      String change = createChange().getChangeId();
      String id = upload(change, PNG);
      String url = "/changes/" + change + "/attachments/" + id;
      plugin.directUrl = "https://images.example.com/" + id;
      adminRestSession.get(url).assertTemporaryRedirectUri(plugin.directUrl);
      adminRestSession
          .get("/changes/" + change + "/attachments/" + "a".repeat(40))
          .assertNotFound();
      assertThat(plugin.reads).isEqualTo(0);
      gApi.changes().id(change).setPrivate(true, null);
      anonymousRestSession.get(url).assertNotFound();
      assertThat(plugin.reads).isEqualTo(0);
      plugin.directUrl = null;
      adminRestSession.get(url).assertOK();
      assertThat(plugin.reads).isEqualTo(1);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.insertDirectUrls", value = "true")
  public void directUrlInPublishedMessageSurvivesCleanupAndBackendReconfiguration()
      throws Exception {
    var plugin = new TestStorage();
    plugin.directBaseUrl = "https://images.example.com/team/";
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String change = created.getChangeId();
      RestResponse response =
          adminRestSession.postRaw(
              "/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"));
      response.assertOK();
      var info = JsonParser.parseReader(response.getReader()).getAsJsonObject();
      String id = info.get("id").getAsString();
      String url = plugin.directBaseUrl + id;
      assertThat(info.get("url").getAsString()).isEqualTo(url);
      assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).directUrl())
          .isEqualTo(url);
      gApi.changes()
          .id(change)
          .current()
          .review(new ReviewInput().message("![image](" + url + ")"));
      plugin.directBaseUrl = "https://new-images.example.com/";
      RestResponse repeated =
          adminRestSession.postRaw(
              "/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"));
      repeated.assertOK();
      assertThat(JsonParser.parseReader(repeated.getReader()).getAsJsonObject().has("url"))
          .isFalse();
      plugin.directBaseUrl = null;
      cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
      assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
          .isEqualTo(AttachmentIndex.State.PINNED);
      adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.insertDirectUrls", value = "true")
  public void directUrlInDraftKeepsImageUntilDraftIsDeleted() throws Exception {
    var plugin = new TestStorage();
    plugin.directBaseUrl = "https://images.example.com/team/";
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String change = created.getChangeId();
      String id = upload(change, PNG);
      DraftInput draft = new DraftInput();
      draft.path = "a.txt";
      draft.line = 1;
      draft.message = "![image](" + plugin.directBaseUrl + id + ")";
      var saved = gApi.changes().id(change).current().createDraft(draft);
      Change.Id changeId = created.getChange().getId();
      cleanup.cleanup(project, changeId, Instant.now().plusSeconds(31L * 86400));
      assertThat(attachmentIndex.isReadable(project, changeId, id)).isTrue();
      saved.delete();
      cleanup.cleanup(project, changeId, Instant.now().plusSeconds(31L * 86400));
      assertThat(attachmentIndex.isReadable(project, changeId, id)).isFalse();
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.insertDirectUrls", value = "true")
  public void publishedInlineCommentWithDirectUrlSurvivesCleanup() throws Exception {
    var plugin = new TestStorage();
    plugin.directBaseUrl = "https://images.example.com/team/";
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String change = created.getChangeId();
      String id = upload(change, PNG);
      DraftInput draft = new DraftInput();
      draft.path = "a.txt";
      draft.line = 1;
      draft.message = "![image](" + plugin.directBaseUrl + id + ")";
      gApi.changes().id(change).current().createDraft(draft);
      ReviewInput review = new ReviewInput();
      review.drafts = ReviewInput.DraftHandling.PUBLISH;
      gApi.changes().id(change).current().review(review);
      cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
      assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
          .isEqualTo(AttachmentIndex.State.PINNED);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void directUrlIsNotIncludedInUploadByDefault() throws Exception {
    var plugin = new TestStorage();
    plugin.directBaseUrl = "https://images.example.com/team/";
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      String change = createChange().getChangeId();
      RestResponse response =
          adminRestSession.postRaw(
              "/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"));
      response.assertOK();
      var info = JsonParser.parseReader(response.getReader()).getAsJsonObject();
      assertThat(info.has("url")).isFalse();
      adminRestSession
          .get("/changes/" + change + "/attachments/" + info.get("id").getAsString())
          .assertTemporaryRedirectUri(plugin.directBaseUrl + info.get("id").getAsString());
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void anonymousUploadIsRejected() throws Exception {
    String change = createChange().getChangeId();
    anonymousRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void cannotReadImageOnPrivateChange() throws Exception {
    String change = createChange().getChangeId();
    String id = upload(change, PNG);
    gApi.changes().id(change).setPrivate(true, null);
    anonymousRestSession.get("/changes/" + change + "/attachments/" + id).assertNotFound();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void rejectsNonImagesByDefaultAndMismatchedImageTypes() throws Exception {
    String url = "/changes/" + createChange().getChangeId() + "/attachments";
    adminRestSession.postRaw(url, RawInputUtil.create(PDF, "application/pdf")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PDF, "image/png")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/jpeg")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "application/pdf")).assertBadRequest();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedType", value = "application/pdf")
  public void allowedNonImageIsDownloadedNotRenderedInline() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String url = "/changes/" + change + "/attachments";
    RestResponse upload =
        adminRestSession.postRaw(url, RawInputUtil.create(PDF, "application/pdf"));
    upload.assertOK();
    String id =
        JsonParser.parseReader(upload.getReader()).getAsJsonObject().get("id").getAsString();
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).contentType())
        .isEqualTo("application/pdf");
    RestResponse download = adminRestSession.get(url + "/" + id);
    download.assertOK();
    assertThat(download.getHeader("Content-Type")).contains("application/pdf");
    assertThat(download.getHeader("Content-Disposition")).contains("attachment;");
    assertThat(download.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
    ByteBuffer content = download.getRawContent();
    byte[] actual = new byte[content.remaining()];
    content.get(actual);
    assertThat(actual).isEqualTo(PDF);
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/png")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PDF, "image/png")).assertBadRequest();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedType", value = "application/pdf")
  public void publishedNonImageLinkSurvivesCleanup() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String url = "/changes/" + change + "/attachments";
    RestResponse response =
        adminRestSession.postRaw(url, RawInputUtil.create(PDF, "application/pdf"));
    response.assertOK();
    String id =
        JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
    gApi.changes()
        .id(change)
        .current()
        .review(
            new ReviewInput()
                .message(
                    "[spec](/changes/"
                        + created.getChange().getId().get()
                        + "/attachments/"
                        + id
                        + ")"));
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get(url + "/" + id).assertOK();
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
        .isEqualTo(AttachmentIndex.State.PINNED);
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedType", value = "text/html")
  @GerritConfig(name = "attachments.insertDirectUrls", value = "true")
  public void allowedActiveContentCannotRenderOrRedirectInline() throws Exception {
    var plugin = new TestStorage();
    plugin.directBaseUrl = "https://example.com/attachments/";
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      String change = createChange().getChangeId();
      String url = "/changes/" + change + "/attachments";
      RestResponse upload =
          adminRestSession.postRaw(
              url,
              RawInputUtil.create(
                  "<script>1</script>".getBytes(UTF_8), "text/html; charset=UTF-8"));
      upload.assertOK();
      var info = JsonParser.parseReader(upload.getReader()).getAsJsonObject();
      assertThat(info.has("url")).isFalse();
      RestResponse download = adminRestSession.get(url + "/" + info.get("id").getAsString());
      download.assertOK();
      assertThat(download.getHeader("Content-Type")).contains("text/html");
      assertThat(download.getHeader("Content-Disposition")).contains("attachment;");
      assertThat(plugin.reads).isEqualTo(1);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void concurrentUploadsPreserveBothImages() throws Exception {
    String change = createChange().getChangeId();
    CyclicBarrier start = new CyclicBarrier(2);
    try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
      Future<String> first = pool.submit(() -> uploadConcurrently(change, (byte) 1, start));
      Future<String> second = pool.submit(() -> uploadConcurrently(change, (byte) 2, start));
      String firstId = first.get();
      String secondId = second.get();
      assertThat(firstId).isNotEqualTo(secondId);
      adminRestSession.get("/changes/" + change + "/attachments/" + firstId).assertOK();
      adminRestSession.get("/changes/" + change + "/attachments/" + secondId).assertOK();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void limitsDistinctImagesPerChange() throws Exception {
    String change = createChange().getChangeId();
    String firstId = null;
    for (int i = 0; i < 20; i++) {
      byte[] image = PNG.clone();
      image[image.length - 1] = (byte) i;
      String id = upload(change, image);
      if (i == 0) firstId = id;
    }
    byte[] extra = PNG.clone();
    extra[extra.length - 1] = 20;
    adminRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(extra, "image/png"))
        .assertBadRequest();
    byte[] first = PNG.clone();
    first[first.length - 1] = 0;
    assertThat(upload(change, first)).isEqualTo(firstId);
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedGroup", value = "Administrators")
  public void groupGateAllowsMembers() throws Exception {
    String change = createChange().getChangeId();
    assertThat(upload(change, PNG)).isNotEmpty();
    userRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedGroup", value = "Nonexistent group")
  public void groupGateRejectsNonMembers() throws Exception {
    String url = "/changes/" + createChange().getChangeId() + "/attachments";
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/png")).assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void keepsLegacyGitImagesReadableAndCountsThem() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    Change.Id changeId = created.getChange().getId();
    try (var repo = gitManager.openRepository(project)) {
      var quotaRef = repo.updateRef(RefNames.refsAttachmentsPrefix(changeId) + "quota");
      quotaRef.setExpectedOldObjectId(repo.exactRef(quotaRef.getName()).getObjectId());
      try (RefUpdateContext ctx = RefUpdateContext.open(RefUpdateType.CHANGE_MODIFICATION)) {
        quotaRef.delete();
      }
    }
    assertThat(attachmentIndex.list(project, changeId)).containsKey(id);
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    attachmentIndex.migrate(project, changeId);
    assertThat(attachmentIndex.list(project, changeId)).containsKey(id);
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void readsEntriesFromPreviousQuotaFormat() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    String refName = RefNames.refsAttachmentsPrefix(created.getChange().getId()) + "quota";
    try (var repo = gitManager.openRepository(project);
        var inserter = repo.newObjectInserter()) {
      TreeFormatter tree = new TreeFormatter();
      tree.append(
          id,
          FileMode.REGULAR_FILE,
          inserter.insert(
              Constants.OBJ_BLOB, ("READY:" + System.currentTimeMillis()).getBytes(UTF_8)));
      var quotaRef = repo.updateRef(refName);
      quotaRef.setExpectedOldObjectId(repo.exactRef(refName).getObjectId());
      quotaRef.setNewObjectId(inserter.insert(tree));
      inserter.flush();
      try (RefUpdateContext ctx = RefUpdateContext.open(RefUpdateType.CHANGE_MODIFICATION)) {
        quotaRef.forceUpdate();
      }
    }
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).contentType())
        .isNull();
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    assertThat(upload(change, PNG)).isEqualTo(id);
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void removesUnusedUploadsAfterRetention() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertNotFound();
    assertThat(attachmentIndex.list(project, created.getChange().getId())).isEmpty();
    assertThat(upload(change, PNG)).isEqualTo(id);
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void retryAfterBackendWriteFails() throws Exception {
    var plugin = new TestStorage();
    plugin.writeFailures = 1;
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String change = created.getChangeId();
      assertThat(
              adminRestSession
                  .postRaw(
                      "/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
                  .getStatusCode())
          .isEqualTo(500);
      assertThat(
              attachmentIndex
                  .list(project, created.getChange().getId())
                  .values()
                  .iterator()
                  .next()
                  .state())
          .isEqualTo(AttachmentIndex.State.PENDING);
      String id = upload(change, PNG);
      adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
      assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
          .isEqualTo(AttachmentIndex.State.READY);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void cleanupDeletesFromPluginStorage() throws Exception {
    var plugin = new TestStorage();
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String id = upload(created.getChangeId(), PNG);
      cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
      assertThat(plugin.deletions).isEqualTo(1);
      assertThat(attachmentIndex.list(project, created.getChange().getId())).isEmpty();
      adminRestSession
          .get("/changes/" + created.getChangeId() + "/attachments/" + id)
          .assertNotFound();
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void cleanupRetriesBackendDeletionFailure() throws Exception {
    var plugin = new TestStorage();
    plugin.deleteFailures = 1;
    RegistrationHandle registration = storage.set(plugin, "test-storage");
    try {
      var created = createChange();
      String id = upload(created.getChangeId(), PNG);
      Change.Id changeId = created.getChange().getId();
      assertThrows(
          IOException.class,
          () -> cleanup.cleanup(project, changeId, Instant.now().plusSeconds(31L * 86400)));
      assertThat(attachmentIndex.list(project, changeId).get(id).state())
          .isEqualTo(AttachmentIndex.State.DELETING);
      cleanup.cleanup(project, changeId);
      assertThat(attachmentIndex.list(project, changeId)).isEmpty();
      assertThat(plugin.deletions).isEqualTo(2);
    } finally {
      registration.remove();
    }
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void simultaneousUploadsCannotExceedLimit() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    for (int i = 0; i < 19; i++) {
      byte[] image = PNG.clone();
      image[image.length - 1] = (byte) i;
      upload(change, image);
    }
    CyclicBarrier start = new CyclicBarrier(2);
    try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
      Future<Integer> first = pool.submit(() -> uploadStatus(change, (byte) 20, start));
      Future<Integer> second = pool.submit(() -> uploadStatus(change, (byte) 21, start));
      assertThat(Arrays.asList(first.get(), second.get())).containsExactly(200, 400);
    }
    assertThat(attachmentIndex.list(project, created.getChange().getId())).hasSize(20);
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void publishAndCleanupCannotBothClaimImage() throws Exception {
    var created = createChange();
    String id = upload(created.getChangeId(), PNG);
    Change.Id changeId = created.getChange().getId();
    AttachmentIndex.Entry before = attachmentIndex.list(project, changeId).get(id);
    attachmentIndex.pin(project, changeId, id);
    assertThat(
            attachmentIndex.claimExpired(
                project,
                changeId,
                id,
                Instant.now().plusSeconds(31L * 86400).toEpochMilli(),
                before))
        .isFalse();
    assertThat(attachmentIndex.isReadable(project, changeId, id)).isTrue();
    AttachmentIndex.Entry pinned = attachmentIndex.list(project, changeId).get(id);
    assertThat(
            attachmentIndex.claimExpired(
                project,
                changeId,
                id,
                Instant.now().plusSeconds(31L * 86400).toEpochMilli(),
                pinned))
        .isTrue();
    assertThrows(IOException.class, () -> attachmentIndex.pin(project, changeId, id));
    cleanup.cleanup(project, changeId);
    assertThat(attachmentIndex.isReadable(project, changeId, id)).isFalse();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void keepsImagesReferencedBySavedDrafts() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    DraftInput draft = new DraftInput();
    draft.path = "a.txt";
    draft.line = 1;
    draft.message =
        "![diagram](/changes/" + created.getChange().getId().get() + "/attachments/" + id + ")";
    var saved = gApi.changes().id(change).current().createDraft(draft);
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    saved.delete();
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertNotFound();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void publishedDraftImageSurvivesCleanup() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    DraftInput draft = new DraftInput();
    draft.path = "a.txt";
    draft.line = 1;
    draft.message =
        "![diagram](/changes/" + created.getChange().getId().get() + "/attachments/" + id + ")";
    gApi.changes().id(change).current().createDraft(draft);
    ReviewInput review = new ReviewInput();
    review.drafts = ReviewInput.DraftHandling.PUBLISH;
    gApi.changes().id(change).current().review(review);
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
        .isEqualTo(AttachmentIndex.State.PINNED);
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void savedDraftCanReusePublishedImage() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    String url = "/changes/" + created.getChange().getId().get() + "/attachments/" + id;
    gApi.changes().id(change).current().review(new ReviewInput().message("![image](" + url + ")"));
    DraftInput draft = new DraftInput();
    draft.path = "a.txt";
    draft.line = 1;
    draft.message = "![diagram](" + url + ")";
    gApi.changes().id(change).current().createDraft(draft);
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get(url).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void publishedImageSurvivesCleanup() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    String url = "/changes/" + created.getChange().getId().get() + "/attachments/" + id;
    gApi.changes().id(change).current().review(new ReviewInput().message("![image](" + url + ")"));
    cleanup.cleanup(project, created.getChange().getId(), Instant.now().plusSeconds(31L * 86400));
    adminRestSession.get("/changes/" + change + "/attachments/" + id).assertOK();
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).state())
        .isEqualTo(AttachmentIndex.State.PINNED);
  }

  private static class TestStorage implements AttachmentStorage {
    int uploads;
    int reads;
    int deletions;
    int deleteFailures;
    int writeFailures;
    byte[] image;
    String directUrl;
    String directBaseUrl;

    @Override
    public void write(
        Project.NameKey project, Change.Id changeId, String id, byte[] bytes, String contentType)
        throws IOException {
      uploads++;
      if (writeFailures-- > 0) throw new IOException("test failure");
      image = bytes;
    }

    @Override
    public byte[] read(Project.NameKey project, Change.Id changeId, String id, int maxSize)
        throws IOException, ResourceNotFoundException {
      reads++;
      if (image == null) {
        throw new ResourceNotFoundException("Attachment not found");
      }
      return image;
    }

    @Override
    public void delete(Project.NameKey project, Change.Id changeId, String id) throws IOException {
      deletions++;
      if (deleteFailures-- > 0) throw new IOException("test failure");
      image = null;
    }

    @Override
    public Optional<String> directReadUrl(Project.NameKey project, Change.Id changeId, String id) {
      return Optional.ofNullable(directBaseUrl == null ? directUrl : directBaseUrl + id);
    }
  }

  private int uploadStatus(String change, byte lastByte, CyclicBarrier start) throws Exception {
    byte[] image = PNG.clone();
    image[image.length - 1] = lastByte;
    start.await();
    return server
        .createRestSession(admin)
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(image, "image/png"))
        .getStatusCode();
  }

  private String uploadConcurrently(String change, byte lastByte, CyclicBarrier start)
      throws Exception {
    byte[] image = PNG.clone();
    image[image.length - 1] = lastByte;
    start.await();
    RestResponse response =
        server
            .createRestSession(admin)
            .postRaw(
                "/changes/" + change + "/attachments", RawInputUtil.create(image, "image/png"));
    response.assertOK();
    return JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
  }

  private String upload(String change, byte[] bytes) throws Exception {
    RestResponse response =
        adminRestSession.postRaw(
            "/changes/" + change + "/attachments", RawInputUtil.create(bytes, "image/png"));
    response.assertOK();
    return JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
  }
}
