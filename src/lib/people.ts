export const GROUP_ORDER = ['Faculty', 'Researchers', 'Project Staff', 'Students', 'Alumni'];

export const DESIGNATIONS = [
  'Lab Director',
  'Principal Investigator',
  'Co-Principal Investigator',
  'Assistant Professor',
  'Associate Professor',
  'Professor',
  'Postdoctoral Fellow',
  'Senior Research Fellow (SRF)',
  'Junior Research Fellow (JRF)',
  'Research Scholar',
  'Project Associate',
  'Project Staff',
  'Graduate Researcher',
  'Undergraduate Researcher',
  'Research Intern',
  'Alumnus'
];

/** Sorts group names for display: faculty first, alumni last, unknown groups just before alumni. */
export function compareGroups(a: string, b: string) {
  const order = (group: string) => GROUP_ORDER.indexOf(group) + 1 || GROUP_ORDER.length - 0.5;
  return order(a) - order(b);
}
