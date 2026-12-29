import {EmptyGameWorkspace} from './empty-workspace.tsx'
import {GenericGameWorkspace} from './generic-workspace.tsx'
import {WarungBaksoWorkspace} from './warung-bakso/workspace.tsx'
import {PanjatPinangWorkspace} from './panjat-pinang/workspace.tsx'
import {resolveGameWorkspaceKind, buildGameMenuEntries, type GameMenuEntry, type WorkspaceKind} from './registry-meta.ts'

export {resolveGameWorkspaceKind, buildGameMenuEntries, WarungBaksoWorkspace, PanjatPinangWorkspace, GenericGameWorkspace, EmptyGameWorkspace}
export type {GameMenuEntry, WorkspaceKind}
