load("@rules_java//java:defs.bzl", "java_library")

# Dependency guard: only the injector/bootstrap boundaries may wire in the concrete
# backend. Everything else depends on the neutral seams (logging/backend/api) instead.
# Adding a new package here should be a deliberate, reviewed decision.
package_group(
    name = "backend_boundaries",
    packages = [
        "//java/com/google/gerrit/httpd/init",  # WebAppInitializer (WAR sys-injector)
        "//java/com/google/gerrit/logging/backend/select",
        "//java/com/google/gerrit/pgm",  # Daemon / Init (standalone + bootstrap)
        "//java/com/google/gerrit/testing",  # InMemoryModule (in-memory test injector)
        "//javatests/com/google/gerrit/logging/backend/log4j1",  # this backend's own tests
        "//javatests/com/google/gerrit/logging/backend/log4j2",  # cross-backend parity test
    ],
)

# Log4j 1.x (reload4j) implementation of the logging seams. This is one of the two
# documented targets allowed to reference the concrete backend (org.apache.log4j.*).
java_library(
    name = "log4j1",
    srcs = glob(["*.java"]),
    visibility = [":backend_boundaries"],
    deps = [
        "//java/com/google/gerrit/common:annotations",
        "//java/com/google/gerrit/common:die",
        "//java/com/google/gerrit/logging/backend/api",
        "//lib/flogger:api",
        "//lib/guice",
        "//lib/log:log4j",
    ],
)
