load("@rules_java//java:defs.bzl", "java_library")

java_library(
    name = "api",
    data = ["//lib:LICENSE-slf4j"],
    visibility = [
        "//lib:__pkg__",
        "//plugins:__pkg__",
    ],
    exports = ["@external_deps//:org_slf4j_slf4j_api"],
)

java_library(
    name = "ext",
    data = ["//lib:LICENSE-slf4j"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:org_slf4j_slf4j_ext"],
)

java_library(
    name = "slf4j-log4j2-bridge",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = ["//visibility:public"],
    # SLF4J -> Log4j2 bridge (routes jgit/mina SLF4J logging to the active Log4j2 backend).
    exports = ["@external_deps//:org_apache_logging_log4j_log4j_slf4j2_impl"],
    runtime_deps = [":log4j2"],
)

java_library(
    name = "jcl-over-slf4j",
    data = ["//lib:LICENSE-slf4j"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:org_slf4j_jcl_over_slf4j"],
)

java_library(
    name = "json-smart",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:net_minidev_json_smart"],
)

# Log4j 2.x backend library. Confined to the Log4j2 seam implementation leaf and
# its tests; application code uses the neutral logging seams (Flogger).
package_group(
    name = "log4j2_users",
    packages = [
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//javatests/com/google/gerrit/logging/backend/log4j2",
    ],
)

java_library(
    name = "log4j2",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = [":log4j2_users"],
    exports = [
        "@external_deps//:org_apache_logging_log4j_log4j_api",
        "@external_deps//:org_apache_logging_log4j_log4j_core",
    ],
)
