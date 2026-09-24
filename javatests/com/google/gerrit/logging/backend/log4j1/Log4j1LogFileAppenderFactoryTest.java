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

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import java.nio.file.Files;
import java.nio.file.Path;
import org.apache.log4j.FileAppender;
import org.apache.log4j.Level;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.apache.log4j.spi.LoggingEvent;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

@RunWith(JUnit4.class)
public class Log4j1LogFileAppenderFactoryTest {
  private static final GerritLayout MESSAGE_LAYOUT =
      new GerritLayout() {
        @Override
        public String format(GerritLogRecord record) {
          return record.getMessage() + "\n";
        }

        @Override
        public boolean ignoresThrowable() {
          return true;
        }
      };

  @Test
  public void createWritesFormattedEventsToFileInOrder() throws Exception {
    Path dir = Files.createTempDirectory("log4j1-appender-test");
    LogAppenderConfig config =
        LogAppenderConfig.builder()
            .setName("test_log")
            .setDir(dir)
            .setLayout(MESSAGE_LAYOUT)
            .setRotate(false)
            .build();

    Log4j1LogAppenderHandle handle =
        (Log4j1LogAppenderHandle) new Log4j1LogFileAppenderFactory().create(config);
    handle.append(event("hello"));
    handle.append(event("world"));
    handle.close();

    assertThat(Files.readString(dir.resolve("test_log"))).isEqualTo("hello\nworld\n");
  }

  @Test
  public void reuseExistingWrapsOperatorConfiguredAppender() throws Exception {
    Path dir = Files.createTempDirectory("log4j1-reuse-test");
    FileAppender existing =
        new FileAppender(
            new Log4j1LayoutAdapter(MESSAGE_LAYOUT), dir.resolve("reuse_log").toString());
    existing.setName("reuse_log");
    Logger logger = LogManager.getLogger("reuse_log");
    logger.addAppender(existing);
    try {
      LogAppenderConfig config =
          LogAppenderConfig.builder()
              .setName("reuse_log")
              .setDir(dir)
              .setLayout(MESSAGE_LAYOUT)
              .setRotate(false)
              .build();

      Log4j1LogAppenderHandle handle =
          (Log4j1LogAppenderHandle) new Log4j1LogFileAppenderFactory().reuseExisting(config);
      handle.append(event("reused"));
      handle.close();

      assertThat(Files.readString(dir.resolve("reuse_log"))).isEqualTo("reused\n");
    } finally {
      logger.removeAllAppenders();
    }
  }

  private static LoggingEvent event(String message) {
    return new LoggingEvent(
        Logger.class.getName(),
        Logger.getLogger("test"),
        System.currentTimeMillis(),
        Level.INFO,
        message,
        Thread.currentThread().getName(),
        null,
        null,
        null,
        null);
  }
}
