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

package com.google.gerrit.logging.backend.api;

/**
 * Opaque handle to a backend appender created by {@link LogFileAppenderFactory}.
 *
 * <p>Producers that build events directly (the SSH and HTTP request logs) obtain a handle, write
 * entries to it through a {@link StructuredLogEmitter}, and {@link #close()} it on shutdown,
 * without ever touching backend appender types.
 */
public interface LogAppenderHandle {
  /** Flushes and closes the underlying appender(s). */
  void close();
}
