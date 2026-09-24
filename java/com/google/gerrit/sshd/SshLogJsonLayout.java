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

import com.google.common.base.Splitter;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.logging.layouts.GerritJsonLayout;
import com.google.gerrit.logging.layouts.GerritJsonLogEntry;
import java.util.List;

public class SshLogJsonLayout extends GerritJsonLayout {
  private static final Splitter SPLITTER = Splitter.on(" ");

  @Override
  public GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record) {
    return new SshJsonLogEntry(record);
  }

  @SuppressWarnings("unused")
  private class SshJsonLogEntry extends GerritJsonLogEntry {
    public String timestamp;
    public String session;
    public String traceId;
    public String thread;
    public String user;
    public String accountId;
    public String message;
    public String waitTime;
    public String execTime;
    public String totalCpu;
    public String userCpu;
    public String memory;
    public String status;
    public String agent;
    public String timeNegotiating;
    public String timeSearchReuse;
    public String timeSearchSizes;
    public String timeCounting;
    public String timeCompressing;
    public String timeWriting;
    public String timeTotal;
    public String bitmapIndexMisses;
    public String deltasTotal;
    public String objectsTotal;
    public String bytesTotal;

    public SshJsonLogEntry(GerritLogRecord record) {
      this.timestamp = timestampFormatter.format(record.getTimeMillis());
      this.session = getField(record, P_SESSION);
      this.traceId = getField(record, P_TRACE_ID);
      this.thread = record.getThreadName();
      this.user = getField(record, P_USER_NAME);
      this.accountId = getField(record, P_ACCOUNT_ID);
      this.message = record.getMessage();
      this.waitTime = getField(record, P_WAIT);
      this.execTime = getField(record, P_EXEC);
      this.totalCpu = getField(record, P_TOTAL_CPU);
      this.userCpu = getField(record, P_USER_CPU);
      this.memory = getField(record, P_MEMORY);
      this.status = getField(record, P_STATUS);
      this.agent = getField(record, P_AGENT);

      String metricString = getField(record, P_MESSAGE);
      if (metricString != null && !metricString.isEmpty()) {
        List<String> ssh_metrics = SPLITTER.splitToList(metricString);
        this.timeNegotiating = ssh_metrics.get(0);
        this.timeSearchReuse = ssh_metrics.get(1);
        this.timeSearchSizes = ssh_metrics.get(2);
        this.timeCounting = ssh_metrics.get(3);
        this.timeCompressing = ssh_metrics.get(4);
        this.timeWriting = ssh_metrics.get(5);
        this.timeTotal = ssh_metrics.get(6);
        this.bitmapIndexMisses = ssh_metrics.get(7);
        this.deltasTotal = ssh_metrics.get(8);
        this.objectsTotal = ssh_metrics.get(9);
        this.bytesTotal = ssh_metrics.get(10);
      }
    }
  }
}
