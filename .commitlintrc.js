module.exports = {
	extends: ["@commitlint/config-conventional"],
	parserPreset: {
		parserOpts: {
			issuePrefixes: ["AD-"],
			headerPattern: /^[A-Z]+-[0-9]+/,
		},
	},
	rules: {
		"subject-empty": [2, "always"],
		"type-empty": [2, "always"],
		"type-case": [2, "always", "lower-case"],
	},
};
