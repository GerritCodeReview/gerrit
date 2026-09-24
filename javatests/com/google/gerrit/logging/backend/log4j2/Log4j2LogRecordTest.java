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

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.List;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.ThreadContext;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.impl.Log4jLogEvent;
import org.apache.logging.log4j.message.SimpleMessage;
import org.apache.logging.log4j.spi.MutableThreadContextStack;
import org.apache.logging.log4j.util.SortedArrayStringMap;
import org.apache.logging.log4j.util.StringMap;
import org.junit.Test;

/** Unit tests for the Log4j2 read adapter's structured / source / throwable accessors. */
public class Log4j2LogRecordTest {
  @Test
  public void extractsStructuredSourceAndThrowableFields() {
    StringMap contextData = new SortedArrayStringMap();
    contextData.putValue("accountId", "1000000");
    contextData.putValue("userName", "admin");
    StackTraceElement source =
        new StackTraceElement("com.google.gerrit.Foo", "bar", "Foo.java", 42);
    RuntimeException thrown = new RuntimeException("boom");

    LogEvent event =
        Log4jLogEvent.newBuilder()
            .setLoggerName("delete_log")
            .setLevel(Level.ERROR)
            .setMessage(new SimpleMessage("FAIL"))
            .setThreadName("worker-1")
            .setTimeMillis(1_700_000_000_123L)
            .setContextData(contextData)
            .setSource(source)
            .setThrown(thrown)
            .build();

    GerritLogRecord record = new Log4j2LogRecord(event);

    assertThat(record.getTimeMillis()).isEqualTo(1_700_000_000_123L);
    assertThat(record.getLevel()).isEqualTo("ERROR");
    assertThat(record.getLoggerName()).isEqualTo("delete_log");
    assertThat(record.getThreadName()).isEqualTo("worker-1");
    assertThat(record.getMessage()).isEqualTo("FAIL");
    assertThat(record.getField("accountId")).isEqualTo("1000000");
    assertThat(record.getFields()).containsEntry("userName", "admin");
    assertThat(record.getSourceClassName()).isEqualTo("com.google.gerrit.Foo");
    assertThat(record.getSourceMethodName()).isEqualTo("bar");
    assertThat(record.getSourceFileName()).isEqualTo("Foo.java");
    assertThat(record.getSourceLineNumber()).isEqualTo("42");
    assertThat(record.getThrowable()).isSameInstanceAs(thrown);
    assertThat(record.getThrown()).contains("boom");
    // Plain printStackTrace form, matching Log4j 1.x: real frames, and none of Log4j2's extended
    // per-frame packaging suffixes (e.g. " ~[classes/:?]") that would drift the logged format.
    assertThat(record.getThrown()).contains("\tat ");
    assertThat(record.getThrown()).doesNotContain("~[");
  }

  @Test
  public void absentOptionalFieldsAreNull() {
    LogEvent event =
        Log4jLogEvent.newBuilder()
            .setLoggerName("gc")
            .setLevel(Level.INFO)
            .setMessage(new SimpleMessage("ok"))
            .setThreadName("main")
            .setTimeMillis(1L)
            .build();

    GerritLogRecord record = new Log4j2LogRecord(event);

    assertThat(record.getNdc()).isNull();
    assertThat(record.getThrown()).isNull();
    assertThat(record.getThrowable()).isNull();
    assertThat(record.getFields()).isEmpty();
  }

  @Test
  public void ndcJoinsContextStackFramesWithSpaces() {
    ThreadContext.ContextStack stack =
        new MutableThreadContextStack(List.of("ctx1", "ctx2", "ctx3"));
    LogEvent event =
        Log4jLogEvent.newBuilder()
            .setLoggerName("x")
            .setLevel(Level.INFO)
            .setMessage(new SimpleMessage("m"))
            .setThreadName("main")
            .setTimeMillis(1L)
            .setContextStack(stack)
            .build();

    // matches Log4j 1.x %x: the full NDC stack joined by spaces.
    assertThat(new Log4j2LogRecord(event).getNdc()).isEqualTo("ctx1 ctx2 ctx3");
  }
}
