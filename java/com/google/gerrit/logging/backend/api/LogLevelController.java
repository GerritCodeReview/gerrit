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

package com.google.gerrit.logging.backend.api;

import java.util.SortedMap;

/**
 * Inspects and mutates the log levels of the backend's live loggers.
 *
 * <p>This seam backs the {@code set-level} / {@code ls-level} SSH commands. It hides the backend's
 * logger registry and level model: Log4j 1.x enumerates {@code LogManager.getCurrentLoggers()} and
 * calls {@code setLevel(Level)}; Log4j2 walks the {@code LoggerContext} configuration instead.
 */
public interface LogLevelController {
  /**
   * Returns the effective level of every live logger, keyed by logger name in natural order. When
   * {@code nameFilter} is non-null, only loggers whose name contains it are returned.
   */
  SortedMap<String, String> listLevels(String nameFilter);

  /**
   * Sets {@code level} (a level name such as {@code "DEBUG"}) on every live logger, or only those
   * whose name contains {@code nameFilter} when it is non-null.
   */
  void setLevel(String nameFilter, String level);

  /**
   * Clears the runtime level of every live logger and re-applies the backend's on-disk log
   * configuration, undoing prior {@link #setLevel} calls.
   */
  void reset();
}
