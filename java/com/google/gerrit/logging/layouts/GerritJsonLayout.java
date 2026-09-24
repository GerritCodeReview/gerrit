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

import com.google.gerrit.logging.backend.api.GerritLayout;
import com.google.gerrit.logging.backend.api.GerritLogRecord;
import com.google.gerrit.util.logging.LogTimestampFormatter;
import com.google.gson.FieldNamingPolicy;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

/**
 * Backend-neutral base for Gerrit's JSON log layouts.
 *
 * <p>The neutral counterpart of the former {@code com.google.gerrit.util.logging.JsonLayout}:
 * concrete layouts implement {@link #toJsonLogEntry(GerritLogRecord)} against a {@link
 * GerritLogRecord} and this base serializes the entry with Gson. The Gson configuration is
 * preserved verbatim so the rendered JSON is byte-identical to the Log4j1-coupled layout.
 */
public abstract class GerritJsonLayout implements GerritLayout {
  private final Gson gson;
  protected final LogTimestampFormatter timestampFormatter;

  protected GerritJsonLayout() {
    timestampFormatter = new LogTimestampFormatter();
    gson = newGson();
  }

  /** Builds the JSON entry rendered for {@code record}. */
  public abstract GerritJsonLogEntry toJsonLogEntry(GerritLogRecord record);

  @Override
  public String format(GerritLogRecord record) {
    // Newline-delimited JSON (NDJSON): one JSON object per line, separated by '\n' (not the
    // platform line separator), so downstream log consumers can parse the JSON logs line by line.
    return gson.toJson(toJsonLogEntry(record)) + "\n";
  }

  @Override
  public boolean ignoresThrowable() {
    return false;
  }

  private static Gson newGson() {
    GsonBuilder gb =
        new GsonBuilder()
            .setFieldNamingPolicy(FieldNamingPolicy.LOWER_CASE_WITH_UNDERSCORES)
            .disableHtmlEscaping();
    return gb.create();
  }
}
