/** A seminar is on /seminars, the sitemap, and public search only when both are true. */
export function isPublicSeminar(row: { approved: boolean; status: string }): boolean {
  return row.approved && (row.status === "published" || row.status === "completed" || row.status === "approved");
}
