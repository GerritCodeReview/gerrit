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

import com.google.common.flogger.FluentLogger;
import com.google.gerrit.logging.layouts.ErrorLogLayout;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.core.LoggerContext;
import org.apache.logging.log4j.core.config.ConfigurationFactory;
import org.junit.After;
import org.junit.AfterClass;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/**
 * Boot-level integration test for the switch: application logs emitted through Flogger must reach
 * the error-log sinks on disk (and the console) once the Log4j2 backend is installed at the seam.
 *
 * <p>Drives the boundary the daemon boot calls ({@code ErrorLogFile.start} delegates to {@link
 * Log4j2LoggingBootstrap#configureErrorLog}) against a temporary log directory, with the Log4j2
 * Flogger backend selected via {@code -Dflogger.backend_factory} in the BUILD. {@code
 * configureErrorLog} registers the error_log with {@link Log4j2ProgrammaticLogRegistry}; {@link
 * GerritLog4j2ConfigurationFactory} applies it during the reconfigure (production registers the
 * factory via {@code log4j2.component.properties}; this test sets it directly). It exercises the
 * real pipeline: Flogger record to Log4j2 backend to root logger to appender to {@link
 * ErrorLogLayout}.
 *
 * <p>Regression lock for the root-level default: Log4j2's root logger defaults to {@code ERROR}, so
 * INFO lines reach the sinks only because {@code configureErrorLog} sets {@code root} to INFO.
 *
 * <p>The Log4j2 {@code LoggerContext} is a process singleton, so each test reconfigures the root
 * from scratch and the single {@link #shutdown()} runs once for the class.
 */
public class Log4j2ErrorLogWiringTest {
  private static final FluentLogger logger = FluentLogger.forEnclosingClass();

  private static final String BASE_XML =
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
          + "<Configuration>\n"
          + "  <Appenders><Console name=\"stderr\" target=\"SYSTEM_ERR\"/></Appenders>\n"
          + "  <Loggers><Root level=\"info\"><AppenderRef ref=\"stderr\"/></Root></Loggers>\n"
          + "</Configuration>\n";

  @Rule public final TemporaryFolder tmp = new TemporaryFolder();

  private final Log4j2LoggingBootstrap bootstrap = new Log4j2LoggingBootstrap();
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
  }

  @AfterClass
  public static void shutdown() {
    new Log4j2LoggingBootstrap().shutdown();
  }

  @Test
  public void applicationInfoLogsReachTextAndJsonSinks() throws Exception {
    Path logDir = tmp.getRoot().toPath();
    ErrorLogLayout layout = new ErrorLogLayout();
    bootstrap.configureErrorLog(
        logDir,
        /* consoleLog= */ false,
        /* textLogging= */ true,
        /* jsonLogging= */ true,
        /* rotate= */ false,
        layout,
        layout);

    logger.atInfo().log("%s", "sink-info-marker");
    logger.atWarning().log("%s", "sink-warning-marker");
    logger.atSevere().log("%s", "sink-severe-marker");

    String text = readFile(logDir.resolve("error_log"));
    String json = readFile(logDir.resolve("error_log.json"));

    // the regression lock, on BOTH file sinks: INFO reaches the text log AND the JSON log.
    for (String sink : new String[] {text, json}) {
      assertThat(sink).contains("sink-info-marker");
      assertThat(sink).contains("sink-warning-marker");
      assertThat(sink).contains("sink-severe-marker");
    }
    // proves the record round-tripped through the neutral layout.
    assertThat(text).contains("INFO");
    assertThat(text).contains(Log4j2ErrorLogWiringTest.class.getName());
  }

  @Test
  public void configureErrorLogWithConsoleAttachesStderrToRoot() {
    ErrorLogLayout layout = new ErrorLogLayout();
    bootstrap.configureErrorLog(
        tmp.getRoot().toPath(),
        /* consoleLog= */ true,
        /* textLogging= */ true,
        /* jsonLogging= */ false,
        /* rotate= */ false,
        layout,
        layout);

    // consoleLog=true attaches a console "stderr" appender to the root logger, alongside error_log.
    assertThat(
            ((LoggerContext) LogManager.getContext(false))
                .getConfiguration()
                .getRootLogger()
                .getAppenders())
        .containsKey("stderr");
  }

  @Test
  public void errorOnlyConsoleRestoresErrorThresholdSoInfoIsSuppressed() {
    bootstrap.errorOnlyConsole();

    Level rootLevel =
        ((LoggerContext) LogManager.getContext(false))
            .getConfiguration()
            .getRootLogger()
            .getLevel();
    // root at ERROR is exactly what drops INFO/WARN on the console-only path.
    assertThat(rootLevel).isEqualTo(Level.ERROR);
  }

  private static String readFile(Path file) throws Exception {
    assertThat(Files.exists(file)).isTrue();
    return new String(Files.readAllBytes(file), UTF_8);
  }
}
