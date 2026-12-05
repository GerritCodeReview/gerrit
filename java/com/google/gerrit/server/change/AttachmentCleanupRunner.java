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

import com.google.common.annotations.VisibleForTesting;
import com.google.common.flogger.FluentLogger;
import com.google.gerrit.entities.Change;
import com.google.gerrit.entities.Project;
import com.google.gerrit.entities.RefNames;
import com.google.gerrit.exceptions.StorageException;
import com.google.gerrit.extensions.events.LifecycleListener;
import com.google.gerrit.extensions.registration.DynamicItem;
import com.google.gerrit.lifecycle.LifecycleModule;
import com.google.gerrit.server.DraftCommentsReader;
import com.google.gerrit.server.config.GerritServerConfig;
import com.google.gerrit.server.config.ScheduleConfig;
import com.google.gerrit.server.git.GitRepositoryManager;
import com.google.gerrit.server.git.WorkQueue;
import com.google.gerrit.server.notedb.ChangeNotes;
import com.google.gerrit.server.project.CoreLockKeys;
import com.google.gerrit.server.project.LockManager;
import com.google.gerrit.server.project.ProjectCache;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.locks.Lock;
import org.eclipse.jgit.lib.Config;
import org.eclipse.jgit.lib.Ref;
import org.eclipse.jgit.lib.Repository;

@Singleton
public class AttachmentCleanupRunner implements Runnable {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();
  private static final Duration RETENTION = Duration.ofDays(30);

  public static class Module extends LifecycleModule {
    @Override
    protected void configure() {
      listener().to(Lifecycle.class);
    }
  }

  static class Lifecycle implements LifecycleListener {
    private final WorkQueue queue;
    private final AttachmentCleanupRunner runner;
    private final Config config;
    private ScheduledFuture<?> task;

    @Inject
    Lifecycle(WorkQueue queue, AttachmentCleanupRunner runner, @GerritServerConfig Config config) {
      this.queue = queue;
      this.runner = runner;
      this.config = config;
    }

    @Override
    public void start() {
      if (!config.getBoolean("attachments", "enabled", false)) return;
      Config schedule = new Config(config);
      if (config.getString("attachmentsCleanup", null, "interval") == null) {
        schedule.setString("attachmentsCleanup", null, "interval", "1 day");
      }
      if (config.getString("attachmentsCleanup", null, "startTime") == null) {
        schedule.setString("attachmentsCleanup", null, "startTime", "02:00");
      }
      ScheduleConfig.createSchedule(schedule, "attachmentsCleanup")
          .ifPresent(
              s ->
                  task =
                      queue
                          .getDefaultQueue()
                          .scheduleAtFixedRate(
                              runner, s.initialDelay(), s.interval(), TimeUnit.MILLISECONDS));
    }

    @Override
    public void stop() {
      if (task != null) task.cancel(false);
    }
  }

  private final GitRepositoryManager gitManager;
  private final ProjectCache projects;
  private final ChangeNotes.Factory notesFactory;
  private final DraftCommentsReader drafts;
  private final DynamicItem<AttachmentStorage> storage;
  private final DynamicItem<LockManager> lockManager;
  private final AttachmentIndex index;

  @Inject
  AttachmentCleanupRunner(
      GitRepositoryManager gitManager,
      ProjectCache projects,
      ChangeNotes.Factory notesFactory,
      DraftCommentsReader drafts,
      DynamicItem<AttachmentStorage> storage,
      DynamicItem<LockManager> lockManager,
      AttachmentIndex index) {
    this.gitManager = gitManager;
    this.projects = projects;
    this.notesFactory = notesFactory;
    this.drafts = drafts;
    this.storage = storage;
    this.lockManager = lockManager;
    this.index = index;
  }

  @Override
  public void run() {
    Lock lock = lockManager.get().getLock(CoreLockKeys.ATTACHMENT_CLEANUP);
    if (!lock.tryLock()) return;
    try {
      for (Project.NameKey project : projects.all()) {
        try (Repository repo = gitManager.openRepository(project)) {
          for (Ref ref : repo.getRefDatabase().getRefsByPrefix(RefNames.REFS_ATTACHMENTS)) {
            String name = ref.getName();
            boolean legacy = name.endsWith("/meta");
            if (!legacy && !name.endsWith("/quota")) continue;
            int end = name.length() - (legacy ? "/meta" : "/quota").length();
            int start = name.lastIndexOf('/', end - 1) + 1;
            try {
              Change.Id changeId = Change.id(Integer.parseInt(name.substring(start, end)));
              if (legacy) index.migrate(project, changeId);
              cleanup(project, changeId);
            } catch (NumberFormatException | IOException | StorageException e) {
              logger.atWarning().withCause(e).log("Attachment cleanup failed for %s", name);
            }
          }
        } catch (IOException | StorageException e) {
          logger.atWarning().withCause(e).log("Attachment cleanup failed for %s", project);
        }
      }
    } finally {
      lock.unlock();
    }
  }

  public void cleanup(Project.NameKey project, Change.Id changeId) throws IOException {
    cleanup(project, changeId, Instant.now());
  }

  @VisibleForTesting
  public void cleanup(Project.NameKey project, Change.Id changeId, Instant now) throws IOException {
    Map<String, AttachmentIndex.Entry> entries = index.list(project, changeId);
    if (entries.isEmpty()) return;
    ChangeNotes notes = notesFactory.create(project, changeId);
    long olderThan = now.minus(RETENTION).toEpochMilli();
    for (Map.Entry<String, AttachmentIndex.Entry> image : entries.entrySet()) {
      String id = image.getKey();
      AttachmentIndex.Entry entry = image.getValue();
      if (entry.state() == AttachmentIndex.State.DELETING) {
        delete(project, changeId, id);
        continue;
      }
      if (entry.modifiedAt() >= olderThan) continue;
      if (notes.getChangeMessages().stream()
              .anyMatch(m -> references(m.getMessage(), changeId, id, entry))
          || notes.getHumanComments().values().stream()
              .anyMatch(c -> references(c.message, changeId, id, entry))) {
        if (entry.state() != AttachmentIndex.State.PINNED) index.pin(project, changeId, id);
        continue;
      }
      if (drafts.getDraftsByChangeForAllAuthors(notes).stream()
          .anyMatch(c -> references(c.message, changeId, id, entry))) {
        if (entry.state() == AttachmentIndex.State.READY) index.refresh(project, changeId, id);
        continue;
      }
      if (index.claimExpired(project, changeId, id, olderThan, entry)) {
        delete(project, changeId, id);
      }
    }
  }

  private void delete(Project.NameKey project, Change.Id changeId, String id) throws IOException {
    storage.get().delete(project, changeId, id);
    index.removed(project, changeId, id);
  }

  private static boolean references(
      String text, Change.Id changeId, String id, AttachmentIndex.Entry entry) {
    return text != null
        && (text.contains("/changes/" + changeId.get() + "/attachments/" + id)
            || (entry.directUrl() != null && text.contains(entry.directUrl())));
  }
}
