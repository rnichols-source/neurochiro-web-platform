import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { checkAdminAuth } from "@/lib/admin-auth";
import { requireAdminPage } from "@/lib/founder/guard";
import { adminPreviewBanner } from "@/lib/seminars/admin-preview";
import { getSeminarForAdmin } from "@/lib/seminars/queries";
import { isPublicSeminar } from "@/lib/seminars/visibility";
import { SeminarEventBody } from "@/components/seminars/SeminarEventBody";

export const dynamic = "force-dynamic";

const robots: Metadata["robots"] = { index: false, follow: false, nocache: true };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  try {
    await checkAdminAuth();
  } catch {
    return { title: "Seminar preview | NeuroChiro", robots };
  }
  const { id } = await params;
  const seminar = await getSeminarForAdmin(id);
  return {
    title: seminar ? `Preview: ${seminar.title} | NeuroChiro` : "Seminar preview | NeuroChiro",
    robots,
  };
}

export default async function AdminSeminarPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const seminar = await getSeminarForAdmin(id);
  if (!seminar) notFound();

  const published = isPublicSeminar(seminar);
  const banner = adminPreviewBanner({ published, status: seminar.status, approved: seminar.approved });

  return (
    <>
      <div data-admin-draft-preview className="fixed inset-x-0 top-[4.75rem] z-[90] border-b border-amber-200 bg-[#FFF6E8]/95 text-neuro-navy backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-5 py-2 text-sm">
          <p className="font-bold">{banner.message}</p>
          <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest">{banner.status}</span>
          <Link href="/admin/seminars" className="ml-auto inline-flex min-h-11 items-center font-black text-neuro-orange-ink underline">Back to seminars</Link>
        </div>
      </div>
      <SeminarEventBody seminar={seminar} preview />
    </>
  );
}
