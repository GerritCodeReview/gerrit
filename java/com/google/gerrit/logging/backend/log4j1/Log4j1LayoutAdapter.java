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

package com.google.gerrit.logging.backend.log4j1;

import com.google.gerrit.logging.backend.api.GerritLayout;
import org.apache.log4j.Layout;
import org.apache.log4j.spi.LoggingEvent;

/**
 * Installs a backend-neutral {@link GerritLayout} as a Log4j 1.x {@link Layout}.
 *
 * <p>This is the adapter that lets Gerrit's neutral layouts be attached to Log4j 1.x appenders: it
 * wraps each incoming {@link LoggingEvent} as a {@link Log4j1LogRecord} and delegates formatting to
 * the wrapped {@link GerritLayout}.
 */
public final class Log4j1LayoutAdapter extends Layout {
  private final GerritLayout layout;

  public Log4j1LayoutAdapter(GerritLayout layout) {
    this.layout = layout;
  }

  @Override
  public String format(LoggingEvent event) {
    return layout.format(new Log4j1LogRecord(event));
  }

  @Override
  public boolean ignoresThrowable() {
    return layout.ignoresThrowable();
  }

  @Override
  public void activateOptions() {}
}
