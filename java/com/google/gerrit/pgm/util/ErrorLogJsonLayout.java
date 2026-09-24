// Copyright (C) 2020 The Android Open Source Project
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

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.layouts.GerritJsonLayout;
import com.google.gerrit.logging.layouts.GerritJsonLogEntry;
import com.google.gson.annotations.SerializedName;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.HashMap;
import java.util.Map;

/** Layout for formatting error log events in the JSON format. */
public class ErrorLogJsonLayout extends GerritJsonLayout {
  @Override
  public GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record) {
    return new ErrorJsonLogEntry(record);
  }

  @SuppressWarnings("unused")
  private class ErrorJsonLogEntry extends GerritJsonLogEntry {
    /** Timestamp of when the log entry was created. */
    @SerializedName("@timestamp")
    public final String timestamp;

    /** Hostname of the machine running Gerrit. */
    public final String sourceHost;

    /** Logged message. */
    public final String message;

    /** File containing the code creating the log entry. */
    public final String file;

    /** Line number of code creating the log entry. */
    public final String lineNumber;

    /** Class from which the log entry was created. */
    @SerializedName("class")
    public final String clazz;

    /** Method from which the log entry was created. */
    public final String method;

    /** Name of the logger creating the log entry. */
    public final String loggerName;

    /** Mapped diagnostic context. */
    public final Map<String, String> mdc;

    /** Nested diagnostic context. */
    public final String ndc;

    /** Logging level/severity. */
    public final String level;

    /** Thread executing the code creating the log entry. */
    public final String threadName;

    /** Version of log format. */
    @SerializedName("@version")
    public final int version = 2;

    /**
     * Map containing information of a logged exception. It contains the following key-value pairs:
     * exception_class: Which class threw the exception exception_message: The exception message
     * stacktrace: The exception stacktrace
     */
    public Map<String, String> exception;

    public ErrorJsonLogEntry(GerritLogRecord record) {
      this.timestamp = timestampFormatter.format(record.getTimeMillis());
      this.sourceHost = getSourceHost();
      this.message = record.getMessage();
      this.file = record.getSourceFileName();
      this.lineNumber = record.getSourceLineNumber();
      this.clazz = record.getSourceClassName();
      this.method = record.getSourceMethodName();
      this.loggerName = record.getLoggerName();
      this.mdc = record.getFields();
      this.ndc = record.getNdc();
      this.level = record.getLevel();
      this.threadName = record.getThreadName();
      if (record.getThrowable() != null) {
        this.exception = getException(record);
      }
    }

    private String getSourceHost() {
      try {
        return InetAddress.getLocalHost().getHostAddress();
      } catch (UnknownHostException e) {
        return "unknown-host";
      }
    }

    private Map<String, String> getException(GerritLogRecord record) {
      HashMap<String, String> exceptionInformation = new HashMap<>();
      Throwable throwable = record.getThrowable();

      String throwableName = throwable.getClass().getCanonicalName();
      if (throwableName != null) {
        exceptionInformation.put("exception_class", throwableName);
      }

      String throwableMessage = throwable.getMessage();
      if (throwableMessage != null) {
        exceptionInformation.put("exception_message", throwableMessage);
      }

      String stackTrace = record.getThrown();
      if (stackTrace != null) {
        // getThrown() renders via printStackTrace, which terminates the last frame with a line
        // separator; the JSON field historically had none (Log4j 1.x joined the frames), so drop
        // a single trailing separator.
        if (stackTrace.endsWith(System.lineSeparator())) {
          stackTrace =
              stackTrace.substring(0, stackTrace.length() - System.lineSeparator().length());
        }
        exceptionInformation.put("stacktrace", stackTrace);
      }
      return exceptionInformation;
    }
  }
}
