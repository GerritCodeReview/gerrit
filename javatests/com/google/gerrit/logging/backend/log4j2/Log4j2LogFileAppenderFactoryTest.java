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
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import java.io.File;
import java.nio.file.Files;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.appender.FileAppender;
import org.apache.logging.log4j.core.appender.RollingFileAppender;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.apache.logging.log4j.core.config.DefaultConfiguration;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Guards {@link Log4j2LogFileAppenderFactory} and {@link Log4j2LogAppenderHandle} under the {@link
 * GerritLog4j2ConfigurationFactory} model: {@code create} registers an async+file appender that is
 * rebuilt on every {@code reconfigure()}; the handle's {@code close()} deregisters it so it is gone
 * after the reconfigure; {@code reuseExisting} wraps an operator-declared appender without owning
 * it.
 */
public class Log4j2LogFileAppenderFactoryTest {
  private static final String BASE_XML =
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
          + "<Configuration>\n"
          + "  <Appenders><Console name=\"stderr\" target=\"SYSTEM_ERR\"/></Appenders>\n"
          + "  <Loggers><Root level=\"info\"><AppenderRef ref=\"stderr\"/></Root></Loggers>\n"
          + "</Configuration>\n";

  @Rule public final TemporaryFolder tmp = new TemporaryFolder();

  private final Log4j2LogFileAppenderFactory factory = new Log4j2LogFileAppenderFactory();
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
    Log4j2ProgrammaticLogRegistry.get().clear();
    ConfigurationFactory.resetConfigurationFactory();
    if (savedProperty == null) {
      System.clearProperty("log4j2.configurationFile");
    } else {
      System.setProperty("log4j2.configurationFile", savedProperty);
    }
    ctx.reconfigure();
  }

  private LogAppenderConfig config(String name, boolean rotate) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(tmp.getRoot().toPath())
        .setLayout(new StubLayout())
        .setRotate(rotate)
        .build();
  }

  private Configuration cfg() {
    return ctx.getConfiguration();
  }

  @Test
  public void createRegistersAsyncAndFileAppendersThatSurviveReconfigure() {
    factory.create(config("test_dedicated_log", false));

    assertThat((Appender) cfg().getAppender("test_dedicated_log")).isNotNull(); // async wrapper
    Appender file = cfg().getAppender("test_dedicated_log.file");
    assertThat(file).isNotNull();
    assertThat(file.isStarted()).isTrue();

    ctx.reconfigure(); // monitorInterval / reset

    assertThat((Appender) cfg().getAppender("test_dedicated_log")).isNotNull();
    assertThat((Appender) cfg().getAppender("test_dedicated_log.file")).isNotNull();
  }

  @Test
  public void closeDeregistersSoAppendersAreGoneAfterReconfigure() {
    LogAppenderHandle handle = factory.create(config("test_dedicated_log", false));
    assertThat((Appender) cfg().getAppender("test_dedicated_log")).isNotNull();

    handle.close();

    assertThat((Appender) cfg().getAppender("test_dedicated_log")).isNull();
    assertThat((Appender) cfg().getAppender("test_dedicated_log.file")).isNull();
  }

  @Test
  public void reopenAfterCloseDoesNotStackAppenders() {
    // off -> on cycle, as sshd.requestLog does at runtime.
    factory.create(config("toggle_log", false)).close();
    LogAppenderHandle reopened = factory.create(config("toggle_log", false));

    Appender file = cfg().getAppender("toggle_log.file");
    assertThat((Appender) cfg().getAppender("toggle_log")).isNotNull();
    assertThat(file).isNotNull();
    assertThat(file.isStarted()).isTrue();

    reopened.close();
    assertThat((Appender) cfg().getAppender("toggle_log")).isNull();
    assertThat((Appender) cfg().getAppender("toggle_log.file")).isNull();
  }

  @Test
  public void rotationSelectsRollingFileAppenderElsePlainFileAppender() {
    factory.create(config("rotating_log", true));
    factory.create(config("plain_log", false));

    assertThat((Appender) cfg().getAppender("rotating_log.file"))
        .isInstanceOf(RollingFileAppender.class);
    assertThat((Appender) cfg().getAppender("plain_log.file")).isInstanceOf(FileAppender.class);
  }

  @Test
  public void reuseExistingReturnsHandleToTheAlreadyRegisteredAppender() {
    factory.create(config("reuse_log", false)); // stands in for an externally-configured appender

    Appender before = cfg().getAppender("reuse_log");
    LogAppenderHandle reused = factory.reuseExisting(config("reuse_log", false));

    // reuseExisting must not build a second appender; it reuses the registered one...
    assertThat((Appender) cfg().getAppender("reuse_log")).isSameInstanceAs(before);
    // ...and does not own it: closing the reuse handle leaves the appender in place.
    reused.close();
    assertThat((Appender) cfg().getAppender("reuse_log")).isNotNull();
  }

  @Test
  public void reuseExistingCreatesAndOwnsAnAppenderWhenNoneIsConfigured() {
    // no operator-declared appender named 'orphan_log' exists: reuseExisting falls back to creating
    // one at the site log dir and owns it, so closing the handle removes it.
    assertThat((Appender) cfg().getAppender("orphan_log")).isNull();

    LogAppenderHandle handle = factory.reuseExisting(config("orphan_log", false));

    assertThat((Appender) cfg().getAppender("orphan_log")).isNotNull(); // async wrapper
    assertThat((Appender) cfg().getAppender("orphan_log.file")).isNotNull();

    handle.close();
    assertThat((Appender) cfg().getAppender("orphan_log")).isNull();
    assertThat((Appender) cfg().getAppender("orphan_log.file")).isNull();
  }

  @Test
  public void appenderBuildersDoNotStartTheAppender() {
    // the config lifecycle owns start/stop; manually starting the async would double-manage its
    // dispatcher thread and hang reconfigure(). The builders must return UNSTARTED appenders. Build
    // against a throwaway config, never the live one, so the unstarted async is never stopped by
    // the
    // context (stopping an unstarted AsyncAppender NPEs on its null dispatcher).
    Configuration throwaway = new DefaultConfiguration();
    Appender file =
        Log4j2Appenders.fileAppender(throwaway, config("nostart_log", false), "nostart_log.file");
    Appender async = Log4j2Appenders.async(throwaway, config("nostart_log", false), file);
    assertThat(file.isStarted()).isFalse();
    assertThat(async.isStarted()).isFalse();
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
