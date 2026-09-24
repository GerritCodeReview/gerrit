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
  // Gerrit logs through Log4j2. Main is a pre-classpath springboard (default package, no imports),
  // so it points Flogger at the Log4j2 backend before GerritLauncher loads WEB-INF/lib. SLF4J needs
  // no property: with a single provider on the classpath it is discovered automatically.
  private static final String FLOGGER_LOG4J2 =
      "com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance";
  private static final Runtime.Version MIN_JAVA_VERSION = Runtime.Version.parse("25");

  // We don't do any real work here because we need to import
  // the archive lookup code and we cannot import a class in
  // the default package. So this is just a tiny springboard
  // to jump into the real main code.
  //

  public static void main(String[] argv) throws Exception {
    if (onSupportedJavaVersion()) {
      configureFloggerForLog4j2();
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

  private static void configureFloggerForLog4j2() {
    System.setProperty(
        FLOGGER_LOGGING_CONTEXT, "com.google.gerrit.server.logging.LoggingContext#getInstance");
    // Honoured only if unset, so an explicit -D on the command line still wins.
    if (System.getProperty(FLOGGER_BACKEND_PROPERTY) == null) {
      System.setProperty(FLOGGER_BACKEND_PROPERTY, FLOGGER_LOG4J2);
    }
  }

  private Main() {}
}
