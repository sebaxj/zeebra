module.exports = {
	extends: ["@commitlint/config-conventional"],
	parserPreset: {
		parserOpts: {
			// issuePrefixes: ["AD-"],
			headerPattern: /[A-Z]+-[0-9]+/,
		},
	},
	rules: {
		"body-empty": [2, "never"],
	},
};
