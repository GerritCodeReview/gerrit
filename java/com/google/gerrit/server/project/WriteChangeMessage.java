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

package com.google.gerrit.server.project;

import com.google.common.flogger.FluentLogger;
import com.google.gerrit.common.Nullable;
import com.google.gerrit.entities.Project;
import com.google.gerrit.server.git.GitRepositoryManager;
import com.google.inject.Inject;
import com.google.inject.Singleton;
import java.io.IOException;
import org.eclipse.jgit.errors.ConfigInvalidException;
import org.eclipse.jgit.lib.Repository;

/**
 * Resolves the message shown when {@code change.requireWriteChange} refuses a write.
 *
 * <p>The message is read fresh from {@code project.config} at refusal time, walking the project and
 * its parents up to All-Projects. The first non-blank value wins, a blank value inherits, and the
 * caller's own message is used when no project in the chain sets one. Refusals are rare, so the
 * per-refusal read is not cached. Caching the value on {@link
 * com.google.gerrit.entities.CachedProjectConfig} is the alternative, trading the read for a cache
 * proto field whose freshness is keyed by config revision.
 */
@Singleton
public class WriteChangeMessage {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  private final GitRepositoryManager repoManager;
  private final ProjectConfig.Factory projectConfigFactory;

  @Inject
  WriteChangeMessage(GitRepositoryManager repoManager, ProjectConfig.Factory projectConfigFactory) {
    this.repoManager = repoManager;
    this.projectConfigFactory = projectConfigFactory;
  }

  /**
   * Returns the configured denial message for {@code state}, or {@code fallback} when neither the
   * project nor its parents set one. Resolve this only after a Write Change check has already
   * failed, so unrelated failures keep their own error.
   */
  public String denied(ProjectState state, String fallback) {
    for (ProjectState s : state.tree()) {
      String message = read(s.getNameKey());
      if (message != null && !message.isBlank()) {
        return message;
      }
    }
    return fallback;
  }

  @Nullable
  private String read(Project.NameKey project) {
    ProjectConfig config = projectConfigFactory.create(project);
    try (Repository repo = repoManager.openRepository(project)) {
      config.load(repo);
      return config.getRequireWriteChangeMessage();
    } catch (IOException | ConfigInvalidException e) {
      logger.atWarning().withCause(e).log(
          "Failed to read %s for the Write Change denial message", project);
      return null;
    }
  }
}
