import type { VendorInfoRequestView } from "@/app/(public)/marketplace/[slug]/info-request-actions";

export default function InfoRequestsPanel({ data }: { data: { shared: VendorInfoRequestView[]; privateCount: number } | { error: string } }) {
  return (
    <section className="space-y-3 rounded-2xl bg-white p-4" data-info-requests>
      <h2 className="font-heading text-xl font-black text-[#1E2D3B]">Info requests from doctors</h2>
      {"error" in data ? (
        <p className="text-sm text-gray-500">{data.error}</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Doctors who tap Request Info on your page. You see names only when a doctor chooses to share them.
            {data.privateCount > 0 ? ` ${data.privateCount} more ${data.privateCount === 1 ? "doctor" : "doctors"} asked privately, and NeuroChiro follows up with them.` : ""}
          </p>
          {data.shared.length === 0 ? <p className="text-sm text-gray-500">No shared requests yet.</p> : null}
          <ul className="space-y-2">
            {data.shared.map((r) => (
              <li key={r.id} className="rounded-xl bg-[#F5F3EF] p-3 text-sm">
                <p className="font-bold">{r.name}{r.clinic ? `, ${r.clinic}` : ""}</p>
                <p><a className="font-bold text-[#D66829]" href={`mailto:${r.email}`}>{r.email}</a></p>
                {r.message ? <p className="mt-1 whitespace-pre-line text-gray-700">{r.message}</p> : null}
                <p className="mt-1 text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
