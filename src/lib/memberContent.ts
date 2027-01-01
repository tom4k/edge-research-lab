import { DESIGNATIONS, GROUP_ORDER } from './people';
import { GalleryItem, Patent, Project } from './types';

// Server-only checks for what a Lab Member sends. Only the fields listed here are ever saved.

export class InvalidInputError extends Error {}

type Input = Record<string, unknown>;

function text(input: Input, key: string, label: string, max: number, required = false): string {
  const value = input[key] ?? '';
  if (typeof value !== 'string') throw new InvalidInputError(`${label} is not valid`);
  const trimmed = value.trim();
  if (required && !trimmed) throw new InvalidInputError(`${label} is required`);
  if (trimmed.length > max) throw new InvalidInputError(`${label} must be ${max} characters or shorter`);
  return trimmed;
}

function oneOf<T extends string>(input: Input, key: string, label: string, options: readonly T[]): T {
  const value = input[key] as T;
  if (!options.includes(value)) throw new InvalidInputError(`${label} is not valid`);
  return value;
}

function year(input: Input, key: string, label: string): string {
  const value = text(input, key, label, 4, true);
  if (!/^\d{4}$/.test(value)) throw new InvalidInputError(`${label} must be a year`);
  return value;
}

function webAddress(input: Input, key: string, label: string): string {
  const value = text(input, key, label, 1000);
  if (value && !(/^https?:\/\//i.test(value) && URL.canParse(value))) {
    throw new InvalidInputError(`${label} must start with https://`);
  }
  return value;
}

/** An uploaded image, or an image elsewhere on the web. */
function imageAddress(input: Input, key: string, label: string): string {
  const value = text(input, key, label, 1000);
  return /^\/uploads\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value) ? value : webAddress(input, key, label);
}

/** The member's own profile. Designation and group are left out: after the profile exists, an admin sets those. */
export function parseProfile(input: Input) {
  const email = text(input, 'email', 'Email', 254, true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InvalidInputError('Email is not valid');

  const image = imageAddress(input, 'image', 'Photo');
  if (!image) throw new InvalidInputError('Add your photo');

  const scholarUrl = webAddress(input, 'scholarUrl', 'Google Scholar link');
  if (!/^https?:\/\/scholar\.google\.[a-z.]+\/citations\?(.*&)?user=[\w-]+/i.test(scholarUrl)) {
    throw new InvalidInputError('Google Scholar link must look like https://scholar.google.com/citations?user=...');
  }

  const linkedin = text(input, 'linkedin', 'LinkedIn', 300, true);
  if (!/^(https?:\/\/)?([a-z]+\.)?linkedin\.com\/[^\s]+$/i.test(linkedin) && !/^@?(in\/)?[\p{L}\p{N}_-]+\/?$/u.test(linkedin)) {
    throw new InvalidInputError('LinkedIn must be a linkedin.com link or your LinkedIn handle');
  }

  return {
    name: text(input, 'name', 'Name', 200, true),
    email,
    interests: text(input, 'interests', 'Research interests', 1000, true),
    image,
    scholarUrl,
    linkedin
  };
}

/** A member's first profile, where they also give their designation and group. */
export const parseNewProfile = (input: Input) => ({
  ...parseProfile(input),
  role: oneOf(input, 'role', 'Designation', DESIGNATIONS),
  group: oneOf(input, 'group', 'Group', GROUP_ORDER)
});

export function parseProject(input: Input): Omit<Project, 'id'> {
  const tags = input.tags ?? [];
  if (!Array.isArray(tags) || tags.length > 20 || tags.some((tag) => typeof tag !== 'string' || tag.length > 60)) {
    throw new InvalidInputError('Use at most 20 short tags');
  }
  return {
    title: text(input, 'title', 'Title', 300, true),
    summary: text(input, 'summary', 'Summary', 5000),
    status: oneOf(input, 'status', 'Status', ['Ongoing', 'Completed', 'Planned']),
    lead: text(input, 'lead', 'Lead investigator', 200, true),
    funding: text(input, 'funding', 'Funding', 300),
    fundingAmount: text(input, 'fundingAmount', 'Funding amount', 100),
    start: year(input, 'start', 'Start year'),
    end: year(input, 'end', 'End year'),
    tags: tags.map((tag: string) => tag.trim()).filter(Boolean)
  };
}

export function parsePatent(input: Input): Omit<Patent, 'id'> {
  return {
    title: text(input, 'title', 'Title', 300, true),
    inventors: text(input, 'inventors', 'Inventors', 1000, true),
    patentNumber: text(input, 'patentNumber', 'Patent number', 100, true),
    jurisdiction: text(input, 'jurisdiction', 'Patent office', 200, true),
    year: year(input, 'year', 'Year'),
    status: oneOf(input, 'status', 'Status', ['Granted', 'Filed', 'Published', 'Pending']),
    summary: text(input, 'summary', 'Summary', 5000),
    url: webAddress(input, 'url', 'Patent link')
  };
}

export function parseGalleryItem(input: Input): Omit<GalleryItem, 'id'> {
  const imageUrl = imageAddress(input, 'imageUrl', 'Photo');
  if (!imageUrl) throw new InvalidInputError('Choose a photo first');
  const caption = text(input, 'caption', 'Caption', 1000);
  return { imageUrl, title: caption || 'Gallery Photo', caption, date: text(input, 'date', 'Date', 60) };
}
