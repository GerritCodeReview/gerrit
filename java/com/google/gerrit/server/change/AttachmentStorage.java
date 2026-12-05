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

package com.google.gerrit.server.change;

import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Project;
import com.google.gerrit.extensions.restapi.ResourceNotFoundException;
import java.io.IOException;
import java.util.Optional;

/** Stores change attachments behind a site-wide backend. Reads are authorized by the REST layer. */
public interface AttachmentStorage {
  /**
   * Stores bytes and their content type under a stable Git blob ID. Repeated writes must be safe.
   */
  void write(
      Project.NameKey project, Change.Id changeId, String id, byte[] bytes, String contentType)
      throws IOException;

  /**
   * Reads at most {@code maxSize} bytes. Missing attachments must raise {@code
   * ResourceNotFoundException}.
   */
  byte[] read(Project.NameKey project, Change.Id changeId, String id, int maxSize)
      throws IOException, ResourceNotFoundException;

  /** Removes the attachment if present; repeated removals must be safe. */
  void delete(Project.NameKey project, Change.Id changeId, String id) throws IOException;

  /**
   * A direct download URL, if the backend serves this attachment without Gerrit streaming bytes.
   */
  default Optional<String> directReadUrl(Project.NameKey project, Change.Id changeId, String id)
      throws IOException {
    return Optional.empty();
  }
}
