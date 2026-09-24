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

package com.google.gerrit.logging.layouts;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import org.junit.Test;

/**
 * Backend-neutral golden tests for the dedicated-log layouts. They pin the exact rendered form the
 * operators' log parsers depend on: field order, the width-5 level padding, NDC placement, the
 * separators, and the trailing newline. The timestamp value is timezone-dependent, so only its
 * position (the leading {@code [...]}) is matched; everything after it is asserted exactly.
 *
 * <p>Truly neutral: it drives {@link GerritLayout} implementations through a fake {@link
 * GerritLogRecord}, with no logging backend on the classpath.
 */
public class LayoutsGoldenTest {
  @Test
  public void errorLogLayout_fourCharLevel_noNdc() {
    FakeRecord r = new FakeRecord();
    r.level = "INFO";
    r.loggerName = "com.google.gerrit.pgm.Daemon";
    r.message = "server ready";
    assertThat(new ErrorLogLayout().format(r))
        .matches(
            "\\[.*\\] \\[main\\] INFO  com\\.google\\.gerrit\\.pgm\\.Daemon : server ready\\R");
  }

  @Test
  public void errorLogLayout_fiveCharLevel() {
    FakeRecord r = new FakeRecord();
    r.level = "ERROR";
    r.loggerName = "com.google.gerrit.pgm.Daemon";
    r.message = "boom";
    assertThat(new ErrorLogLayout().format(r))
        .matches("\\[.*\\] \\[main\\] ERROR com\\.google\\.gerrit\\.pgm\\.Daemon : boom\\R");
  }

  @Test
  public void errorLogLayout_withNdc() {
    FakeRecord r = new FakeRecord();
    r.level = "WARN";
    r.loggerName = "com.google.gerrit.server.git.GC";
    r.message = "slow gc";
    r.ndc = "ctx";
    assertThat(new ErrorLogLayout().format(r))
        .matches(
            "\\[.*\\] \\[main\\] WARN  com\\.google\\.gerrit\\.server\\.git\\.GC ctx: slow gc\\R");
  }

  @Test
  public void gcLogLayout_noNdc() {
    FakeRecord r = new FakeRecord();
    r.level = "INFO";
    r.message = "collecting garbage";
    assertThat(new GcLogLayout().format(r)).matches("\\[.*\\] INFO  : collecting garbage\\R");
  }

  @Test
  public void gcLogLayout_withNdcAndFiveCharLevel() {
    FakeRecord r = new FakeRecord();
    r.level = "ERROR";
    r.message = "gc failed";
    r.ndc = "ctx";
    assertThat(new GcLogLayout().format(r)).matches("\\[.*\\] ERROR ctx: gc failed\\R");
  }

  @Test
  public void gcLogJsonLayout_rendersStructuredFields() {
    FakeRecord r = new FakeRecord();
    r.level = "INFO";
    r.threadName = "gc-thread";
    r.message = "collecting garbage";
    r.fields = Map.of(GcLogLayout.P_TRACE_ID, "trace-123");
    String out = new GcLogJsonLayout().format(r);
    assertThat(out).endsWith("\n");
    assertThat(out).contains("\"level\":\"INFO\"");
    assertThat(out).contains("\"thread\":\"gc-thread\"");
    assertThat(out).contains("\"message\":\"collecting garbage\"");
    assertThat(out).contains("\"trace_id\":\"trace-123\""); // traceId -> snake_case
    assertThat(out).contains("\"timestamp\":");
  }

  @Test
  public void gcLogJsonLayout_omitsAbsentTraceId() {
    FakeRecord r = new FakeRecord();
    r.level = "INFO";
    r.message = "collecting garbage";
    // No traceId field: Gson omits the null member, mirroring the text layout.
    assertThat(new GcLogJsonLayout().format(r)).doesNotContain("trace_id");
  }

  @Test
  public void jsonLayout_snakeCaseKeys_noHtmlEscaping_trailingNewline() {
    GerritJsonLayout layout =
        new GerritJsonLayout() {
          @Override
          public GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record) {
            return new TestEntry();
          }
        };

    String out = layout.format(new FakeRecord());

    assertThat(out).endsWith("\n");
    // FieldNamingPolicy.LOWER_CASE_WITH_UNDERSCORES + disableHtmlEscaping.
    assertThat(out).contains("\"log_message\":\"a & b <c>\"");
    assertThat(out).contains("\"user_name\":\"admin\"");
    assertThat(out).doesNotContain("\\u003c"); // '<' not escaped
    assertThat(out).doesNotContain("\\u0026"); // '&' not escaped
  }

  @SuppressWarnings("unused") // fields are serialized by Gson via reflection
  private static final class TestEntry extends GerritJsonLogEntry {
    final String logMessage = "a & b <c>";
    final String userName = "admin";
  }

  @SuppressWarnings("ReturnMissingNullable") // test fake; the neutral seam api carries no @Nullable
  private static final class FakeRecord implements GerritLogRecord {
    long timeMillis = 1_700_000_000_123L;
    String level = "INFO";
    String loggerName = "";
    String threadName = "main";
    String message = "";
    String ndc = null;
    Map<String, String> fields = Map.of();

    @Override
    public long getTimeMillis() {
      return timeMillis;
    }

    @Override
    public String getLevel() {
      return level;
    }

    @Override
    public String getLoggerName() {
      return loggerName;
    }

    @Override
    public String getThreadName() {
      return threadName;
    }

    @Override
    public String getMessage() {
      return message;
    }

    @Override
    public String getThrown() {
      return null;
    }

    @Override
    public Throwable getThrowable() {
      return null;
    }

    @Override
    public String getNdc() {
      return ndc;
    }

    @Override
    public String getField(String key) {
      return fields.get(key);
    }

    @Override
    public Map<String, String> getFields() {
      return fields;
    }

    @Override
    public String getSourceClassName() {
      return null;
    }

    @Override
    public String getSourceMethodName() {
      return null;
    }

    @Override
    public String getSourceFileName() {
      return null;
    }

    @Override
    public String getSourceLineNumber() {
      return null;
    }
  }
}
