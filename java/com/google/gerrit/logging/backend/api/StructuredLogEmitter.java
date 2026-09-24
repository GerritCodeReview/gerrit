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
 * Emits a {@link StructuredLogEntry} to a backend appender.
 *
 * <p>This seam hides how structured fields are attached to the backend event and appended.
 * Producers stay backend-neutral by building a {@link StructuredLogEntry} and emitting it here.
 */
public interface StructuredLogEmitter {
  /** Converts {@code entry} to a backend event and appends it to {@code target}. */
  void emit(LogAppenderHandle target, StructuredLogEntry entry);

  /**
   * Converts {@code entry} to a backend event and dispatches it to the appenders of the logger
   * named {@code loggerName}. Used by plugin logs whose appenders are attached to a named (static)
   * logger via {@link LoggerAppenderBinder#addIfAbsent}, so emission works regardless of which
   * injector holds the producer.
   *
   * <p>Plugin-facing API: the bundled {@code delete-project} plugin's {@code DeleteLog} emits its
   * structured {@code delete_log} through this overload. It has no gerrit-core caller, so do not
   * remove it as "unused".
   */
  void emit(String loggerName, StructuredLogEntry entry);
}
