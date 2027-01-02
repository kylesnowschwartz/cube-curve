# 9. The site is deployed by hand from a local build

Status: accepted, 2027-01-01

## Context

The site is a folder of static files on Netlify. The data files are not in
the repository ([record 8](0008-17lands-data.md)), and the WebAssembly module
needs the Blood compiler to build.

## Decision

`just deploy` builds the module and uploads the local `web` folder, data
files included, to Netlify. Netlify is not connected to the GitHub
repository.

## Rejected

- **Build on Netlify from each push.** The build would have no data files and
  no Blood compiler.
- **A scheduled job that downloads the data and deploys.** The usage
  guidelines of 17Lands discourage automated downloads without permission.
- **Commit the data files.** They would be in the public history for good,
  also if 17Lands asks us to remove them.

## Consequences

- A push does not change the site. The changes go live with the next
  `just deploy`.
- A deploy costs 15 Netlify credits, and the Free plan has 300 each month.
  Deploys are therefore made in batches: one at the end of a session, or on
  request.
- The site can differ from `main` when a deploy is forgotten.
