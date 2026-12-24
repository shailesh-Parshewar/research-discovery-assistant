import { createWorkspaceSchema } from "./schema";
import { validateBody } from "./validateBodySchema";


export const sanitizeWorkspace = validateBody(createWorkspaceSchema)