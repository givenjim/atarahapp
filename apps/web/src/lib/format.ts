/** Display helpers. Dates are shown in East Africa Time so a deadline reads the same for every visitor. */
const dateFmt = new Intl.DateTimeFormat('en-KE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Nairobi',
});

export const formatDate = (iso: string | Date): string => dateFmt.format(new Date(iso));

/** "COMPETITION" becomes "Competition", "FULL_TIME" becomes "Full time". */
export const humanise = (v: string): string => {
  const t = v.toLowerCase().replace(/_/g, ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};
