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
 * Creates backend file appenders from a neutral {@link LogAppenderConfig}.
 *
 * <p>This hides the largest backend difference: constructing rolling/async file appenders and their
 * error handling (Log4j 1.x {@code DailyRollingFileAppender} + {@code AsyncAppender} vs. the Log4j2
 * builder API wired through a {@code LoggerContext}). Gerrit's dedicated logs ({@code error_log},
 * {@code sshd_log}, {@code httpd_log}, {@code gc_log}, and plugin logs) obtain appenders here.
 */
public interface LogFileAppenderFactory {
  /** Creates an async file appender per {@code config} and returns a handle to it. */
  LogAppenderHandle create(LogAppenderConfig config);

  /**
   * Wraps an appender already configured by the operator (in an external logging configuration)
   * under {@code config.name()} in an async handle. If no such appender exists, returns an empty
   * async handle (and logs a warning), matching the legacy behavior when logging is externally
   * configured. Used for dedicated logs when an external logging configuration is present.
   */
  LogAppenderHandle reuseExisting(LogAppenderConfig config);
}
