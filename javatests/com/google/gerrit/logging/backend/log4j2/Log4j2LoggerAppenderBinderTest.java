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

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import java.io.File;
import java.nio.file.Files;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.apache.logging.log4j.core.config.LoggerConfig;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Guards {@link Log4j2LoggerAppenderBinder}: {@code addIfAbsent} attaches a dedicated log's file
 * appender to the named logger (non-additive) and is reload-safe (idempotent); {@code detach}
 * clears it; and — the point of the {@link GerritLog4j2ConfigurationFactory} model — the routed
 * appenders are re-applied across a {@code reconfigure()} rather than dropped.
 */
public class Log4j2LoggerAppenderBinderTest {
  private static final String LOGGER = "com.example.dedicated";
  private static final String BASE_XML =
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
          + "<Configuration>\n"
          + "  <Appenders><Console name=\"stderr\" target=\"SYSTEM_ERR\"/></Appenders>\n"
          + "  <Loggers><Root level=\"info\"><AppenderRef ref=\"stderr\"/></Root></Loggers>\n"
          + "</Configuration>\n";

  @Rule public final TemporaryFolder tmp = new TemporaryFolder();

  private final Log4j2LoggerAppenderBinder binder = new Log4j2LoggerAppenderBinder();
  private LoggerContext ctx;
  private String savedProperty;

  @Before
  public void setUp() throws Exception {
    savedProperty = System.getProperty("log4j2.configurationFile");
    File xml = tmp.newFile("log4j2.xml");
    Files.write(xml.toPath(), BASE_XML.getBytes(UTF_8));
    System.setProperty("log4j2.configurationFile", xml.toURI().toString());
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.setConfigurationFactory(new GerritLog4j2ConfigurationFactory());
    ctx = (LoggerContext) LogManager.getContext(false);
    ctx.setConfigLocation(xml.toURI());
  }

  @After
  public void tearDown() {
    binder.detach(LOGGER);
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.resetConfigurationFactory();
    if (savedProperty == null) {
      System.clearProperty("log4j2.configurationFile");
    } else {
      System.setProperty("log4j2.configurationFile", savedProperty);
    }
    ctx.reconfigure();
  }

  private LogAppenderConfig config() {
    return config("dedicated_log");
  }

  private LogAppenderConfig config(String name) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(tmp.getRoot().toPath())
        .setLayout(new StubLayout())
        .setRotate(false)
        .build();
  }

  private Configuration cfg() {
    return ctx.getConfiguration();
  }

  @Test
  public void addIfAbsentIsIdempotent() {
    binder.addIfAbsent(LOGGER, config());
    binder.addIfAbsent(LOGGER, config());

    LoggerConfig lc = cfg().getLoggerConfig(LOGGER);
    // repeated calls must not stack appenders (reload-safe plugin logs).
    assertThat(lc.getAppenders()).hasSize(1);
    assertThat(lc.getAppenders()).containsKey("dedicated_log");
    assertThat(lc.isAdditive()).isFalse();
  }

  @Test
  public void twoAppendersOnOneLoggerAreBothAttached() {
    // PluginLogFile attaches a text and a JSON appender to the same logger; both must survive. Each
    // routing clears the logger before adding its appender, so per-routing clearing would drop the
    // first.
    binder.addIfAbsent(LOGGER, config("dedicated_log"));
    binder.addIfAbsent(LOGGER, config("dedicated_log.json"));

    LoggerConfig lc = cfg().getLoggerConfig(LOGGER);
    assertThat(lc.getAppenders()).hasSize(2);
    assertThat(lc.getAppenders()).containsKey("dedicated_log");
    assertThat(lc.getAppenders()).containsKey("dedicated_log.json");
    assertThat(lc.isAdditive()).isFalse();
  }

  @Test
  public void routedAppenderSurvivesReconfigure() {
    binder.addIfAbsent(LOGGER, config());
    assertThat(cfg().getLoggerConfig(LOGGER).getAppenders()).containsKey("dedicated_log");

    ctx.reconfigure(); // models monitorInterval / reset / remote reload

    // re-applied by the binder contribution, not dropped.
    assertThat(cfg().getLoggerConfig(LOGGER).getAppenders()).containsKey("dedicated_log");
    assertThat(cfg().getLoggerConfig(LOGGER).isAdditive()).isFalse();
  }

  @Test
  public void detachRemovesTheRoutedAppender() {
    binder.addIfAbsent(LOGGER, config());
    assertThat((Appender) cfg().getAppender("dedicated_log")).isNotNull();

    binder.detach(LOGGER);

    assertThat((Appender) cfg().getAppender("dedicated_log")).isNull();
  }

  private static final class StubLayout implements GerritLayout {
    @Override
    public String format(GerritLogRecord record) {
      return record.getMessage();
    }

    @Override
    public boolean ignoresThrowable() {
      return true;
    }
  }
}
