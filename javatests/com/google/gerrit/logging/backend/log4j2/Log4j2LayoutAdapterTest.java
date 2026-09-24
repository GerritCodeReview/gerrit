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

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import org.apache.logging.log4j.Level;
import org.apache.logging.log4j.core.LogEvent;
import org.apache.logging.log4j.core.impl.Log4jLogEvent;
import org.apache.logging.log4j.message.SimpleMessage;
import org.junit.Test;

/**
 * Guards {@link Log4j2LayoutAdapter}'s throwable handling: for layouts that ignore the throwable it
 * appends the stack trace itself (Log4j2 has no appender-level throwable rendering), and it must
 * use the plain {@code printStackTrace} form rather than Log4j2's extended (packaging-annotated)
 * form. For layouts that render the throwable themselves, the adapter must not append it a second
 * time.
 */
public class Log4j2LayoutAdapterTest {
  private static LogEvent eventWithThrowable() {
    return Log4jLogEvent.newBuilder()
        .setLoggerName("error")
        .setLevel(Level.ERROR)
        .setMessage(new SimpleMessage("MSG"))
        .setThreadName("main")
        .setTimeMillis(1L)
        .setThrown(new RuntimeException("boom"))
        .build();
  }

  @Test
  public void appendsPlainStackTraceWhenLayoutIgnoresThrowable() {
    Log4j2LayoutAdapter adapter =
        new Log4j2LayoutAdapter(new StubLayout(/* ignoresThrowable= */ true));

    String out = adapter.toSerializable(eventWithThrowable());

    assertThat(out).contains("MSG");
    assertThat(out).contains("java.lang.RuntimeException: boom");
    assertThat(out).contains("\tat ");
    // Plain form, matching Log4j 1.x: none of Log4j2's extended per-frame packaging suffixes.
    assertThat(out).doesNotContain("~[");
  }

  @Test
  public void doesNotAppendStackTraceWhenLayoutRendersThrowable() {
    Log4j2LayoutAdapter adapter =
        new Log4j2LayoutAdapter(new StubLayout(/* ignoresThrowable= */ false));

    String out = adapter.toSerializable(eventWithThrowable());

    assertThat(out).isEqualTo("MSG");
  }

  private static final class StubLayout implements GerritLayout {
    private final boolean ignoresThrowable;

    StubLayout(boolean ignoresThrowable) {
      this.ignoresThrowable = ignoresThrowable;
    }

    @Override
    public String format(GerritLogRecord record) {
      return record.getMessage();
    }

    @Override
    public boolean ignoresThrowable() {
      return ignoresThrowable;
    }
  }
}
