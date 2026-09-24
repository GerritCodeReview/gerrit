load("@rules_java//java:defs.bzl", "java_library")

# Backend-neutral timestamp formatter, carved into its own leaf so backend-free
# consumers (the logging/layouts package) can use it without pulling in a logging
# backend. Re-exported from :logging so existing consumers are unaffected.
java_library(
    name = "timestamp-formatter",
    srcs = ["LogTimestampFormatter.java"],
    visibility = ["//visibility:public"],
)

java_library(
    name = "logging",
    srcs = glob(
        ["*.java"],
        exclude = ["LogTimestampFormatter.java"],
    ),
    visibility = ["//visibility:public"],
    exports = [":timestamp-formatter"],
    deps = [
        ":timestamp-formatter",
        "//lib:gson",
        "//lib/errorprone:annotations",
        "//lib/flogger:api",
        "//lib/log:log4j",
    ],
)
