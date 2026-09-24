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

package com.google.gerrit.logging.layouts;

import com.google.gerrit.logging.backend.api.GerritLogRecord;

/**
 * JSON counterpart of {@link GcLogLayout} for {@code gc_log.json}, emitted when {@code
 * log.jsonLogging} is enabled. Renders the same fields the text layout carries (timestamp, level,
 * thread, message and the structured {@code traceId}) as one NDJSON object per event.
 */
public final class GcLogJsonLayout extends GerritJsonLayout {
  @Override
  public GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record) {
    return new GcJsonLogEntry(record);
  }

  @SuppressWarnings("unused") // fields are serialized by Gson via reflection
  private class GcJsonLogEntry extends GerritJsonLogEntry {
    public String timestamp;
    public String level;
    public String thread;
    public String message;
    public String traceId;

    GcJsonLogEntry(GerritLogRecord record) {
      this.timestamp = timestampFormatter.format(record.getTimeMillis());
      this.level = record.getLevel();
      this.thread = record.getThreadName();
      this.message = record.getMessage();
      this.traceId = getField(record, GcLogLayout.P_TRACE_ID);
    }
  }
}
