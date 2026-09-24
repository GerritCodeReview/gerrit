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

package com.google.gerrit.sshd;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import org.junit.Test;

/**
 * Golden output tests for the sshd request-log layouts, pinning the exact rendered form operators'
 * log parsers depend on. The timestamp is timezone-dependent, so only its bracketed position is
 * matched; everything after it is exact.
 */
public class SshLogGoldenTest {
  @Test
  public void sshLogLayout_loginLine() {
    FakeRecord r = new FakeRecord();
    r.threadName = "SSHD-1";
    r.message = "LOGIN FROM 10.0.0.1";
    r.fields =
        Map.of(
            SshLog.P_SESSION, "s01",
            SshLog.P_USER_NAME, "admin",
            SshLog.P_ACCOUNT_ID, "a/1000000");

    // [ts] session [thread] user account LOGIN... traceId(-); the LOGIN message skips the
    // wait/exec/status block.
    assertThat(new SshLogLayout().format(r))
        .matches("\\[[^]]*\\] s01 \\[SSHD-1\\] admin a/1000000 LOGIN FROM 10\\.0\\.0\\.1 -\\R");
  }

  @Test
  public void sshLogJsonLayout_snakeCaseKeysAndValues() {
    FakeRecord r = new FakeRecord();
    r.threadName = "SSHD-1";
    r.message = "LOGIN FROM 10.0.0.1";
    r.fields =
        Map.of(
            SshLog.P_SESSION, "s01",
            SshLog.P_USER_NAME, "admin",
            SshLog.P_ACCOUNT_ID, "a/1000000");

    String out = new SshLogJsonLayout().format(r);

    assertThat(out).endsWith("\n");
    assertThat(out).contains("\"session\":\"s01\"");
    assertThat(out).contains("\"thread\":\"SSHD-1\"");
    assertThat(out).contains("\"user\":\"admin\"");
    assertThat(out).contains("\"account_id\":\"a/1000000\""); // snake_case override of accountId
    assertThat(out).contains("\"message\":\"LOGIN FROM 10.0.0.1\"");
    assertThat(out).doesNotContain("wait_time"); // null field omitted by Gson
  }

  @SuppressWarnings("ReturnMissingNullable") // test fake; the neutral seam api carries no @Nullable
  private static final class FakeRecord implements GerritLogRecord {
    long timeMillis = 1_700_000_000_123L;
    String level = "INFO";
    String loggerName = "sshd_log";
    String threadName = "main";
    String message = "";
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
      return null;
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
