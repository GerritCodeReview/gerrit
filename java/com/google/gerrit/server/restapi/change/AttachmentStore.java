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

package com.google.gerrit.server.restapi.change;

import com.google.common.net.MediaType;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.extensions.restapi.BadRequestException;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import com.google.gerrit.server.change.AttachmentIndex;
import com.google.gerrit.server.change.AttachmentIndex.Entry;
import com.google.gerrit.server.change.AttachmentIndex.State;
import com.google.gerrit.server.change.AttachmentStorage;
import com.google.gerrit.server.change.ChangeResource;
import com.google.gerrit.server.config.GerritServerConfig;
import com.google.inject.Inject;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.eclipse.jgit.lib.Config;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.ObjectInserter;

public class AttachmentStore {
  public static final int DEFAULT_MAX_SIZE = 5 * 1024 * 1024;
  static final int MAX_ATTACHMENTS_PER_CHANGE = 20;

  record UploadedAttachment(String id, @Nullable String directUrl) {}

  record Download(byte[] bytes, String contentType) {}

  private static final Set<String> DEFAULT_TYPES =
      Set.of("image/png", "image/jpeg", "image/gif", "image/webp");

  private final DynamicItem<AttachmentStorage> storage;
  private final AttachmentIndex index;
  private final int maxSize;
  private final boolean insertDirectUrls;
  private final Set<String> allowedTypes;

  @Inject
  AttachmentStore(
      DynamicItem<AttachmentStorage> storage,
      AttachmentIndex index,
      @GerritServerConfig Config config) {
    this.storage = storage;
    this.index = index;
    this.maxSize = maxSize(config);
    this.insertDirectUrls = config.getBoolean("attachments", "insertDirectUrls", false);
    String[] configured = config.getStringList("attachments", null, "allowedType");
    this.allowedTypes = configured.length == 0 ? DEFAULT_TYPES : Set.copyOf(List.of(configured));
    for (String type : allowedTypes) {
      if (!type.matches("[a-z0-9!#$&^_.+-]+/[a-z0-9!#$&^_.+-]+")) {
        throw new IllegalArgumentException("Invalid attachments.allowedType: " + type);
      }
    }
  }

  public static int maxSize(Config config) {
    int size = config.getInt("attachments", "maxSize", DEFAULT_MAX_SIZE);
    if (size <= 0 || size == Integer.MAX_VALUE) {
      throw new IllegalArgumentException("attachments.maxSize must be between 1 and 2147483646");
    }
    return size;
  }

  int getMaxSize() {
    return maxSize;
  }

  UploadedAttachment upload(ChangeResource change, byte[] bytes, String declaredType)
      throws IOException, BadRequestException {
    String contentType;
    try {
      contentType = MediaType.parse(declaredType).withoutParameters().toString();
    } catch (IllegalArgumentException e) {
      throw new BadRequestException("Invalid attachment Content-Type", e);
    }
    if (!allowedTypes.contains(contentType)) {
      throw new BadRequestException("Attachment content type is not allowed: " + contentType);
    }
    String detectedImageType = imageType(bytes);
    if (!matchesImageSignature(contentType, detectedImageType)) {
      throw new BadRequestException("Image bytes do not match the declared content type");
    }
    String id;
    try (ObjectInserter formatter = new ObjectInserter.Formatter()) {
      id = formatter.idFor(Constants.OBJ_BLOB, bytes).name();
    }
    AttachmentStorage backend = storage.get();
    String directUrl =
        insertDirectUrls && detectedImageType != null
            ? backend.directReadUrl(change.getProject(), change.getId(), id).orElse(null)
            : null;
    index.reserve(
        change.getProject(),
        change.getId(),
        id,
        MAX_ATTACHMENTS_PER_CHANGE,
        contentType,
        directUrl);
    backend.write(change.getProject(), change.getId(), id, bytes, contentType);
    index.ready(change.getProject(), change.getId(), id);
    String storedUrl = index.list(change.getProject(), change.getId()).get(id).directUrl();
    return new UploadedAttachment(
        id, directUrl != null && directUrl.equals(storedUrl) ? directUrl : null);
  }

  Optional<String> directReadUrl(ChangeResource change, String id)
      throws IOException, ResourceNotFoundException {
    Entry entry = index.list(change.getProject(), change.getId()).get(id);
    if (!readable(entry)) {
      throw new ResourceNotFoundException("Attachment not found");
    }
    if (entry.contentType() != null && !DEFAULT_TYPES.contains(entry.contentType())) {
      return Optional.empty();
    }
    return storage.get().directReadUrl(change.getProject(), change.getId(), id);
  }

  Download read(ChangeResource change, String id) throws IOException, ResourceNotFoundException {
    Entry entry = index.list(change.getProject(), change.getId()).get(id);
    if (!readable(entry)) {
      throw new ResourceNotFoundException("Attachment not found");
    }
    byte[] bytes = storage.get().read(change.getProject(), change.getId(), id, maxSize);
    if (bytes.length > maxSize) {
      throw new ResourceNotFoundException("Attachment not found");
    }
    String imageType = imageType(bytes);
    String contentType = entry.contentType();
    if (contentType == null) contentType = imageType;
    if (contentType == null || !matchesImageSignature(contentType, imageType)) {
      throw new ResourceNotFoundException("Attachment not found");
    }
    return new Download(bytes, contentType);
  }

  private static boolean matchesImageSignature(String contentType, @Nullable String detectedType) {
    return detectedType == null
        ? !DEFAULT_TYPES.contains(contentType)
        : detectedType.equals(contentType);
  }

  private static boolean readable(@Nullable Entry entry) {
    return entry != null && (entry.state() == State.READY || entry.state() == State.PINNED);
  }

  static @Nullable String imageType(byte[] bytes) {
    if (bytes.length >= 8
        && Arrays.equals(
            Arrays.copyOf(bytes, 8),
            new byte[] {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a})) {
      return "image/png";
    }
    if (bytes.length >= 3
        && (bytes[0] & 0xff) == 0xff
        && (bytes[1] & 0xff) == 0xd8
        && (bytes[2] & 0xff) == 0xff) {
      return "image/jpeg";
    }
    if (bytes.length >= 6
        && (new String(bytes, 0, 6, StandardCharsets.US_ASCII).equals("GIF87a")
            || new String(bytes, 0, 6, StandardCharsets.US_ASCII).equals("GIF89a"))) {
      return "image/gif";
    }
    if (bytes.length >= 12
        && new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
        && new String(bytes, 8, 4, StandardCharsets.US_ASCII).equals("WEBP")) {
      return "image/webp";
    }
    return null;
  }
}
