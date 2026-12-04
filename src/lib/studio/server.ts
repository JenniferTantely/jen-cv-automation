import { join } from "node:path";
import { createStudio } from "./conversation";

export const studio = createStudio(join(process.cwd(), "content"), join(process.cwd(), ".studio"));
