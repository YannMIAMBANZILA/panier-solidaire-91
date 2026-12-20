// Conventional Commits. La portée reprend la clé du ticket Jira (ex. feat(PS91-16): ...).
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-case": [0],
    "subject-case": [0],
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};
