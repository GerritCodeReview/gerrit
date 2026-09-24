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
import static java.nio.charset.StandardCharsets.UTF_8;

import java.io.File;
import java.nio.file.Files;
import java.util.SortedMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.appender.AbstractAppender;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.apache.logging.log4j.core.config.LoggerConfig;
import org.apache.logging.log4j.core.config.Property;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Guards {@link Log4j2LogLevelController}. {@code setLevel}/{@code listLevels} mutate levels only.
 * {@code reset} is now {@link LoggerContext#reconfigure()}: it re-reads the configuration
 * (restoring baseline levels, dropping runtime overrides), while Gerrit's programmatic logs —
 * registered with {@link Log4j2ProgrammaticLogRegistry} and re-applied by {@link
 * GerritLog4j2ConfigurationFactory} — survive the reconfigure. These tests fail if a reset drops a
 * registered appender or fails to clear a runtime override.
 */
public class Log4j2LogLevelControllerTest {
  private static final String BASELINE_XML =
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
          + "<Configuration>\n"
          + "  <Appenders>\n"
          + "    <Console name=\"stderr\" target=\"SYSTEM_ERR\"/>\n"
          + "  </Appenders>\n"
          + "  <Loggers>\n"
          + "    <Root level=\"info\"><AppenderRef ref=\"stderr\"/></Root>\n"
          + "    <Logger name=\"org.apache.mina\" level=\"warn\"/>\n"
          + "  </Loggers>\n"
          + "</Configuration>\n";

  private static final String SSH_LOGGER = "sshd_log";
  private static final String DELETE_PROJECT_LOGGER =
      "com.googlesource.gerrit.plugins.deleteproject.DeleteLog";

  @Rule public final TemporaryFolder tmp = new TemporaryFolder();

  private final Log4j2LogLevelController controller = new Log4j2LogLevelController();
  private LoggerContext ctx;
  private String savedConfigProperty;

  @Before
  public void setUp() throws Exception {
    savedConfigProperty = System.getProperty("log4j2.configurationFile");
    File xml = tmp.newFile("log4j2.xml");
    Files.write(xml.toPath(), BASELINE_XML.getBytes(UTF_8));
    System.setProperty("log4j2.configurationFile", xml.toURI().toString());
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.setConfigurationFactory(new GerritLog4j2ConfigurationFactory());
    ctx = (LoggerContext) LogManager.getContext(false);
    ctx.setConfigLocation(xml.toURI());
  }

  @After
  public void tearDown() {
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.resetConfigurationFactory();
    if (savedConfigProperty == null) {
      System.clearProperty("log4j2.configurationFile");
    } else {
      System.setProperty("log4j2.configurationFile", savedConfigProperty);
    }
    ctx.reconfigure();
  }

  @Test
  public void setLevelAndResetPreserveAllProgrammaticAppenders() {
    // stand up the programmatic logs as registered contributions (error_log on root, a dedicated
    // log,
    // and a plugin log), exactly as the bootstrap/binder/factory do.
    AtomicInteger rootHits = registerRootLog("error_log");
    AtomicInteger sshHits = registerLoggerLog("sshd_log", SSH_LOGGER);
    AtomicInteger deleteHits = registerLoggerLog("delete_log", DELETE_PROJECT_LOGGER);

    LogManager.getLogger("some.application.logger").info("to-root");
    LogManager.getLogger(DELETE_PROJECT_LOGGER).info("delete a project");
    assertThat(rootHits.get()).isAtLeast(1);
    assertThat(deleteHits.get()).isAtLeast(1);

    // admin runtime level changes on unrelated loggers foo and bar.
    LogManager.getLogger("foo");
    LogManager.getLogger("bar");
    controller.setLevel("foo", "DEBUG");
    controller.setLevel("bar", "WARN");
    assertThat(explicitLevel("foo")).isEqualTo("DEBUG");
    assertThat(explicitLevel("bar")).isEqualTo("WARN");

    controller.reset();

    // every programmatic log survived the reset and still delivers (re-applied by the factory)...
    assertDelivers(rootHits, "some.application.logger");
    assertDelivers(deleteHits, DELETE_PROJECT_LOGGER);
    assertDelivers(sshHits, SSH_LOGGER);
    // ...and foo/bar reverted to their inherited state (runtime overrides dropped by the
    // reconfigure).
    assertThat(explicitLevel("foo")).isEmpty();
    assertThat(explicitLevel("bar")).isEmpty();
  }

  @Test
  public void resetRestoresLibrarySilenceOverriddenAtRuntime() {
    LogManager.getLogger("org.apache.mina");
    controller.setLevel("org.apache.mina", "TRACE");
    assertThat(explicitLevel("org.apache.mina")).isEqualTo("TRACE");

    controller.reset();

    assertThat(explicitLevel("org.apache.mina")).isEqualTo("WARN");
  }

  @Test
  public void resetClearsRuntimeLevelOnAppenderOwningLoggerButKeepsTheAppender() {
    AtomicInteger sshHits = registerLoggerLog("sshd_log", SSH_LOGGER);
    LogManager.getLogger(SSH_LOGGER);
    controller.setLevel(SSH_LOGGER, "DEBUG");
    assertThat(explicitLevel(SSH_LOGGER)).isEqualTo("DEBUG");

    controller.reset();

    // the dedicated appender survives and still delivers...
    assertDelivers(sshHits, SSH_LOGGER);
    // ...but the runtime DEBUG override is cleared: it inherits root's INFO again.
    assertThat(controller.listLevels(SSH_LOGGER).get(SSH_LOGGER)).isEqualTo("INFO");
  }

  @Test
  public void setLevelOnLoggerThatOwnsAnAppenderKeepsThatAppender() {
    // set-level only mutates levels; it must never drop an appender (and never reconfigures).
    registerLoggerLog("sshd_log", SSH_LOGGER);
    LogManager.getLogger(SSH_LOGGER);

    controller.setLevel("sshd_log", "DEBUG");

    assertThat((Appender) ctx.getConfiguration().getAppender("sshd_log")).isNotNull();
    assertThat(explicitLevel(SSH_LOGGER)).isEqualTo("DEBUG");
  }

  @Test
  public void listLevelsReportsEffectiveLevelsAndFilters() {
    LogManager.getLogger("lsleveltest.alpha");
    LogManager.getLogger("lsleveltest.beta");
    controller.setLevel("lsleveltest.alpha", "DEBUG"); // explicit
    // beta has no explicit level -> inherits root INFO

    SortedMap<String, String> levels = controller.listLevels("lsleveltest");
    assertThat(levels).containsEntry("lsleveltest.alpha", "DEBUG");
    assertThat(levels).containsEntry("lsleveltest.beta", "INFO"); // effective, never "UNKNOWN"
    assertThat(levels.get("lsleveltest.beta")).isNotEqualTo("UNKNOWN");

    assertThat(controller.listLevels("lsleveltest.alpha").keySet()).contains("lsleveltest.alpha");
    assertThat(controller.listLevels("lsleveltest.alpha").keySet())
        .doesNotContain("lsleveltest.beta");
  }

  @Test
  public void nullFilterAppliesToEveryLogger() {
    // the bare `ls-level` / `set-level` commands pass a null filter: apply to all live loggers.
    LogManager.getLogger("nullfilter.alpha");
    LogManager.getLogger("nullfilter.beta");

    SortedMap<String, String> all = controller.listLevels(null);
    assertThat(all.keySet()).containsAtLeast("nullfilter.alpha", "nullfilter.beta");

    controller.setLevel(null, "DEBUG");
    assertThat(explicitLevel("nullfilter.alpha")).isEqualTo("DEBUG");
    assertThat(explicitLevel("nullfilter.beta")).isEqualTo("DEBUG");
  }

  @Test
  public void setLevelAcceptsEveryCommandLevelValue() {
    String loggerName = "setleveltest.svc";
    LogManager.getLogger(loggerName);
    for (String value :
        new String[] {"ALL", "TRACE", "DEBUG", "INFO", "WARN", "ERROR", "FATAL", "OFF"}) {
      controller.setLevel(loggerName, value);
      assertThat(explicitLevel(loggerName)).isEqualTo(value);
    }
  }

  @Test
  public void setLevelWithUnrecognizedValueFallsBackToInfo() {
    String loggerName = "setleveltest.bogus";
    LogManager.getLogger(loggerName);
    // Level.toLevel(name, INFO) coerces an unknown level name to INFO rather than throwing or
    // silencing the logger (which a fallback of OFF would do).
    controller.setLevel(loggerName, "NOT_A_LEVEL");
    assertThat(explicitLevel(loggerName)).isEqualTo("INFO");
  }

  // --- helpers ---

  private AtomicInteger registerRootLog(String name) {
    AtomicInteger hits = new AtomicInteger();
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            name,
            cfg -> {
              CountingAppender appender = new CountingAppender(name, hits);
              appender.start();
              cfg.addAppender(appender);
              cfg.getRootLogger().addAppender(appender, null, null);
            });
    return hits;
  }

  private AtomicInteger registerLoggerLog(String key, String loggerName) {
    AtomicInteger hits = new AtomicInteger();
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            key,
            cfg -> {
              CountingAppender appender = new CountingAppender(key, hits);
              appender.start();
              cfg.addAppender(appender);
              LoggerConfig lc = cfg.getLoggerConfig(loggerName);
              if (!lc.getName().equals(loggerName)) {
                lc = new LoggerConfig(loggerName, null, false);
                cfg.addLogger(loggerName, lc);
              }
              lc.addAppender(appender, null, null);
              lc.setAdditive(false);
            });
    return hits;
  }

  private void assertDelivers(AtomicInteger counter, String loggerName) {
    int before = counter.get();
    LogManager.getLogger(loggerName).error("after reset");
    assertThat(counter.get()).isGreaterThan(before);
  }

  /** Level explicitly set on a logger's own config, or "" if it inherits from an ancestor. */
  private String explicitLevel(String loggerName) {
    LoggerConfig lc = ctx.getConfiguration().getLoggerConfig(loggerName);
    if (lc.getName().equals(loggerName) && lc.getLevel() != null) {
      return lc.getLevel().name();
    }
    return "";
  }

  private static final class CountingAppender extends AbstractAppender {
    private final AtomicInteger counter;

    CountingAppender(String name, AtomicInteger counter) {
      super(name, null, null, false, Property.EMPTY_ARRAY);
      this.counter = counter;
    }

    @Override
    public void append(LogEvent event) {
      counter.incrementAndGet();
    }
  }
}
