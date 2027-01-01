import { Project } from './types';

/** Newest start year first. Projects that start in the same year keep their order, which is last added first. */
export const latestFirst = (projects: Project[]) =>
  [...projects].sort((a, b) => (Number(b.start) || 0) - (Number(a.start) || 0));
