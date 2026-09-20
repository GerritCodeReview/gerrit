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
import java.util.concurrent.atomic.AtomicInteger;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.appender.AbstractAppender;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.apache.logging.log4j.core.config.Configurator;
import org.apache.logging.log4j.core.config.LoggerConfig;
import org.apache.logging.log4j.core.config.Property;
import org.apache.logging.log4j.core.config.Reconfigurable;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Proves the {@link GerritLog4j2ConfigurationFactory} + {@link Log4j2ProgrammaticLogRegistry}
 * idiom: a registered programmatic appender survives a wholesale {@code reconfigure()} (SSH {@code
 * reset} / {@code monitorInterval} / remote reload), and a runtime level override is wiped by the
 * reconfigure.
 */
public class Log4j2ConfigurationFactoryTest {
  private static final String XML =
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
          + "<Configuration>\n"
          + "  <Appenders><Console name=\"stderr\" target=\"SYSTEM_ERR\"/></Appenders>\n"
          + "  <Loggers>\n"
          + "    <Root level=\"info\"><AppenderRef ref=\"stderr\"/></Root>\n"
          + "    <Logger name=\"foo\" level=\"warn\"/>\n"
          + "  </Loggers>\n"
          + "</Configuration>\n";

  @Rule public final TemporaryFolder tmp = new TemporaryFolder();

  private LoggerContext ctx;
  private File xml;
  private String savedProperty;

  @Before
  public void setUp() throws Exception {
    savedProperty = System.getProperty("log4j2.configurationFile");
    xml = tmp.newFile("log4j2.xml");
    Files.write(xml.toPath(), XML.getBytes(UTF_8));
    System.setProperty("log4j2.configurationFile", xml.toURI().toString());
    Log4j2ProgrammaticLogRegistry.get().clear();
    // production registers via log4j2.component.properties; a unit test sets it directly.
    ConfigurationFactory.setConfigurationFactory(new GerritLog4j2ConfigurationFactory());
    ctx = (LoggerContext) LogManager.getContext(false);
    ctx.setConfigLocation(xml.toURI());
  }

  @After
  public void tearDown() {
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.resetConfigurationFactory();
    if (savedProperty == null) {
      System.clearProperty("log4j2.configurationFile");
    } else {
      System.setProperty("log4j2.configurationFile", savedProperty);
    }
    ctx.reconfigure();
  }

  @Test
  public void factoryHandlesOnlyXml() {
    // the factory must claim only ".xml"; a .json/.yaml/.properties config falls through to a stock
    // factory that runs without applyAll (dropping the programmatic logs) — which is exactly why a
    // non-XML external config is rejected up front.
    assertThat(new GerritLog4j2ConfigurationFactory().getSupportedTypes())
        .asList()
        .containsExactly(".xml");
  }

  @Test
  public void programmaticAppenderSurvivesReconfigureAndLevelsRestore() {
    // register a programmatic error_log; a fresh appender is built on each (re)build, all
    // counting into one shared counter, proving delivery across configs.
    AtomicInteger hits = new AtomicInteger();
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            "error_log",
            cfg -> {
              CountingAppender appender = new CountingAppender("error_log", hits);
              appender.start();
              cfg.addAppender(appender);
              cfg.getRootLogger().addAppender(appender, null, null);
            });

    Appender errorLog = ctx.getConfiguration().getAppender("error_log");
    assertThat(errorLog).isNotNull();
    LogManager.getLogger("some.app").info("boot");
    assertThat(hits.get()).isAtLeast(1);

    // runtime level override, then a reconfigure (models monitorInterval / reset).
    Configurator.setLevel("foo", Level.TRACE);
    assertThat(explicit("foo")).isEqualTo("TRACE");
    int before = hits.get();
    ctx.reconfigure();

    // error_log survived the reconfigure and still delivers...
    Appender afterReconfigure = ctx.getConfiguration().getAppender("error_log");
    assertThat(afterReconfigure).isNotNull();
    LogManager.getLogger("some.app").info("after reconfigure");
    assertThat(hits.get()).isGreaterThan(before);
    // ...and foo's runtime override is gone: reconfigure re-read the file's WARN baseline.
    assertThat(explicit("foo")).isEqualTo("WARN");
  }

  @Test
  public void reconfigurableReconfigureRebuildsGerritConfigWithProgrammaticLogs() {
    // the monitorInterval / WatchManager path reloads via Reconfigurable.reconfigure() on the
    // active
    // configuration (not the factory); the override must rebuild a GerritConfiguration so the
    // programmatic logs are re-applied. a plain XmlConfiguration would drop them.
    AtomicInteger hits = new AtomicInteger();
    Log4j2ProgrammaticLogRegistry.get()
        .put(
            "error_log",
            cfg -> {
              CountingAppender appender = new CountingAppender("error_log", hits);
              appender.start();
              cfg.addAppender(appender);
              cfg.getRootLogger().addAppender(appender, null, null);
            });
    assertThat((Appender) ctx.getConfiguration().getAppender("error_log")).isNotNull();

    Configuration rebuilt = ((Reconfigurable) ctx.getConfiguration()).reconfigure();
    assertThat(rebuilt).isNotNull();
    assertThat(rebuilt.getClass().getSimpleName()).isEqualTo("GerritConfiguration");

    // install it as the watcher would; the programmatic error_log survives and still delivers.
    ctx.setConfiguration(rebuilt);
    assertThat((Appender) ctx.getConfiguration().getAppender("error_log")).isNotNull();
    int before = hits.get();
    LogManager.getLogger("some.app").info("after watcher reload");
    assertThat(hits.get()).isGreaterThan(before);
  }

  @Test
  public void reconfigureReturnsNullOnCorruptReloadSoRunningConfigIsKept() throws Exception {
    Configuration running = ctx.getConfiguration();
    Files.write(xml.toPath(), "<broken".getBytes(UTF_8)); // truncated / mid-write file
    assertThat(((Reconfigurable) running).reconfigure()).isNull();
  }

  private String explicit(String name) {
    LoggerConfig lc = ctx.getConfiguration().getLoggerConfig(name);
    return lc.getName().equals(name) && lc.getLevel() != null ? lc.getLevel().name() : "";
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
