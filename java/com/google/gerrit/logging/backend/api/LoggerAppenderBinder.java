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

/**
 * Binds a named logger to a dedicated file appender.
 *
 * <p>This seam covers the "attach an appender to a specific logger" pattern used by plugin logs
 * (which attach to a plugin's logger). It hides backend-specific logger manipulation ({@code
 * LogManager.getLogger(name).addAppender(...)} / {@code setAdditivity} on Log4j 1.x vs. {@code
 * Configurator}/{@code LoggerConfig} on Log4j2).
 */
public interface LoggerAppenderBinder {
  /**
   * Adds a file appender per {@code config} to {@code loggerName} only if the logger does not
   * already have an appender with the same name, and marks the logger non-additive. Reload-safe:
   * repeated calls do not stack appenders. Used by plugin logs.
   */
  LogAppenderHandle addIfAbsent(String loggerName, LogAppenderConfig config);

  /** Removes all appenders from the named logger. */
  void detach(String loggerName);
}
