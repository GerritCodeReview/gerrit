load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "select_tests",
    srcs = glob(["*.java"]),
    deps = [
        "//java/com/google/gerrit/logging/backend/select",
        "//lib:jgit",
        "//lib:junit",
        "//lib/truth",
    ],
)
