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
import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

@RunWith(JUnit4.class)
public class Log4j1StructuredLogEmitterTest {
  private static final GerritLayout FIELDS_LAYOUT =
      new GerritLayout() {
        @Override
        public String format(GerritLogRecord record) {
          return record.getMessage()
              + " thread="
              + record.getThreadName()
              + " a="
              + record.getField("a")
              + " b="
              + record.getField("b")
              + "\n";
        }

        @Override
        public boolean ignoresThrowable() {
          return true;
        }
      };

  @Test
  public void emitAttachesFieldsAsReadableProperties() throws Exception {
    Path dir = Files.createTempDirectory("log4j1-emitter-test");
    LogAppenderConfig config =
        LogAppenderConfig.builder()
            .setName("emit_log")
            .setDir(dir)
            .setLayout(FIELDS_LAYOUT)
            .setRotate(false)
            .build();

    Log4j1LogAppenderHandle handle =
        (Log4j1LogAppenderHandle) new Log4j1LogFileAppenderFactory().create(config);
    StructuredLogEntry entry =
        StructuredLogEntry.builder()
            .setLoggerName("test")
            .setThreadName("worker-1")
            .setMessage("done")
            .putField("a", "1")
            .putField("b", "2")
            .build();

    new Log4j1StructuredLogEmitter().emit(handle, entry);
    handle.close();

    assertThat(Files.readString(dir.resolve("emit_log")))
        .isEqualTo("done thread=worker-1 a=1 b=2\n");
  }
}
