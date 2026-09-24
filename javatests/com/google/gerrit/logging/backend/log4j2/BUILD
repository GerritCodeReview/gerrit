load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "log4j2_tests",
    srcs = glob(
        ["*.java"],
        exclude = [
            "Log4j2ComponentPropertiesTest.java",
            "Log4j2ErrorLogWiringTest.java",
        ],
    ),
    deps = [
        "//java:gerrit-main-class-lib",
        "//java/com/google/gerrit/common:die",
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/logging/backend/log4j1",
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//java/com/google/gerrit/logging/layouts",
        "//java/com/google/gerrit/pgm/init",
        "//lib:junit",
        "//lib/log:log4j",
        "//lib/log:log4j2",
        "//lib/truth",
    ],
)

# Registration pin: needs the packaged log4j2.component.properties on the classpath, so it lives in
# its own target to keep log4j2.xml out of the other tests.
junit_tests(
    name = "component_properties_test",
    srcs = ["Log4j2ComponentPropertiesTest.java"],
    deps = [
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//lib:junit",
        "//lib/log:log4j2",
        "//lib/truth",
        "//resources:log4j-config",
    ],
)

# Boot-level wiring test: needs the real Log4j2 Flogger backend so an application log emitted through
# Flogger actually routes to the Log4j2 root logger and file appender. Selected here via jvm_flags
# (not FloggerInitializer, which installs the system backend), so it lives in its own target.
junit_tests(
    name = "error_log_wiring_test",
    srcs = ["Log4j2ErrorLogWiringTest.java"],
    jvm_flags = [
        "-Dflogger.backend_factory=com.google.common.flogger.backend.log4j2.Log4j2BackendFactory#getInstance",
    ],
    deps = [
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//java/com/google/gerrit/logging/layouts",
        "//lib:junit",
        "//lib/flogger:api",
        "//lib/log:log4j2",
        "//lib/truth",
    ],
)
