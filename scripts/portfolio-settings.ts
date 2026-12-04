// Prints the portfolio settings of cv.config.ts for the "Portfolio PDFs" workflow, as
// GitHub Actions outputs.
import config from "../cv.config";

const { portfolio } = config;
const outputs: Record<string, string> = portfolio
  ? { enabled: "true", repository: portfolio.repository, branch: portfolio.branch }
  : { enabled: "false" };

for (const [name, value] of Object.entries(outputs)) console.log(`${name}=${value}`);
