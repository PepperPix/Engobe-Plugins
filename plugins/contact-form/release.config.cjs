module.exports = {
    extends: "semantic-release-monorepo",
    branches: ["main", { name: "beta", prerelease: true }],
    tagFormat: "contact-form-v${version}",
    plugins: [
        "@semantic-release/commit-analyzer",
        "@semantic-release/release-notes-generator",
        "@semantic-release/changelog",
        [
            "@droidsolutions-oss/semantic-release-update-file",
            {
                files: [{
                    path: ["Engobe.Plugin.ContactForm.nuspec"],
                    type: "xml",
                    replacements: [{ key: "version", value: "${nextRelease.version}" }]
                }]
            }
        ],
        require.resolve("./update-manifest-version.cjs"),
        "@droidsolutions-oss/semantic-release-nuget",
        [
            "@semantic-release/git",
            {
                assets: ["CHANGELOG.md", "Engobe.Plugin.ContactForm.nuspec", "plugin.yaml"],
                message: "chore(release): contact-form ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}"
            }
        ],
        "@semantic-release/github"
    ],
    projectPath: "Engobe.Plugin.ContactForm.nuspec",
    npmPublish: false
};
