// Copyright (C) 2010 The Android Open Source Project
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

import static com.google.gerrit.httpd.GitOverHttpServlet.GIT_COMMAND_STATUS_HEADER;

import com.google.common.base.Strings;
import com.google.gerrit.httpd.GetUserFilter;
import com.google.gerrit.httpd.RequestMetricsFilter;
import com.google.gerrit.httpd.restapi.LogRedactUtil;
import com.google.gerrit.httpd.restapi.RestApiServlet;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.StructuredLogEmitter;
import com.google.gerrit.logging.backend.api.StructuredLogEntry;
import com.google.gerrit.server.config.LogConfig;
import com.google.gerrit.server.util.DedicatedLogs;
import com.google.gerrit.server.util.time.TimeUtil;
import com.google.inject.Inject;
import java.util.ArrayList;
import java.util.List;
import org.eclipse.jetty.server.Request;
import org.eclipse.jetty.server.RequestLog;
import org.eclipse.jetty.server.Response;
import org.eclipse.jetty.util.component.AbstractLifeCycle;

/** Writes the {@code httpd_log} file with per-request data. */
class HttpLog extends AbstractLifeCycle implements RequestLog {
  private static final String LOGGER_NAME = HttpLog.class.getName();
  private static final String LOG_NAME = "httpd_log";
  private static final String JSON_SUFFIX = ".json";

  interface HttpLogFactory {
    HttpLog get();
  }

  protected static final String P_HOST = "Host";
  protected static final String P_USER = "User";
  protected static final String P_METHOD = "Method";
  protected static final String P_RESOURCE = "Resource";
  protected static final String P_PROTOCOL = "Version";
  protected static final String P_STATUS = "Status";
  protected static final String P_CONTENT_LENGTH = "Content-Length";
  protected static final String P_LATENCY = "Latency";
  protected static final String P_REFERER = "Referer";
  protected static final String P_USER_AGENT = "User-Agent";
  protected static final String P_CPU_TOTAL = "Cpu-Total";
  protected static final String P_CPU_USER = "Cpu-User";
  protected static final String P_MEMORY = "Memory";
  protected static final String P_COMMAND_STATUS = "Command-Status";
  protected static final String P_TRACE_ID = "Trace-Id";

  private final StructuredLogEmitter emitter;
  private final List<LogAppenderHandle> handles;

  @Inject
  HttpLog(DedicatedLogs dedicatedLogs, StructuredLogEmitter emitter, LogConfig config) {
    this.emitter = emitter;
    List<LogAppenderHandle> opened = new ArrayList<>();
    if (config.isTextLogging()) {
      opened.add(dedicatedLogs.open(LOG_NAME, new HttpLogLayout(), false));
    }
    if (config.isJsonLogging()) {
      opened.add(dedicatedLogs.open(LOG_NAME + JSON_SUFFIX, new HttpLogJsonLayout(), false));
    }
    this.handles = opened;
  }

  @Override
  protected void doStart() throws Exception {}

  @Override
  protected void doStop() throws Exception {
    for (LogAppenderHandle handle : handles) {
      handle.close();
    }
  }

  @Override
  public void log(Request req, Response rsp) {
    StructuredLogEntry.Builder event =
        StructuredLogEntry.builder()
            .setLoggerName(LOGGER_NAME)
            .setLevel("INFO")
            .setTimeMillis(TimeUtil.nowMs())
            .setThreadName(Thread.currentThread().getName())
            .setMessage("");

    String path = req.getHttpURI().getPath();
    String query = req.getHttpURI().getQuery();
    String uri =
        Strings.isNullOrEmpty(query) ? path : path + "?" + LogRedactUtil.redactQueryString(query);

    String user = (String) req.getAttribute(GetUserFilter.USER_ATTR_KEY);
    if (user != null) {
      event.putField(P_USER, user);
    }

    set(event, P_HOST, Request.getRemoteAddr(req));
    set(event, P_METHOD, req.getMethod());
    set(event, P_RESOURCE, uri);
    set(event, P_PROTOCOL, req.getConnectionMetaData().getProtocol());
    set(event, P_STATUS, rsp.getStatus());
    set(event, P_CONTENT_LENGTH, Response.getContentBytesWritten(rsp));
    set(event, P_LATENCY, System.currentTimeMillis() - Request.getTimeStamp(req));
    set(event, P_REFERER, req.getHeaders().get("Referer"));
    set(event, P_USER_AGENT, req.getHeaders().get("User-Agent"));
    set(event, P_COMMAND_STATUS, rsp.getHeaders().get(GIT_COMMAND_STATUS_HEADER));
    String traceId = rsp.getHeaders().get(RestApiServlet.X_GERRIT_TRACE);
    if (traceId != null) {
      set(event, P_TRACE_ID, traceId);
    }

    RequestMetricsFilter.Context ctx =
        (RequestMetricsFilter.Context) req.getAttribute(RequestMetricsFilter.METRICS_CONTEXT);
    if (ctx != null) {
      set(event, P_CPU_TOTAL, ctx.getTotalCpuTime());
      set(event, P_CPU_USER, ctx.getUserCpuTime());
      set(event, P_MEMORY, ctx.getAllocatedMemory());
    }

    StructuredLogEntry entry = event.build();
    for (LogAppenderHandle target : handles) {
      emitter.emit(target, entry);
    }
  }

  private static void set(StructuredLogEntry.Builder event, String key, String val) {
    if (val != null && !val.isEmpty()) {
      event.putField(key, val);
    }
  }

  private static void set(StructuredLogEntry.Builder event, String key, long val) {
    if (0 < val) {
      event.putField(key, String.valueOf(val));
    }
  }
}
