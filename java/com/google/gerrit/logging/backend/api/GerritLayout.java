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
 * Backend-neutral log layout: formats a {@link GerritLogRecord} into a string.
 *
 * <p>Gerrit's concrete layouts (plain and JSON, for its dedicated logs) implement this interface
 * and depend only on {@link GerritLogRecord}. The backend-specific base class (a Log4j {@code
 * Layout}) is a thin adapter that converts the backend event into a {@link GerritLogRecord} and
 * delegates here.
 */
public interface GerritLayout {
  /**
   * Formats {@code record} into the string written to the log, including any trailing newline the
   * layout emits.
   */
  String format(GerritLogRecord record);

  /**
   * Returns whether this layout leaves the throwable for the appender to render. Mirrors {@code
   * org.apache.log4j.Layout#ignoresThrowable()}: {@code true} means the layout does not itself
   * render the throwable.
   */
  boolean ignoresThrowable();
}
