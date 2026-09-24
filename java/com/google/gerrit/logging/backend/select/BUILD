load("@rules_java//java:defs.bzl", "java_library")

# Only the pgm/httpd/testing boundaries (and this seam's own tests) may pull the selector, which
# transitively references both concrete backends. Mirrors the backend_boundaries discipline so an
# arbitrary package can't reach both backends through :select.
package_group(
    name = "select_boundaries",
    packages = [
        "//java/com/google/gerrit/httpd/init",
        "//java/com/google/gerrit/pgm",
        "//java/com/google/gerrit/testing",
        "//javatests/com/google/gerrit/logging/backend/select",
    ],
)

# Single-WAR runtime backend selector. One of the documented boundaries allowed to reference both
# concrete backends (it wires whichever [log] backend selects). pgm / httpd/init / testing
# depend on this instead of a concrete backend.
java_library(
    name = "select",
    srcs = glob(["*.java"]),
    visibility = [":select_boundaries"],
    deps = [
        "//java/com/google/gerrit/logging/backend/api",
        "//java/com/google/gerrit/logging/backend/log4j1",
        "//java/com/google/gerrit/logging/backend/log4j2",
        "//lib:jgit",
        "//lib/guice",
    ],
)
