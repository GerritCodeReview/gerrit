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

import com.google.gerrit.logging.backend.api.LogAppenderConfig;
import com.google.gerrit.logging.backend.api.LogAppenderHandle;
import com.google.gerrit.logging.backend.api.LoggerAppenderBinder;
import com.google.inject.Singleton;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.apache.logging.log4j.core.Appender;
import org.apache.logging.log4j.core.config.AbstractConfiguration;
import org.apache.logging.log4j.core.config.Configuration;
import org.apache.logging.log4j.core.config.LoggerConfig;

/**
 * Log4j 2.x implementation of {@link LoggerAppenderBinder}.
 *
 * <p>Bindings are kept as data (which logger(s) get which appender) and re-applied by a single
 * contribution registered with {@link Log4j2ProgrammaticLogRegistry}, so a {@code reconfigure()} —
 * SSH {@code reset}, {@code monitorInterval}, remote reload — rebuilds the GC/plugin appenders
 * instead of dropping them.
 *
 * <p>Concurrency: mutators take this monitor only to update the spec map and publish an immutable
 * {@link #snapshot}, then call {@link #register} <em>after releasing the monitor</em>. {@link
 * #applyAll} reads the snapshot lock-free. This matters because {@code applyAll} runs inside {@code
 * doConfigure()} while the reconfiguring thread (the {@code monitorInterval} watcher or the SSH
 * {@code reset} thread) holds the log4j2 config lock: if {@code applyAll} also took this monitor
 * while a mutator held this monitor and awaited {@code reconfigure()}'s config lock, the two would
 * deadlock (AB-BA). The published contribution is idempotent and left registered — {@code applyAll}
 * is a no-op once every binding is detached — which also avoids racing an emptiness check against a
 * concurrent mutator now that {@code register()} runs outside the monitor.
 */
@Singleton
public final class Log4j2LoggerAppenderBinder implements LoggerAppenderBinder {
  private static final String BINDER_KEY = "binder";

  /** A binding: one async appender (a plugin/request log) on one or more loggers. */
  private record Binding(LogAppenderConfig config, boolean async, Set<String> loggerNames) {}

  // working spec, keyed by appender name (config.name()); guarded by this monitor.
  private final Map<String, Binding> bindings = new LinkedHashMap<>();

  // immutable copy of bindings.values(), republished under the monitor on every change and read
  // lock-free by applyAll (see class doc).
  private volatile List<Binding> snapshot = List.of();

  @Override
  public LogAppenderHandle addIfAbsent(String loggerName, LogAppenderConfig config) {
    boolean changed;
    synchronized (this) {
      Binding existing = bindings.get(config.name());
      if (existing != null && existing.loggerNames().contains(loggerName)) {
        changed = false; // idempotent: already routed
      } else {
        Set<String> names = new LinkedHashSet<>();
        if (existing != null) {
          names.addAll(existing.loggerNames());
        }
        names.add(loggerName);
        bindings.put(config.name(), new Binding(config, /* async= */ true, Set.copyOf(names)));
        republishSnapshot();
        changed = true;
      }
    }
    if (changed) {
      register();
    }
    return handleFor(new LinkedHashSet<>(Set.of(loggerName)));
  }

  @Override
  public void detach(String loggerName) {
    boolean changed = false;
    synchronized (this) {
      for (Map.Entry<String, Binding> e : new ArrayList<>(bindings.entrySet())) {
        Binding binding = e.getValue();
        if (!binding.loggerNames().contains(loggerName)) {
          continue;
        }
        changed = true;
        Set<String> names = new LinkedHashSet<>(binding.loggerNames());
        names.remove(loggerName);
        if (names.isEmpty()) {
          bindings.remove(e.getKey());
        } else {
          bindings.put(
              e.getKey(), new Binding(binding.config(), binding.async(), Set.copyOf(names)));
        }
      }
      if (changed) {
        republishSnapshot();
      }
    }
    if (changed) {
      register();
    }
  }

  // called under this monitor.
  private void republishSnapshot() {
    snapshot = List.copyOf(bindings.values());
  }

  // idempotent: registers the (single) binder contribution and reconfigures to apply the current
  // snapshot now. Must run outside this monitor (see class doc).
  private void register() {
    Log4j2ProgrammaticLogRegistry.get().put(BINDER_KEY, this::applyAll);
  }

  // not synchronized: runs under the log4j2 config lock during doConfigure() and must not contend
  // for this monitor (see class doc). Reads the immutable published snapshot.
  private void applyAll(AbstractConfiguration cfg) {
    // clear each target logger once, then attach every binding's appender, so two appenders on the
    // same logger (a plugin's text + JSON logs) coexist instead of the second clobbering the first.
    Map<String, LoggerConfig> cleared = new LinkedHashMap<>();
    for (Binding binding : snapshot) {
      Appender file =
          Log4j2Appenders.fileAppender(
              cfg,
              binding.config(),
              binding.async() ? binding.config().name() + ".file" : binding.config().name());
      Appender attach = binding.async() ? Log4j2Appenders.async(cfg, binding.config(), file) : file;
      for (String loggerName : binding.loggerNames()) {
        LoggerConfig lc =
            cleared.computeIfAbsent(
                loggerName,
                name -> {
                  LoggerConfig created = getOrCreateLoggerConfig(cfg, name);
                  Log4j2Appenders.removeAllAppenders(created);
                  created.setAdditive(false);
                  return created;
                });
        lc.addAppender(attach, null, null);
      }
    }
  }

  private LogAppenderHandle handleFor(Set<String> loggerNames) {
    // these logs emit via emit(loggerName, ...), which resolves the live config. close() just
    // detaches the logger(s).
    return new Log4j2LogAppenderHandle(
        /* appenderName= */ null, () -> loggerNames.forEach(this::detach));
  }

  private static LoggerConfig getOrCreateLoggerConfig(Configuration cfg, String loggerName) {
    LoggerConfig lc = cfg.getLoggerConfig(loggerName);
    if (!lc.getName().equals(loggerName)) {
      lc = new LoggerConfig(loggerName, null, false);
      cfg.addLogger(loggerName, lc);
    }
    return lc;
  }
}
