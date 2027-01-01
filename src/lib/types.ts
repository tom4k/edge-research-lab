export type UserRole = 'superadmin' | 'admin' | 'member';

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  /** The People entry a Lab Member may edit. */
  personId?: string | null;
  /** A new Lab Member who still has to create their People entry. */
  canCreateProfile?: boolean;
  createdAt: string;
}

export interface PageVisibilityMap {
  research: boolean;
  people: boolean;
  publications: boolean;
  patents?: boolean;
  gallery?: boolean;
  projects: boolean;
  news: boolean;
  recruitment?: boolean;
  contact: boolean;
}

export interface LabSettings {
  labName: string;
  shortName: string;
  subtitle: string;
  tagline: string;
  heroTitle: string;
  heroDescription: string;
  description: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  themePreset?: string;
  themeMode?: 'dark' | 'light';
  activePages: PageVisibilityMap;
}

export interface StatItem {
  value: string;
  label: string;
}

export interface ResearchArea {
  id: string;
  title: string;
  icon: string;
  description: string;
  tags: string[];
}

export interface Person {
  id: string;
  name: string;
  role: string;
  group: string;
  bio?: string;
  interests: string;
  email: string;
  image?: string;
  scholarUrl?: string;
  orcid?: string;
  dblpId?: string;
  linkedin?: string;
  /** Only in the CMS, not on the website. Sent to admins only. */
  hidden?: boolean;
}

export interface Publication {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: string;
  type: string;
  doi?: string;
  url?: string;
  featured?: boolean;
  isLabRelevant?: boolean;
  externalId?: string;
  personId?: string;
  /** YYYY-MM-DD, set when the paper is added. */
  addedAt?: string;
}

export interface Patent {
  id: string;
  title: string;
  inventors: string;
  patentNumber: string;
  jurisdiction: string;
  year: string;
  status: 'Granted' | 'Filed' | 'Published' | 'Pending';
  summary?: string;
  url?: string;
  /** YYYY-MM-DD, set when the patent is added. */
  addedAt?: string;
  /** The Lab Member who added it. */
  personId?: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  status: string;
  lead: string;
  funding: string;
  /** As typed, with its currency. Empty when not given. */
  fundingAmount?: string;
  start: string;
  end: string;
  tags: string[];
  /** The Lab Member who added it. */
  personId?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  link?: string;
}

export interface GalleryItem {
  id: string;
  imageUrl: string;
  title?: string;
  caption?: string;
  category?: string;
  date?: string;
  /** The Lab Member who added it. */
  personId?: string;
}

export interface LabData {
  /** Rises with every saved change. See contentStore.ts. */
  version?: number;
  /** True when hidden people are in `people`. Without it, a save leaves hidden people alone. */
  includesHidden?: boolean;
  settings: LabSettings;
  stats: StatItem[];
  research: ResearchArea[];
  people: Person[];
  publications: Publication[];
  patents: Patent[];
  gallery?: GalleryItem[];
  projects: Project[];
  news: NewsItem[];
}
