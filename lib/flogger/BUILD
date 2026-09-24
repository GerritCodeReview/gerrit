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
    # the concrete backend is selected at runtime (-Dflogger.backend_factory); keep it off the
    # compile classpath so log4j does not leak into every logging target. Prototype: bundle BOTH
    # flogger backends so a single WAR can route flogger to either Log4j 1.x or Log4j2.
    runtime_deps = [
        "@external_deps//:com_google_flogger_flogger_log4j2_backend",
        "@external_deps//:com_google_flogger_flogger_log4j_backend",
    ],
)
