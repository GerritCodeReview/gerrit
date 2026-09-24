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

package com.google.gerrit.pgm.http.jetty;

import static com.google.gerrit.pgm.http.jetty.HttpLog.P_COMMAND_STATUS;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_CONTENT_LENGTH;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_CPU_TOTAL;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_CPU_USER;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_HOST;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_LATENCY;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_MEMORY;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_METHOD;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_PROTOCOL;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_REFERER;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_RESOURCE;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_STATUS;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_TRACE_ID;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_USER;
import static com.google.gerrit.pgm.http.jetty.HttpLog.P_USER_AGENT;

import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.layouts.GerritJsonLayout;
import com.google.gerrit.logging.layouts.GerritJsonLogEntry;

public class HttpLogJsonLayout extends GerritJsonLayout {

  @Override
  public GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record) {
    return new HttpJsonLogEntry(record);
  }

  @SuppressWarnings("unused")
  private class HttpJsonLogEntry extends GerritJsonLogEntry {
    public String host;
    public String thread;
    public String user;
    public String timestamp;
    public String method;
    public String resource;
    public String protocol;
    public String status;
    public String contentLength;
    public String latency;
    public String cpuTotal;
    public String cpuUser;
    public String memory;
    public String referer;
    public String userAgent;
    public String commandStatus;
    public String traceId;

    public HttpJsonLogEntry(GerritLogRecord record) {
      this.host = getField(record, P_HOST);
      this.thread = record.getThreadName();
      this.user = getField(record, P_USER);
      this.timestamp = timestampFormatter.format(record.getTimeMillis());
      this.method = getField(record, P_METHOD);
      this.resource = getField(record, P_RESOURCE);
      this.protocol = getField(record, P_PROTOCOL);
      this.status = getField(record, P_STATUS);
      this.contentLength = getField(record, P_CONTENT_LENGTH);
      this.latency = getField(record, P_LATENCY);
      this.cpuTotal = getField(record, P_CPU_TOTAL);
      this.cpuUser = getField(record, P_CPU_USER);
      this.memory = getField(record, P_MEMORY);
      this.referer = getField(record, P_REFERER);
      this.userAgent = getField(record, P_USER_AGENT);
      this.commandStatus = getField(record, P_COMMAND_STATUS);
      this.traceId = getField(record, P_TRACE_ID);
    }
  }
}
