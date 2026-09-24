load("@rules_java//java:defs.bzl", "java_library")

# Dependency guard: only the injector/bootstrap boundaries may wire in the concrete
# backend. Everything else depends on the neutral seams (logging/backend/api).
package_group(
    name = "backend_boundaries",
    packages = [
        "//java/com/google/gerrit/httpd/init",
        "//java/com/google/gerrit/logging/backend/select",
        "//java/com/google/gerrit/pgm",
        "//java/com/google/gerrit/testing",
        "//javatests/com/google/gerrit/logging/backend/log4j2",
    ],
)

# Log4j 2.x implementation of the logging seams. One of the documented targets allowed
# to reference the concrete backend (org.apache.logging.log4j.*).
java_library(
    name = "log4j2",
    srcs = glob(["*.java"]),
    visibility = [":backend_boundaries"],
    deps = [
        "//java/com/google/gerrit/common:annotations",
        "//java/com/google/gerrit/common:die",
        "//java/com/google/gerrit/logging/backend/api",
        "//lib:guava",
        "//lib/flogger:api",
        "//lib/guice",
        "//lib/log:log4j2",
    ],
)
