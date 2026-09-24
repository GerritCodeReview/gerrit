load("@rules_java//java:defs.bzl", "java_library")

# Backend-neutral log layouts (pure GerritLayout formatters). No logging-backend
# dependency: depends only on the seam api, the neutral timestamp formatter, and Gson.
java_library(
    name = "layouts",
    srcs = glob(["*.java"]),
    visibility = ["//visibility:public"],
    deps = [
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/util/logging:timestamp-formatter",
        "//lib:gson",
    ],
)
