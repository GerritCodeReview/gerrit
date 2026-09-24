load("@rules_java//java:defs.bzl", "java_library")

# Backend-neutral logging seam vocabulary; concrete backends live in sibling packages.
java_library(
    name = "api",
    srcs = glob(["*.java"]),
    visibility = ["//visibility:public"],
)
