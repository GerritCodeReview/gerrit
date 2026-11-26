load("@rules_java//java:defs.bzl", "java_binary", "java_library")
load("//tools:nongoogle.bzl", "GUAVA_DOC_URL")
load("//tools/bzl:javadoc.bzl", "java_doc")

_DOC_VERS = "6.1.0.202203080745-r"

JGIT_DOC_URL = "https://archive.eclipse.org/jgit/site/" + _DOC_VERS + "/apidocs"

<<<<<<< HEAD   (1c67a5828537b831bd2e6acbc3ef2522ee2cfe85 Merge branch 'stable-3.12' into stable-3.13)
||||||| BASE   (435b355ba9cba93e3385a77488e204185c5d0237 Merge "Indent markdown lists on the list element")
GUAVA_VERSION = "33.5.0-jre"

GUAVA_DOC_URL = "https://guava.dev/releases/" + GUAVA_VERSION + "/api/docs/"

=======
GUAVA_VERSION = "33.8.0-jre"

GUAVA_DOC_URL = "https://guava.dev/releases/" + GUAVA_VERSION + "/api/docs/"

>>>>>>> CHANGE (3365fa5731496ec7cc01304c68aabee1c30c22ef Bump Guava to 33.8.0-jre)
java_binary(
    name = "extension-api",
    main_class = "Dummy",
    visibility = ["//visibility:public"],
    runtime_deps = [":lib"],
)

java_library(
    name = "lib",
    visibility = ["//visibility:public"],
    exports = [
        ":api",
        "//lib:guava",
        "//lib:servlet-api",
        "//lib/guice",
        "//lib/guice:guice-assistedinject",
        "//lib/guice:guice-servlet",
    ],
)

java_library(
    name = "api",
    srcs = glob(["**/*.java"]),
    visibility = ["//visibility:public"],
    deps = [
        "//java/com/google/gerrit/common:annotations",
        "//lib:guava",
        "//lib:servlet-api",
        "//lib/auto:auto-value-annotations",
        "//lib/errorprone:annotations",
        "//lib/guice",
        "//lib/guice:guice-assistedinject",
    ],
)

java_doc(
    name = "extension-api-javadoc",
    external_docs = [
        JGIT_DOC_URL,
        GUAVA_DOC_URL,
    ],
    libs = [":api"],
    pkgs = ["com.google.gerrit.extensions"],
    title = "Gerrit Review Extension API Documentation",
    visibility = ["//visibility:public"],
)
