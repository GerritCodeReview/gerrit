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

import java.nio.file.Path;
import java.util.Objects;

/**
 * Backend-neutral description of a file appender to create via {@link LogFileAppenderFactory}.
 *
 * <p>All values are pre-computed by the caller (which owns {@code SitePaths}, {@code
 * ServerInformation}, and {@code gerrit.config}). The backend implementation reads only this value
 * object, so it never depends on Gerrit server configuration.
 *
 * @param name the appender (and log file) name, e.g. {@code "sshd_log"}
 * @param dir the directory the log file is written to
 * @param layout the layout that formats each event
 * @param rotate whether the file is rotated (daily) rather than a single growing file
 * @param asyncBufferSize the async delivery buffer size
 * @param blocking whether async delivery blocks (vs. drops) when the buffer is full
 */
public record LogAppenderConfig(
    String name,
    Path dir,
    GerritLayout layout,
    boolean rotate,
    int asyncBufferSize,
    boolean blocking) {
  public LogAppenderConfig {
    Objects.requireNonNull(name, "name");
    Objects.requireNonNull(dir, "dir");
    Objects.requireNonNull(layout, "layout");
  }

  public static Builder builder() {
    return new Builder();
  }

  /** Builder for {@link LogAppenderConfig}. */
  public static final class Builder {
    private String name;
    private Path dir;
    private GerritLayout layout;
    private boolean rotate;
    private int asyncBufferSize = 64;
    private boolean blocking = true;

    private Builder() {}

    public Builder setName(String name) {
      this.name = name;
      return this;
    }

    public Builder setDir(Path dir) {
      this.dir = dir;
      return this;
    }

    public Builder setLayout(GerritLayout layout) {
      this.layout = layout;
      return this;
    }

    public Builder setRotate(boolean rotate) {
      this.rotate = rotate;
      return this;
    }

    public Builder setAsyncBufferSize(int asyncBufferSize) {
      this.asyncBufferSize = asyncBufferSize;
      return this;
    }

    public Builder setBlocking(boolean blocking) {
      this.blocking = blocking;
      return this;
    }

    public LogAppenderConfig build() {
      return new LogAppenderConfig(name, dir, layout, rotate, asyncBufferSize, blocking);
    }
  }
}
