load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "sshd_tests",
    srcs = glob(["**/*.java"]),
    deps = [
        "//java/com/google/gerrit/entities",
        "//java/com/google/gerrit/extensions:api",
        "//java/com/google/gerrit/server",
        "//java/com/google/gerrit/sshd",
        "//java/com/google/gerrit/testing:gerrit-test-util",
        "//lib:jgit",
        "//lib/log:log4j",
        "//lib/mina:sshd",
        "//lib/mockito",
        "//lib/truth",
    ],
)
