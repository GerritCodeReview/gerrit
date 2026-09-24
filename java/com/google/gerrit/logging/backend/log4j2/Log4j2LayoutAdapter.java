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

package com.google.gerrit.logging.backend.log4j2;

import com.google.gerrit.logging.backend.api.GerritLayout;
import java.nio.charset.StandardCharsets;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.layout.AbstractStringLayout;

/**
 * Installs a backend-neutral {@link GerritLayout} as a Log4j 2.x layout.
 *
 * <p>The Log4j2 counterpart of {@code Log4j1LayoutAdapter}: it wraps each {@link LogEvent} as a
 * {@link Log4j2LogRecord} and delegates formatting to the neutral layout.
 *
 * <p>Unlike Log4j 1.x — where the appender renders the throwable for layouts that {@link
 * GerritLayout#ignoresThrowable() ignore} it — Log4j2 has no appender-level throwable handling, so
 * this adapter appends the stack trace itself for those layouts, preserving the behavior of the
 * dedicated text logs.
 */
public final class Log4j2LayoutAdapter extends AbstractStringLayout {
  private final GerritLayout layout;

  public Log4j2LayoutAdapter(GerritLayout layout) {
    super(StandardCharsets.UTF_8);
    this.layout = layout;
  }

  @Override
  public String toSerializable(LogEvent event) {
    String formatted = layout.format(new Log4j2LogRecord(event));
    if (layout.ignoresThrowable()) {
      Throwable thrown = event.getThrown();
      if (thrown != null) {
        formatted = formatted + Log4j2StackTraces.render(thrown);
      }
    }
    return formatted;
  }
}
