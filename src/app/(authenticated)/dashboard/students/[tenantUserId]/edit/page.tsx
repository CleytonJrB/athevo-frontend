import type { Metadata } from "next"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { StudentEditPage } from "./student-edit-page"

export const metadata: Metadata = { title: "Editar aluno" }

export default async function Page({ params }: { params: Promise<{ tenantUserId: string }> }) {
  const { tenantUserId } = await params
  return (
    <AuthenticatedCommonBody className="px-4 py-6 md:px-8 lg:px-12">
      <StudentEditPage tenantUserId={tenantUserId} />
    </AuthenticatedCommonBody>
  )
}
