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
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Enumeration;
import org.apache.log4j.LogManager;
import org.apache.log4j.Logger;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

@RunWith(JUnit4.class)
public class Log4j1LoggerAppenderBinderTest {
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
  public void addIfAbsentIsReloadSafe() throws Exception {
    Path dir = Files.createTempDirectory("log4j1-binder-add");
    Log4j1LoggerAppenderBinder binder = new Log4j1LoggerAppenderBinder();
    String pluginLogger = "test.add.plugin";
    LogAppenderConfig config = config(dir, "plugin_log");

    LogAppenderHandle first = binder.addIfAbsent(pluginLogger, config);
    binder.addIfAbsent(pluginLogger, config); // same appender name -> not stacked

    Logger logger = LogManager.getLogger(pluginLogger);
    assertThat(logger.getAdditivity()).isFalse();
    assertThat(countAppenders(logger)).isEqualTo(1);

    first.close();
    binder.detach(pluginLogger);
    assertThat(logger.getAllAppenders().hasMoreElements()).isFalse();
  }

  private static int countAppenders(Logger logger) {
    int count = 0;
    Enumeration<?> appenders = logger.getAllAppenders();
    while (appenders.hasMoreElements()) {
      appenders.nextElement();
      count++;
    }
    return count;
  }

  private static LogAppenderConfig config(Path dir, String name) {
    return LogAppenderConfig.builder()
        .setName(name)
        .setDir(dir)
        .setLayout(MESSAGE_LAYOUT)
        .setRotate(false)
        .build();
  }
}
