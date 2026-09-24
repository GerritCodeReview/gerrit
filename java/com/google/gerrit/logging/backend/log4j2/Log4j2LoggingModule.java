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

package com.google.gerrit.logging.backend.log4j2;

import com.google.gerrit.logging.backend.api.LogFileAppenderFactory;
import com.google.gerrit.logging.backend.api.LogLevelController;
import com.google.gerrit.logging.backend.api.LoggerAppenderBinder;
import com.google.gerrit.logging.backend.api.LoggingBootstrap;
import com.google.gerrit.logging.backend.api.StructuredLogEmitter;
import com.google.inject.AbstractModule;

/**
 * Binds the logging seams to their Log4j 2.x implementations.
 *
 * <p>Installed at the sys-injector boundaries (`Daemon`, `WebAppInitializer`, `InMemoryModule`);
 * `Init` wires the bootstrap directly through the pre-Guice path. Application libraries depend only
 * on the seam interfaces.
 */
public final class Log4j2LoggingModule extends AbstractModule {
  @Override
  protected void configure() {
    bind(LogFileAppenderFactory.class).to(Log4j2LogFileAppenderFactory.class);
    bind(LoggerAppenderBinder.class).to(Log4j2LoggerAppenderBinder.class);
    bind(StructuredLogEmitter.class).to(Log4j2StructuredLogEmitter.class);
    bind(LogLevelController.class).to(Log4j2LogLevelController.class);
    bind(LoggingBootstrap.class).to(Log4j2LoggingBootstrap.class);
  }
}
