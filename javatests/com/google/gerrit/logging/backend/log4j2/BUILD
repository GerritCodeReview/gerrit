load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "log4j2_tests",
    srcs = glob(["*.java"]),
    deps = [
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/logging/backend/log4j1",
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//java/com/google/gerrit/logging/layouts",
        "//lib:junit",
        "//lib/log:log4j",
        "//lib/log:log4j2",
        "//lib/truth",
    ],
)
