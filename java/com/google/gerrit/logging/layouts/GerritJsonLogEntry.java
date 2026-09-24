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
 * Backend-neutral base for a single JSON log entry.
 *
 * <p>The neutral counterpart of the former {@code com.google.gerrit.util.logging.JsonLogEntry}:
 * concrete entries read structured fields from a {@link GerritLogRecord} rather than a Log4j event.
 */
public abstract class GerritJsonLogEntry {
  /** Returns the structured field for {@code key}, or {@code null} if absent. */
  protected String getField(GerritLogRecord record, String key) {
    return record.getField(key);
  }
}
