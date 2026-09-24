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

import java.io.PrintWriter;
import java.io.StringWriter;

/**
 * Renders a throwable's stack trace as plain text, matching Log4j 1.x output.
 *
 * <p>Log4j2's {@code ThrowableProxy.getExtendedStackTraceAsString()} appends per-frame packaging
 * data (e.g. {@code ~[classes/:?]}) that Log4j 1.x never emitted; using it would change the
 * rendered form of every logged exception in the dedicated text and JSON logs. This renders the
 * plain {@code printStackTrace} form instead.
 */
final class Log4j2StackTraces {
  private Log4j2StackTraces() {}

  static String render(Throwable thrown) {
    StringWriter sw = new StringWriter();
    thrown.printStackTrace(new PrintWriter(sw));
    return sw.toString();
  }
}
