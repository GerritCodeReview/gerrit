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

import com.google.gerrit.logging.layouts.GcLogLayout;
import org.apache.log4j.Level;
import org.apache.log4j.Logger;
import org.apache.log4j.PatternLayout;
import org.apache.log4j.spi.LoggingEvent;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.JUnit4;

/** Verifies {@link GcLogLayout} is byte-identical to the Log4j 1.x pattern it replaces. */
@RunWith(JUnit4.class)
public class GcLogLayoutTest {
  private static final String PATTERN = "[%d] %-5p %x: %m%n";

  @Test
  public void matchesLog4jPatternLayoutWithoutNdc() {
    assertMatchesLog4j(event(Level.INFO, "collecting garbage", null));
  }

  @Test
  public void matchesLog4jPatternLayoutWithNdcAndFiveCharLevel() {
    assertMatchesLog4j(event(Level.ERROR, "gc failed", "ctx"));
  }

  private static void assertMatchesLog4j(LoggingEvent event) {
    String expected = new PatternLayout(PATTERN).format(event);
    String actual = new GcLogLayout().format(new Log4j1LogRecord(event));
    assertThat(actual).isEqualTo(expected);
  }

  private static LoggingEvent event(Level level, String message, String ndc) {
    return new LoggingEvent(
        Logger.class.getName(),
        Logger.getLogger("gc"),
        1_700_000_000_123L,
        level,
        message,
        "gc-thread",
        null, // throwable
        ndc,
        null, // location
        null); // properties
  }
}
