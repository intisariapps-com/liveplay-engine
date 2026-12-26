import {EmptyGameWorkspace} from './empty-workspace.tsx'
import {WarungBaksoWorkspace} from './warung-bakso/workspace.tsx'
import {resolveGameWorkspaceKind, buildGameMenuEntries, type GameMenuEntry, type WorkspaceKind} from './registry-meta.ts'

export {resolveGameWorkspaceKind, buildGameMenuEntries, WarungBaksoWorkspace, EmptyGameWorkspace}
export type {GameMenuEntry, WorkspaceKind}
