// Module-level handoff for files dropped anywhere on the site.
// GlobalDropZone stages the files and routes to the right tool; the target
// tool's FileDropZone picks them up on mount (or via the custom event when
// the route does not change). File objects cannot survive a router.push via
// URL/sessionStorage, so they live in memory for this handoff only.

export const STAGED_FILES_EVENT = 'dexpdf:staged-files'

let stagedFiles = null

export function stageFiles(files) {
  stagedFiles = files && files.length ? [...files] : null
}

export function takeStagedFiles() {
  const files = stagedFiles
  stagedFiles = null
  return files
}

export function peekStagedFiles() {
  return stagedFiles
}
