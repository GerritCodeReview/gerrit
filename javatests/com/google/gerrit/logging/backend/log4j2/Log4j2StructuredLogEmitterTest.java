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

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.appender.AbstractAppender;
import org.apache.logging.log4j.core.config.AbstractConfiguration;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.LoggerConfig;
import org.apache.logging.log4j.core.config.Property;
import org.junit.After;
import org.junit.Test;

/**
 * Guards {@link Log4j2StructuredLogEmitter}, in particular the named-logger emit path added to fix
 * the delete-project audit-log bug: a per-injector {@code DeleteLog} could hold an empty handle, so
 * entries emitted through it silently vanished. The fix emits to a named logger's appenders looked
 * up from the live configuration, so it must deliver the event (with its structured fields) to the
 * dedicated appender WITHOUT the logger having been instantiated and WITHOUT a handle.
 */
public class Log4j2StructuredLogEmitterTest {
  private static final String DELETE_LOGGER =
      "com.googlesource.gerrit.plugins.deleteproject.DeleteLog";
  private static final String CAP = "delete_log.cap";
  private static final String ROOT_CAP = "root.cap";

  private final Log4j2StructuredLogEmitter emitter = new Log4j2StructuredLogEmitter();

  @After
  public void tearDown() {
    AbstractConfiguration cfg = (AbstractConfiguration) config();
    cfg.removeAppender(CAP);
    cfg.removeAppender(ROOT_CAP);
    if (cfg.getLoggers().containsKey(DELETE_LOGGER)) {
      cfg.removeLogger(DELETE_LOGGER);
    }
    context().updateLoggers();
  }

  private static StructuredLogEntry entry() {
    return StructuredLogEntry.builder()
        .setLoggerName(DELETE_LOGGER)
        .setLevel("INFO")
        .setMessage("deleted project foo")
        .setThreadName("SSH git")
        .setTimeMillis(1_700_000_000_000L)
        .putField("project", "foo")
        .putField("account", "1000000")
        .build();
  }

  @Test
  public void emitToNamedLoggerReachesDedicatedAppenderWithFields() {
    CapturingAppender cap = new CapturingAppender(CAP);
    attachToLogger(DELETE_LOGGER, cap);
    // Deliberately do NOT instantiate LogManager.getLogger(DELETE_LOGGER) and do NOT use a handle:
    // this is exactly the delete-project scenario the named-logger emit path fixes.

    emitter.emit(DELETE_LOGGER, entry());

    LogEvent e = cap.last;
    assertThat(e).isNotNull();
    assertThat(e.getLevel()).isEqualTo(Level.INFO);
    assertThat(e.getMessage().getFormattedMessage()).isEqualTo("deleted project foo");
    assertThat(e.getLoggerName()).isEqualTo(DELETE_LOGGER);
    assertThat(e.getContextData().<String>getValue("project")).isEqualTo("foo");
    assertThat(e.getContextData().<String>getValue("account")).isEqualTo("1000000");
  }

  @Test
  public void emitToHandleAppendsEventWithFields() {
    CapturingAppender cap = new CapturingAppender(CAP);
    cap.start();
    config().addAppender(cap); // register so the handle resolves it by name from the live config
    // handle-based emit (the SSH/HTTP request-log path): the handle resolves its appender by name.
    Log4j2LogAppenderHandle handle = new Log4j2LogAppenderHandle(CAP, () -> {});

    emitter.emit(handle, entry());

    LogEvent e = cap.last;
    assertThat(e).isNotNull();
    assertThat(e.getMessage().getFormattedMessage()).isEqualTo("deleted project foo");
    assertThat(e.getContextData().<String>getValue("project")).isEqualTo("foo");
  }

  @Test
  public void emitToUnconfiguredLoggerFallsBackToAncestorAppenders() {
    // Documents the contract: a name with no dedicated LoggerConfig resolves to the nearest
    // ancestor
    // (root here), so the entry is not silently dropped as long as an ancestor has an appender.
    // This
    // is also why a dedicated log MUST be routed to its own logger (otherwise it leaks to
    // error_log).
    CapturingAppender rootCap = new CapturingAppender(ROOT_CAP);
    attachToRoot(rootCap);

    emitter.emit("no.dedicated.config.logger", entry());

    assertThat(rootCap.last).isNotNull();
  }

  // --- helpers ---

  private static Configuration config() {
    return context().getConfiguration();
  }

  private static LoggerContext context() {
    return (LoggerContext) LogManager.getContext(false);
  }

  private void attachToLogger(String loggerName, Appender app) {
    app.start();
    Configuration cfg = config();
    cfg.addAppender(app);
    LoggerConfig lc = cfg.getLoggerConfig(loggerName);
    if (!lc.getName().equals(loggerName)) {
      lc = new LoggerConfig(loggerName, null, false);
      cfg.addLogger(loggerName, lc);
    }
    lc.addAppender(app, null, null);
    context().updateLoggers();
  }

  private void attachToRoot(Appender app) {
    app.start();
    Configuration cfg = config();
    cfg.addAppender(app);
    cfg.getRootLogger().addAppender(app, null, null);
    context().updateLoggers();
  }

  private static final class CapturingAppender extends AbstractAppender {
    private volatile LogEvent last;

    CapturingAppender(String name) {
      super(name, null, null, false, Property.EMPTY_ARRAY);
    }

    @Override
    public void append(LogEvent event) {
      last = event.toImmutable();
    }
  }
}
