load("@com_googlesource_gerrit_bazlets//tools:genrule2.bzl", "genrule2")
load("@rules_java//java:defs.bzl", "java_import")

java_import(
    name = "log4j-config",
    jars = [":log4j-config__jar"],
    visibility = ["//visibility:public"],
)

genrule2(
    name = "log4j-config__jar",
    # log4j2.xml is the active Log4j2 backend's default config; log4j.properties is kept
    # only for the (inert) reload4j left on the classpath for the frozen org.apache.log4j leaves.
    srcs = [
        "log4j.properties",
        "log4j2.component.properties",
        "log4j2.xml",
    ],
    outs = ["log4j-config.jar"],
    cmd = " && ".join([
        "cp $(execpath log4j.properties) $$TMP/log4j.properties",
        "cp $(execpath log4j2.component.properties) $$TMP/log4j2.component.properties",
        "cp $(execpath log4j2.xml) $$TMP/log4j2.xml",
        "cd $$TMP",
        "TZ=UTC touch -t 198001010000 log4j.properties log4j2.component.properties log4j2.xml",
        "TZ=UTC zip -X9q $$ROOT/$@ log4j.properties log4j2.component.properties log4j2.xml",
    ]),
)
