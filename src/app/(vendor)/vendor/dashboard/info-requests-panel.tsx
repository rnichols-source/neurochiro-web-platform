import type { VendorInfoRequestView } from "@/app/(public)/marketplace/[slug]/info-request-actions";
import { PRIVATE_INTEREST_COPY } from "@/lib/partners/info-request";

export default function InfoRequestsPanel({ data }: { data: { requests: VendorInfoRequestView[] } | { error: string } }) {
  return (
    <section className="space-y-3 rounded-2xl bg-white p-4" data-info-requests>
      <h2 className="font-heading text-xl font-black text-[#1E2D3B]">Requests</h2>
      {"error" in data ? (
        <p className="text-sm text-gray-500">{data.error}</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">
            Doctors who tap I am interested. You see a doctor&apos;s name, practice, and email only when they choose to share them.
          </p>
          {data.requests.length === 0 ? <p className="text-sm text-gray-500">No requests yet.</p> : null}
          <ul className="space-y-2">
            {data.requests.map((r) => (
              <li key={r.id} className="rounded-xl bg-[#F5F3EF] p-3 text-sm">
                {r.shared ? (
                  <>
                    <p className="font-bold">{r.name}{r.clinic ? `, ${r.clinic}` : ""}</p>
                    {r.email ? <p><a className="font-bold text-[#D66829]" href={`mailto:${r.email}`}>{r.email}</a></p> : null}
                    {r.message ? <p className="mt-1 whitespace-pre-line text-gray-700">{r.message}</p> : null}
                  </>
                ) : (
                  <p className="font-bold">{PRIVATE_INTEREST_COPY}</p>
                )}
                <p className="mt-1 text-xs text-gray-400">{new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
