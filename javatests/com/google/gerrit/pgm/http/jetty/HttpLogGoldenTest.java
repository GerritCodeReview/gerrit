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

package com.google.gerrit.pgm.http.jetty;

import static com.google.common.truth.Truth.assertThat;

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import java.util.Map;
import org.junit.Test;

/**
 * Golden output tests for the httpd request-log layouts, pinning the exact rendered form operators'
 * log parsers depend on (an Apache-combined-style line). The timestamp is timezone-dependent, so
 * only its bracketed position is matched; everything else is exact.
 */
public class HttpLogGoldenTest {
  @Test
  public void httpLogLayout_combinedLine() {
    FakeRecord r = new FakeRecord();
    r.threadName = "HTTP-7";
    r.fields =
        Map.of(
            HttpLog.P_HOST, "10.1.1.1",
            HttpLog.P_USER, "admin",
            HttpLog.P_METHOD, "GET",
            HttpLog.P_RESOURCE, "/a/changes/",
            HttpLog.P_PROTOCOL, "HTTP/1.1",
            HttpLog.P_STATUS, "200");

    // host [thread] - user [ts] "method resource protocol" status, then the nine optional fields as
    // '-' (content-length, latency, referer, user-agent, cpu-total, cpu-user, memory, cmd-status,
    // trace-id).
    assertThat(new HttpLogLayout().format(r))
        .matches(
            "10\\.1\\.1\\.1 \\[HTTP-7\\] - admin \\[[^]]*\\]"
                + " \"GET /a/changes/ HTTP/1\\.1\" 200 - - - - - - - - -\\R");
  }

  @Test
  public void httpLogJsonLayout_snakeCaseKeysAndValues() {
    FakeRecord r = new FakeRecord();
    r.threadName = "HTTP-7";
    r.fields =
        Map.of(
            HttpLog.P_HOST, "10.1.1.1",
            HttpLog.P_USER, "admin",
            HttpLog.P_METHOD, "GET",
            HttpLog.P_RESOURCE, "/a/changes/",
            HttpLog.P_PROTOCOL, "HTTP/1.1",
            HttpLog.P_STATUS, "200");

    String out = new HttpLogJsonLayout().format(r);

    assertThat(out).endsWith("\n");
    assertThat(out).contains("\"host\":\"10.1.1.1\"");
    assertThat(out).contains("\"thread\":\"HTTP-7\"");
    assertThat(out).contains("\"user\":\"admin\"");
    assertThat(out).contains("\"method\":\"GET\"");
    assertThat(out).contains("\"resource\":\"/a/changes/\"");
    assertThat(out).contains("\"protocol\":\"HTTP/1.1\"");
    assertThat(out).contains("\"status\":\"200\"");
    assertThat(out).doesNotContain("content_length"); // null field omitted by Gson
  }

  @SuppressWarnings("ReturnMissingNullable") // test fake; the neutral seam api carries no @Nullable
  private static final class FakeRecord implements GerritLogRecord {
    long timeMillis = 1_700_000_000_123L;
    String level = "INFO";
    String loggerName = "httpd_log";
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
