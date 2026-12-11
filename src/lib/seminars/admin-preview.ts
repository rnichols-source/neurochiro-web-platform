/** /admin/seminars/:slugOrId/preview — slug or uuid, nothing else under seminars. */
export function isSeminarPreviewPath(path: string | null | undefined): boolean {
  if (!path) return false;
  const clean = path.split("?")[0].split("#")[0].replace(/\/+$/, "");
  return /^\/admin\/seminars\/[^/]+\/preview$/.test(clean);
}

export function previewStatusLabel(status: string, approved: boolean): string {
  const clean = status.trim().toLowerCase();
  if (clean === "draft") return "Draft";
  if (clean === "submitted") return approved ? "Submitted" : "Pending";
  if (clean === "published") return "Published";
  if (clean === "completed") return "Completed";
  if (clean === "approved") return "Approved";
  if (!clean) return approved ? "Approved" : "Draft";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

/** Banner copy for the admin preview. Unpublished seminars use the draft sentence. */
export function adminPreviewBanner(input: { published: boolean; status: string; approved: boolean }): { message: string; status: string } {
  return {
    message: input.published
      ? "Admin Preview — This seminar is live on the public site."
      : "Admin Draft Preview — This seminar is not published publicly yet.",
    status: previewStatusLabel(input.status, input.approved),
  };
}
