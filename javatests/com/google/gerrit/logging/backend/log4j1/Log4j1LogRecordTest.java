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

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import org.apache.log4j.Level;
import org.apache.log4j.Logger;
import org.apache.log4j.spi.LoggingEvent;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

@RunWith(JUnit4.class)
public class Log4j1LogRecordTest {
  @Test
  public void readsEventFieldsThroughNeutralView() {
    LoggingEvent event =
        new LoggingEvent(
            Logger.class.getName(),
            Logger.getLogger("logger.x"),
            123L,
            Level.WARN,
            "the message",
            "thread-7",
            null, // throwable
            "ndc-value", // NDC
            null, // location
            null); // properties
    event.setProperty("k", "v");

    GerritLogRecord record = new Log4j1LogRecord(event);

    assertThat(record.getTimeMillis()).isEqualTo(123L);
    assertThat(record.getLevel()).isEqualTo("WARN");
    assertThat(record.getLoggerName()).isEqualTo("logger.x");
    assertThat(record.getThreadName()).isEqualTo("thread-7");
    assertThat(record.getMessage()).isEqualTo("the message");
    assertThat(record.getNdc()).isEqualTo("ndc-value");
    assertThat(record.getThrown()).isNull();
    assertThat(record.getField("k")).isEqualTo("v");
    assertThat(record.getField("absent")).isNull();
  }
}
