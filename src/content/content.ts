import data from './content.json'

export const { profile, projects, aboutProse, socials, contact, trajectory, education } = data
export const cvPdf: string | null = data.cvPdf
export type Project = (typeof projects)[number]
