load("@rules_java//java:defs.bzl", "java_library")

# Log4j 1.x (reload4j) implementation of the logging seams. This is one of the two
# documented targets allowed to reference the concrete backend (org.apache.log4j.*).
java_library(
    name = "log4j1",
    srcs = glob(["*.java"]),
    visibility = ["//visibility:public"],
    deps = [
        "//java/com/google/gerrit/common:annotations",
        "//java/com/google/gerrit/common:die",
        "//java/com/google/gerrit/logging/backend/api",
        "//lib/flogger:api",
        "//lib/guice",
        "//lib/log:log4j",
    ],
)
