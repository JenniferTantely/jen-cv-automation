import config from "../../../cv.config";

export const REPOSITORY_URL = config.repositoryUrl;
export const AUTHOR_NAME = config.author.name;

const { portfolioUrl, githubUrl, linkedinUrl } = config.author;

/** Where the name of the author leads: the first address that is configured. */
export const AUTHOR_URL = portfolioUrl ?? githubUrl ?? config.repositoryUrl;

export const AUTHOR_LINKS = { portfolio: portfolioUrl, github: githubUrl, linkedin: linkedinUrl };
