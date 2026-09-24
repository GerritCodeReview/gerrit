load("@rules_java//java:defs.bzl", "java_binary", "java_library")

java_binary(
    name = "gerrit-main-class",
    main_class = "Main",
    visibility = ["//visibility:public"],
    runtime_deps = [":gerrit-main-class-lib"],
)

java_library(
    name = "gerrit-main-class-lib",
    srcs = ["Main.java"],
    visibility = ["//visibility:public"],
    deps = ["//java/com/google/gerrit/launcher"],
)
