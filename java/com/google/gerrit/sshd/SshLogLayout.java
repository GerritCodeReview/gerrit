// Copyright (C) 2013 The Android Open Source Project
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

import static com.google.gerrit.sshd.SshLog.P_ACCOUNT_ID;
import static com.google.gerrit.sshd.SshLog.P_AGENT;
import static com.google.gerrit.sshd.SshLog.P_EXEC;
import static com.google.gerrit.sshd.SshLog.P_MEMORY;
import static com.google.gerrit.sshd.SshLog.P_MESSAGE;
import static com.google.gerrit.sshd.SshLog.P_SESSION;
import static com.google.gerrit.sshd.SshLog.P_STATUS;
import static com.google.gerrit.sshd.SshLog.P_TOTAL_CPU;
import static com.google.gerrit.sshd.SshLog.P_TRACE_ID;
import static com.google.gerrit.sshd.SshLog.P_USER_CPU;
import static com.google.gerrit.sshd.SshLog.P_USER_NAME;
import static com.google.gerrit.sshd.SshLog.P_WAIT;

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.util.logging.LogTimestampFormatter;
import org.eclipse.jgit.util.QuotedString;

public final class SshLogLayout implements GerritLayout {
  private final LogTimestampFormatter timestampFormatter;

  public SshLogLayout() {
    timestampFormatter = new LogTimestampFormatter();
  }

  @Override
  public String format(GerritLogRecord record) {
    final StringBuilder buf = new StringBuilder(128);

    buf.append('[');
    buf.append(timestampFormatter.format(record.getTimeMillis()));
    buf.append(']');

    req(P_SESSION, buf, record);

    buf.append(' ');
    buf.append('[');
    buf.append(record.getThreadName());
    buf.append(']');

    req(P_USER_NAME, buf, record);
    req(P_ACCOUNT_ID, buf, record);

    buf.append(' ');
    buf.append(record.getMessage());

    String msg = record.getMessage();
    if (!(msg.startsWith("LOGIN") || msg.equals("LOGOUT"))) {
      req(P_WAIT, buf, record);
      req(P_EXEC, buf, record);
      req(P_MESSAGE, buf, record);
      req(P_STATUS, buf, record);
      req(P_AGENT, buf, record);
      req(P_TOTAL_CPU, buf, record);
      req(P_USER_CPU, buf, record);
      req(P_MEMORY, buf, record);
    }

    req(P_TRACE_ID, buf, record);

    buf.append('\n');
    return buf.toString();
  }

  private void req(String key, StringBuilder buf, GerritLogRecord record) {
    String val = record.getField(key);
    buf.append(' ');
    if (val != null) {
      if (0 <= val.indexOf(' ')) {
        buf.append(QuotedString.BOURNE.quote(val));
      } else {
        buf.append(val);
      }
    } else {
      buf.append('-');
    }
  }

  @Override
  public boolean ignoresThrowable() {
    return true;
  }
}
