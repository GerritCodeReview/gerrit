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

package com.google.gerrit.pgm.util;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import org.junit.Test;

/**
 * Golden output test for {@link ErrorLogJsonLayout}, pinning the JSON keys operators' log parsers
 * depend on: the {@code @SerializedName} overrides ({@code @timestamp}, {@code class}, {@code
 * @version}), snake_case field names, and the nested {@code exception} sub-map.
 */
public class ErrorLogJsonGoldenTest {
  @Test
  public void errorLogJson_keysAndExceptionSubMap() {
    FakeRecord r = new FakeRecord();
    r.level = "ERROR";
    r.loggerName = "com.google.gerrit.Cfg";
    r.threadName = "main";
    r.message = "config load failed";
    r.sourceClassName = "com.google.gerrit.Cfg";
    r.sourceMethodName = "load";
    r.sourceFileName = "Cfg.java";
    r.sourceLineNumber = "42";
    r.fields = Map.of("accountId", "1000000");
    r.throwable = new RuntimeException("boom");
    // getThrown() renders via printStackTrace, which terminates the last frame with a line
    // separator; the JSON field must not carry it (Log4j 1.x joined the frames without one).
    r.thrown =
        "java.lang.RuntimeException: boom\n\tat com.google.gerrit.Cfg.load(Cfg.java:42)"
            + System.lineSeparator();

    String out = new ErrorLogJsonLayout().format(r);

    assertThat(out).endsWith("\n");
    assertThat(out).contains("\"@timestamp\":");
    assertThat(out).contains("\"@version\":2");
    assertThat(out).contains("\"class\":\"com.google.gerrit.Cfg\""); // @SerializedName override
    assertThat(out).contains("\"message\":\"config load failed\"");
    assertThat(out).contains("\"file\":\"Cfg.java\"");
    assertThat(out).contains("\"line_number\":\"42\""); // snake_case of lineNumber
    assertThat(out).contains("\"method\":\"load\"");
    assertThat(out).contains("\"logger_name\":\"com.google.gerrit.Cfg\"");
    assertThat(out).contains("\"level\":\"ERROR\"");
    assertThat(out).contains("\"thread_name\":\"main\"");
    // exception sub-map with its fixed keys.
    assertThat(out).contains("\"exception_class\":\"java.lang.RuntimeException\"");
    assertThat(out).contains("\"exception_message\":\"boom\"");
    // the stacktrace value ends at the last frame, with no trailing (escaped) line separator.
    assertThat(out).contains("Cfg.java:42)\"");
    assertThat(out).doesNotContain("Cfg.java:42)\\n");
  }

  @SuppressWarnings("ReturnMissingNullable") // test fake; the neutral seam api carries no @Nullable
  private static final class FakeRecord implements GerritLogRecord {
    long timeMillis = 1_700_000_000_123L;
    String level = "INFO";
    String loggerName = "error_log";
    String threadName = "main";
    String message = "";
    String ndc = null;
    String thrown = null;
    Throwable throwable = null;
    String sourceClassName = null;
    String sourceMethodName = null;
    String sourceFileName = null;
    String sourceLineNumber = null;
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
      return thrown;
    }

    @Override
    public Throwable getThrowable() {
      return throwable;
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
      return sourceClassName;
    }

    @Override
    public String getSourceMethodName() {
      return sourceMethodName;
    }

    @Override
    public String getSourceFileName() {
      return sourceFileName;
    }

    @Override
    public String getSourceLineNumber() {
      return sourceLineNumber;
    }
  }
}
