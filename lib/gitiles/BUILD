load("@rules_java//java:defs.bzl", "java_library")

# Gitiles' third-party dependencies are declared by the gitiles module itself
# and are pulled # in transitively through the servlet target, so they are no
# longer re-wrapped here. See tools/java_deps.MODULE.bazel.
java_library(
    name = "gitiles",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = ["//visibility:public"],
    exports = ["@gitiles//java/com/google/gitiles:servlet"],
)
