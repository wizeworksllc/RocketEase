/* Which workspaces a grant covers. Pure: the caller still checks live membership. */
export type Coverage = { allWorkspaces: boolean; workspaceIds: string[]; excludedWorkspaceIds: string[] };

export const coversWorkspace = (g: Coverage, workspaceId: string) => (g.allWorkspaces ? !g.excludedWorkspaceIds.includes(workspaceId) : g.workspaceIds.includes(workspaceId));
