load("@rules_java//java:defs.bzl", "java_library")

java_library(
    name = "api",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = ["//visibility:public"],
    exports = [
        "@external_deps//:com_google_flogger_flogger",
        "@external_deps//:com_google_flogger_flogger_system_backend",
        "@external_deps//:com_google_flogger_google_extensions",
    ],
    # keep the Log4j2 Flogger backend off the compile classpath so log4j2 does not leak into every
    # logging target; it is wired at runtime via -Dflogger.backend_factory.
    runtime_deps = [
        "@external_deps//:com_google_flogger_flogger_log4j2_backend",
        "@external_deps//:com_google_flogger_flogger_log4j_backend",
    ],
)
