load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "layouts_tests",
    srcs = glob(["*.java"]),
    deps = [
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/logging/layouts",
        "//lib:junit",
        "//lib/truth",
    ],
)
