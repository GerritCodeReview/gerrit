load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "log4j1_tests",
    srcs = glob(["*.java"]),
    deps = [
        "//java:gerrit-main-class-lib",
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/logging/backend/log4j1",
        "//java/com/google/gerrit/logging/layouts",
        "//java/com/google/gerrit/pgm/init",
        "//java/com/google/gerrit/util/logging:timestamp-formatter",
        "//lib:junit",
        "//lib/log:log4j",
        "//lib/truth",
    ],
)
