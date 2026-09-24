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

# SLF4J -> Log4j 1.x (reload4j) bridge. Bundled alongside the Log4j2 bridge in the single-WAR
# dual-backend prototype; SLF4J 2.0.9+ selects between them via -Dslf4j.provider (set by Main
# from [logging] backend), so both can coexist without a multiple-provider warning.
java_library(
    name = "slf4j-reload4j-bridge",
    data = ["//lib:LICENSE-slf4j"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:org_slf4j_slf4j_reload4j"],
)

java_library(
    name = "jcl-over-slf4j",
    data = ["//lib:LICENSE-slf4j"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:org_slf4j_jcl_over_slf4j"],
)

# Import/dependency guard: only these packages may depend on the raw Log4j 1.x (reload4j)
# library directly. New entries mean new org.apache.log4j.* usage outside the seams and
# should be a deliberate, reviewed decision (most app code depends on the neutral
# //java/com/google/gerrit/logging/backend/api seams instead). The remaining in-tree
# consumers are the backend leaf, the frozen plugin-API leaves (PluginLogFile, JsonLayout)
# and SystemLog (removed at Phase 5), plus tests and the re-exporting plugin-api.
package_group(
    name = "log4j_users",
    packages = [
        "//java/com/google/gerrit/acceptance",
        "//java/com/google/gerrit/git",
        "//java/com/google/gerrit/logging/backend/log4j1",
        "//java/com/google/gerrit/server",
        "//java/com/google/gerrit/util/logging",
        "//javatests/com/google/gerrit/common",
        "//javatests/com/google/gerrit/logging/backend/log4j1",
        "//javatests/com/google/gerrit/logging/backend/log4j2",  # cross-backend parity test
        "//javatests/com/google/gerrit/mail",
        "//plugins",
    ],
)

java_library(
    name = "log4j",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = [":log4j_users"],
    exports = ["@external_deps//:ch_qos_reload4j_reload4j"],
)

java_library(
    name = "json-smart",
    data = ["//lib:LICENSE-Apache2.0"],
    visibility = ["//visibility:public"],
    exports = ["@external_deps//:net_minidev_json_smart"],
)

# Log4j 2.x backend, added in Phase 2 alongside reload4j (not yet shipped/selected).
# Confined to the Log4j2 seam implementation leaf and its tests, mirroring the
# :log4j (reload4j) guard.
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
