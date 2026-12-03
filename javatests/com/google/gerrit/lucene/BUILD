load("//tools/bzl:junit.bzl", "junit_tests")

junit_tests(
    name = "lucene_tests",
    size = "small",
    srcs = glob(["*Test.java"]),
    deps = [
        "//java/com/google/gerrit/index",
        "//java/com/google/gerrit/index:query_exception",
        "//java/com/google/gerrit/lucene",
        "//lib:guava",
        "//lib/lucene:lucene-analyzers-common",
        "//lib/lucene:lucene-core",
        "//lib/truth",
    ],
)
