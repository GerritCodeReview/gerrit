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
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.allow;
import static com.google.gerrit.acceptance.testsuite.project.TestProjectUpdate.permissionKey;
import static com.google.gerrit.server.group.SystemGroupBackend.REGISTERED_USERS;
import static java.nio.charset.StandardCharsets.UTF_8;

import com.google.gerrit.acceptance.AbstractDaemonTest;
import com.google.gerrit.acceptance.RestResponse;
import com.google.gerrit.acceptance.config.GerritConfig;
import com.google.gerrit.acceptance.testsuite.project.ProjectOperations;
import com.google.gerrit.common.RawInputUtil;
import com.google.gerrit.entities.Permission;
import com.google.gerrit.server.change.AttachmentIndex;
import com.google.gson.JsonParser;
import com.google.inject.Inject;
import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.Before;
import org.junit.Test;

public class AttachmentsIT extends AbstractDaemonTest {
  private static final byte[] PNG =
      new byte[] {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3};
  private static final byte[] PDF = "%PDF-1.7\n".getBytes(UTF_8);

  @Inject private ProjectOperations projectOperations;
  @Inject private AttachmentIndex attachmentIndex;

  @Before
  public void allowAttachmentUploads() {
    projectOperations
        .project(project)
        .forUpdate()
        .add(allow(Permission.UPLOAD_ATTACHMENT).ref("refs/heads/*").group(REGISTERED_USERS))
        .update();
  }

  @Test
  public void disabledByDefault() throws Exception {
    String change = createChange().getChangeId();
    adminRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void uploadRequiresDestinationRefPermission() throws Exception {
    projectOperations
        .project(project)
        .forUpdate()
        .remove(permissionKey(Permission.UPLOAD_ATTACHMENT).ref("refs/heads/*"))
        .update();
    String change = createChange().getChangeId();
    adminRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void uploadAndDeduplicate() throws Exception {
    var created = createChange();
    String change = created.getChangeId();
    String id = upload(change, PNG);
    assertThat(id).hasLength(40);
    assertThat(upload(change, PNG)).isEqualTo(id);
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).contentType())
        .isEqualTo("image/png");
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedType", value = "application/pdf")
  public void acceptsConfiguredMimeType() throws Exception {
    var created = createChange();
    String url = "/changes/" + created.getChangeId() + "/attachments";
    RestResponse response =
        adminRestSession.postRaw(url, RawInputUtil.create(PDF, "application/pdf"));
    response.assertOK();
    String id =
        JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
    assertThat(attachmentIndex.list(project, created.getChange().getId()).get(id).contentType())
        .isEqualTo("application/pdf");
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/png")).assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "application/pdf")).assertBadRequest();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.maxSize", value = "11")
  public void siteMaxSizeAppliesToUploads() throws Exception {
    String url = "/changes/" + createChange().getChangeId() + "/attachments";
    adminRestSession
        .postRaw(url, RawInputUtil.create(Arrays.copyOf(PNG, PNG.length + 1), "image/png"))
        .assertBadRequest();
    adminRestSession.postRaw(url, RawInputUtil.create(PNG, "image/png")).assertOK();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void limitsDistinctAttachmentsPerChange() throws Exception {
    String change = createChange().getChangeId();
    for (int i = 0; i < 20; i++) {
      byte[] image = PNG.clone();
      image[image.length - 1] = (byte) i;
      upload(change, image);
    }
    byte[] extra = PNG.clone();
    extra[extra.length - 1] = 20;
    adminRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(extra, "image/png"))
        .assertBadRequest();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedGroup", value = "Administrators")
  public void groupGateStillAppliesAfterAclGrant() throws Exception {
    String change = createChange().getChangeId();
    assertThat(upload(change, PNG)).isNotEmpty();
    userRestSession
        .postRaw("/changes/" + change + "/attachments", RawInputUtil.create(PNG, "image/png"))
        .assertForbidden();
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
  public void concurrentUploadsKeepBothReservations() throws Exception {
    var created = createChange();
    CyclicBarrier start = new CyclicBarrier(2);
    try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
      Future<Integer> first =
          pool.submit(() -> uploadStatus(created.getChangeId(), (byte) 20, start));
      Future<Integer> second =
          pool.submit(() -> uploadStatus(created.getChangeId(), (byte) 21, start));
      assertThat(first.get()).isEqualTo(200);
      assertThat(second.get()).isEqualTo(200);
    }
    assertThat(attachmentIndex.list(project, created.getChange().getId())).hasSize(2);
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  public void readsUploadedImageAndChecksChangeVisibility() throws Exception {
    String change = createChange().getChangeId();
    String id = upload(change, PNG);
    String url = "/changes/" + change + "/attachments/" + id;
    RestResponse download = adminRestSession.get(url);
    download.assertOK();
    assertThat(download.getHeader("Content-Type")).contains("image/png");
    assertThat(download.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
    ByteBuffer content = download.getRawContent();
    byte[] actual = new byte[content.remaining()];
    content.get(actual);
    assertThat(actual).isEqualTo(PNG);
    gApi.changes().id(change).setPrivate(true, null);
    anonymousRestSession.get(url).assertNotFound();
    adminRestSession.get("/changes/" + change + "/attachments/" + "a".repeat(40)).assertNotFound();
    adminRestSession.get("/changes/" + change + "/attachments/../../meta").assertNotFound();
  }

  @Test
  @GerritConfig(name = "attachments.enabled", value = "true")
  @GerritConfig(name = "attachments.allowedType", value = "application/pdf")
  public void downloadsNonImageRatherThanRenderingInline() throws Exception {
    String change = createChange().getChangeId();
    String url = "/changes/" + change + "/attachments";
    RestResponse response =
        adminRestSession.postRaw(url, RawInputUtil.create(PDF, "application/pdf"));
    response.assertOK();
    String id =
        JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
    RestResponse download = adminRestSession.get(url + "/" + id);
    download.assertOK();
    assertThat(download.getHeader("Content-Type")).contains("application/pdf");
    assertThat(download.getHeader("Content-Disposition")).contains("attachment;");
    assertThat(download.getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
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

  private String upload(String change, byte[] bytes) throws Exception {
    RestResponse response =
        adminRestSession.postRaw(
            "/changes/" + change + "/attachments", RawInputUtil.create(bytes, "image/png"));
    response.assertOK();
    return JsonParser.parseReader(response.getReader()).getAsJsonObject().get("id").getAsString();
  }
}
