# Security

Report a suspected vulnerability through [GitHub private reporting](https://github.com/schuchard/prettier-schematic/security/advisories/new) if available. Otherwise contact the maintainer at schuchard.kevin@gmail.com. Do not post sensitive details in a public issue.

Include the package version, Node.js and Angular CLI versions, affected command, expected and actual behavior, and a minimal reproduction. Remove credentials and private source code.

Security fixes target the current 6.x line. Projects on older versions should follow the [migration instructions](README.md#migrate-from-510). Review generated scripts and Git hooks before committing them. Only install dependencies and run hooks in trusted workspaces.

For releases, check the root lockfile and compare the audit results of clean Angular applications before and after setup. Report issues in upstream build tools to the affected project. Do not force major dependency updates in consumer workspaces.
