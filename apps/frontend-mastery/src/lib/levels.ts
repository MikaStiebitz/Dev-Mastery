/** Addresses of the pages that name a level or a course. Every one ends in a slash (the export's canonical form). */
export const levelPath = (id: string): string => `/levels/${id}/`;
export const examPath = (course: string): string => `/exam/${course}/`;
