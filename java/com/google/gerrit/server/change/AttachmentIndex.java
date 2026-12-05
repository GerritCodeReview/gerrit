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

import com.google.gerrit.common.Nullable;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Project;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.extensions.restapi.BadRequestException;
import com.google.gerrit.server.git.GitRepositoryManager;
import com.google.gerrit.server.update.context.RefUpdateContext;
import com.google.gerrit.server.update.context.RefUpdateContext.RefUpdateType;
import com.google.inject.Inject;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Map;
import java.util.TreeMap;
import org.eclipse.jgit.lib.Constants;
import org.eclipse.jgit.lib.FileMode;
import org.eclipse.jgit.lib.ObjectId;
import org.eclipse.jgit.lib.ObjectInserter;
import org.eclipse.jgit.lib.Ref;
import org.eclipse.jgit.lib.RefUpdate;
import org.eclipse.jgit.lib.Repository;
import org.eclipse.jgit.lib.TreeFormatter;
import org.eclipse.jgit.treewalk.TreeWalk;

/** Per-change attachment reservations shared across Gerrit writers. */
public class AttachmentIndex {
  public enum State {
    PENDING,
    READY
  }

  public record Entry(State state, long modifiedAt, @Nullable String contentType) {}

  private final GitRepositoryManager gitManager;
  private final Clock clock;

  @Inject
  AttachmentIndex(GitRepositoryManager gitManager) {
    this(gitManager, Clock.systemUTC());
  }

  AttachmentIndex(GitRepositoryManager gitManager, Clock clock) {
    this.gitManager = gitManager;
    this.clock = clock;
  }

  private static String refName(Change.Id changeId) {
    return RefNames.refsAttachmentsPrefix(changeId) + "quota";
  }

  public Map<String, Entry> list(Project.NameKey project, Change.Id changeId) throws IOException {
    try (Repository repo = gitManager.openRepository(project)) {
      return load(repo, repo.exactRef(refName(changeId)), changeId);
    }
  }

  public void reserve(
      Project.NameKey project,
      Change.Id changeId,
      String id,
      int maxAttachments,
      String contentType)
      throws IOException, BadRequestException {
    try (Repository repo = gitManager.openRepository(project)) {
      for (int attempt = 0; attempt < 20; attempt++) {
        Ref oldRef = repo.exactRef(refName(changeId));
        Map<String, Entry> entries = load(repo, oldRef, changeId);
        Entry current = entries.get(id);
        if (current != null) {
          if (current.contentType() != null && !current.contentType().equals(contentType)) {
            throw new BadRequestException(
                "Attachment already exists with a different content type");
          }
          if (current.state() == State.READY) return;
          entries.put(id, new Entry(State.PENDING, clock.millis(), current.contentType()));
          if (save(repo, refName(changeId), oldRef, entries)) return;
          continue;
        }
        if (entries.size() >= maxAttachments) {
          throw new BadRequestException("Too many attachments on this change");
        }
        entries.put(id, new Entry(State.PENDING, clock.millis(), contentType));
        if (save(repo, refName(changeId), oldRef, entries)) return;
      }
      throw new IOException("Concurrent attachment uploads prevented this upload");
    }
  }

  public void ready(Project.NameKey project, Change.Id changeId, String id) throws IOException {
    try (Repository repo = gitManager.openRepository(project)) {
      for (int attempt = 0; attempt < 20; attempt++) {
        Ref oldRef = repo.exactRef(refName(changeId));
        Map<String, Entry> entries = load(repo, oldRef, changeId);
        Entry current = entries.get(id);
        if (current == null) throw new IOException("Attachment reservation not found");
        if (current.state() == State.READY) return;
        entries.put(id, new Entry(State.READY, clock.millis(), current.contentType()));
        if (save(repo, refName(changeId), oldRef, entries)) return;
      }
      throw new IOException("Concurrent attachment uploads prevented this upload");
    }
  }

  private Map<String, Entry> load(Repository repo, Ref ref, Change.Id changeId) throws IOException {
    Map<String, Entry> entries = new TreeMap<>();
    if (ref == null) {
      Ref old = repo.exactRef(RefNames.refsAttachmentsPrefix(changeId) + "meta");
      if (old != null) {
        try (TreeWalk walk = new TreeWalk(repo)) {
          walk.addTree(old.getObjectId());
          while (walk.next()) {
            entries.put(walk.getPathString(), new Entry(State.READY, clock.millis(), null));
          }
        }
      }
      return entries;
    }
    try (TreeWalk walk = new TreeWalk(repo)) {
      walk.addTree(ref.getObjectId());
      while (walk.next()) {
        String data =
            new String(repo.open(walk.getObjectId(0)).getBytes(8192), StandardCharsets.UTF_8);
        int separator = data.indexOf('\n');
        String[] parts = (separator < 0 ? data : data.substring(0, separator)).split(":", 3);
        if (parts.length < 2) throw new IOException("Invalid attachment index entry");
        try {
          entries.put(
              walk.getPathString(),
              new Entry(
                  State.valueOf(parts[0]),
                  Long.parseLong(parts[1]),
                  parts.length == 3 ? parts[2] : null));
        } catch (IllegalArgumentException e) {
          throw new IOException("Invalid attachment index entry", e);
        }
      }
    }
    return entries;
  }

  private static boolean save(Repository repo, String name, Ref oldRef, Map<String, Entry> entries)
      throws IOException {
    try (ObjectInserter inserter = repo.newObjectInserter()) {
      TreeFormatter tree = new TreeFormatter();
      for (Map.Entry<String, Entry> entry : entries.entrySet()) {
        Entry value = entry.getValue();
        ObjectId blob =
            inserter.insert(
                Constants.OBJ_BLOB,
                (value.state()
                        + ":"
                        + value.modifiedAt()
                        + (value.contentType() == null ? "" : ":" + value.contentType()))
                    .getBytes(StandardCharsets.UTF_8));
        tree.append(entry.getKey(), FileMode.REGULAR_FILE, blob);
      }
      ObjectId newTree = inserter.insert(tree);
      inserter.flush();
      RefUpdate update = repo.updateRef(name);
      update.setExpectedOldObjectId(oldRef == null ? ObjectId.zeroId() : oldRef.getObjectId());
      update.setNewObjectId(newTree);
      RefUpdate.Result result;
      try (RefUpdateContext ctx = RefUpdateContext.open(RefUpdateType.CHANGE_MODIFICATION)) {
        result = update.forceUpdate();
      }
      if (result == RefUpdate.Result.NEW
          || result == RefUpdate.Result.FORCED
          || result == RefUpdate.Result.NO_CHANGE) return true;
      if (result == RefUpdate.Result.LOCK_FAILURE || result == RefUpdate.Result.REJECTED)
        return false;
      throw new IOException("Cannot update attachment index: " + result);
    }
  }
}
