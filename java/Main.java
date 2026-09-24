// Copyright (C) 2009 The Android Open Source Project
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

@SuppressWarnings("DefaultPackage")
public final class Main {
  private static final String FLOGGER_BACKEND_PROPERTY = "flogger.backend_factory";
  private static final String FLOGGER_LOGGING_CONTEXT = "flogger.logging_context";
  private static final String SLF4J_PROVIDER_PROPERTY = "slf4j.provider";
  // Prototype single-WAR dual backend: both stacks are bundled and the active one is selected at
  // runtime from [log] backend. Main is a pre-classpath springboard (default package, no
  // imports), so it reads the site's gerrit.config directly and sets the two classload-time knobs
  // (flogger backend factory + SLF4J provider) before GerritLauncher loads WEB-INF/lib.
  private static final String FLOGGER_LOG4J1 =
      "com.google.common.flogger.backend.log4j.Log4jBackendFactory#getInstance";
  private static final String FLOGGER_LOG4J2 =
      "com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance";
  private static final String SLF4J_LOG4J1 = "org.slf4j.reload4j.Reload4jServiceProvider";
  private static final String SLF4J_LOG4J2 = "org.apache.logging.slf4j.SLF4JServiceProvider";
  private static final Runtime.Version MIN_JAVA_VERSION = Runtime.Version.parse("25");

  // We don't do any real work here because we need to import
  // the archive lookup code and we cannot import a class in
  // the default package. So this is just a tiny springboard
  // to jump into the real main code.
  //

  public static void main(String[] argv) throws Exception {
    if (onSupportedJavaVersion()) {
      configureLoggingBackend(argv);
      com.google.gerrit.launcher.GerritLauncher.main(argv);

    } else {
      System.exit(1);
    }
  }

  private static boolean onSupportedJavaVersion() {
    Runtime.Version version = Runtime.version();
    if (version.compareTo(MIN_JAVA_VERSION) >= 0) {
      return true;
    }
    System.err.println("fatal: Gerrit Code Review requires Java " + MIN_JAVA_VERSION + " or later");
    System.err.println("       (trying to run on Java " + version + ")");
    return false;
  }

  private static void configureLoggingBackend(String[] argv) {
    System.setProperty(
        FLOGGER_LOGGING_CONTEXT, "com.google.gerrit.server.logging.LoggingContext#getInstance");

    boolean log4j2 = "log4j2".equalsIgnoreCase(readLoggingBackend(argv));
    // Each is honoured only if unset, so an explicit -D on the command line still wins.
    if (System.getProperty(FLOGGER_BACKEND_PROPERTY) == null) {
      System.setProperty(FLOGGER_BACKEND_PROPERTY, log4j2 ? FLOGGER_LOG4J2 : FLOGGER_LOG4J1);
    }
    if (System.getProperty(SLF4J_PROVIDER_PROPERTY) == null) {
      System.setProperty(SLF4J_PROVIDER_PROPERTY, log4j2 ? SLF4J_LOG4J2 : SLF4J_LOG4J1);
    }
  }

  // Reads [log] backend from <site>/etc/gerrit.config, where <site> comes from -d/--site-path
  // or the GERRIT_SITE env. Returns "log4j1" (the default) when unset or unreadable. Minimal INI
  // scan (no jgit on the pre-classpath springboard) that mirrors jgit for the common value forms;
  // an explicit -Dflogger.backend_factory / -Dslf4j.provider always wins for anything exotic.
  private static String readLoggingBackend(String[] argv) {
    String site = null;
    for (int i = 0; i + 1 < argv.length && site == null; i++) {
      if (argv[i].equals("-d") || argv[i].equals("--site-path")) {
        site = argv[i + 1];
      }
    }
    if (site == null) {
      site = System.getenv("GERRIT_SITE");
    }
    if (site == null) {
      return "log4j1";
    }
    String[] backend = {"log4j1"};
    scanConfig(
        java.nio.file.Paths.get(site, "etc", "gerrit.config"),
        backend,
        new java.util.HashSet<java.nio.file.Path>());
    return backend[0];
  }

  // Scans a gerrit.config file for [log] backend, following git-config [include] path
  // directives (later values win) so the result matches jgit's Config, which expands includes.
  // [includeIf] conditions are not evaluated here; a site relying on them should set
  // -Dflogger.backend_factory / -Dslf4j.provider explicitly (which always win). backend[0] carries
  // the running value; seen guards against include cycles.
  private static void scanConfig(
      java.nio.file.Path cfg, String[] backend, java.util.Set<java.nio.file.Path> seen) {
    java.nio.file.Path abs;
    try {
      abs = cfg.toRealPath();
    } catch (java.io.IOException e) {
      return; // missing or unreadable file
    }
    if (!seen.add(abs)) {
      return; // include cycle
    }
    java.util.List<String> lines;
    try {
      lines = java.nio.file.Files.readAllLines(abs);
    } catch (java.io.IOException e) {
      return;
    }
    String section = "";
    for (String raw : lines) {
      String line = raw.trim();
      if (line.isEmpty() || line.startsWith("#") || line.startsWith(";")) {
        continue;
      }
      if (line.startsWith("[")) {
        int close = line.indexOf(']');
        section = (close > 0 ? line.substring(0, close + 1) : line).replaceAll("\\s", "");
      } else if (section.equalsIgnoreCase("[log]") && matchesKey(line, "backend")) {
        backend[0] = cleanValue(line.substring(line.indexOf('=') + 1));
      } else if (section.equalsIgnoreCase("[include]") && matchesKey(line, "path")) {
        String path = cleanValue(line.substring(line.indexOf('=') + 1));
        if (!path.isEmpty()) {
          java.nio.file.Path inc;
          if (path.startsWith("~/")) {
            inc =
                java.nio.file.Paths.get(System.getProperty("user.home")).resolve(path.substring(2));
          } else {
            java.nio.file.Path p = java.nio.file.Paths.get(path);
            inc = (p.isAbsolute() || abs.getParent() == null) ? p : abs.getParent().resolve(p);
          }
          scanConfig(inc, backend, seen);
        }
      }
    }
  }

  private static boolean matchesKey(String line, String key) {
    int eq = line.indexOf('=');
    return eq > 0 && line.substring(0, eq).replaceAll("\\s", "").equalsIgnoreCase(key);
  }

  // Extracts a git-config value the way jgit does for the forms we care about: a double-quoted
  // value yields its quoted content (inline #/; are literal inside quotes); otherwise the value is
  // truncated at the first #/; comment. Keeps Main's read in agreement with the seam's
  // Config.getString so the two never disagree on a plain or quoted backend value.
  private static String cleanValue(String raw) {
    String value = raw.trim();
    if (value.startsWith("\"")) {
      int end = value.indexOf('"', 1);
      return end > 0 ? value.substring(1, end) : value.substring(1);
    }
    for (int i = 0; i < value.length(); i++) {
      char c = value.charAt(i);
      if (c == '#' || c == ';') {
        return value.substring(0, i).trim();
      }
    }
    return value;
  }

  private Main() {}
}
