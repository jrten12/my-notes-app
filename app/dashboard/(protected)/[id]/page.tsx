import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubmissionDetail } from "./submission-detail";

export const dynamic = "force-dynamic";

export default async function SubmissionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await prisma.intakeSession.findUnique({ where: { id } });
  if (!row) notFound();

  const serialized = {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };

  return (
    <div className="space-y-6">
      <Link href="/dashboard" className="text-sm text-accent hover:underline">
        ← All submissions
      </Link>
      <SubmissionDetail row={serialized} />
    </div>
  );
}
