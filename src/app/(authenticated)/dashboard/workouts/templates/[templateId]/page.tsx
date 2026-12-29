import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { WorkoutDetails } from "../../_components/workout-details"
import { WorkoutLoading } from "../../_components/workout-state"

export const metadata: Metadata = { title: "Detalhes do Template", description: "Divisões e prescrições do modelo de treino da academia." }
export default async function WorkoutTemplatePage({ params }: { params: Promise<{ templateId: string }> }) {
  const { templateId } = await params
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12"><Suspense fallback={<WorkoutLoading />}><WorkoutDetails id={templateId} template /></Suspense></AuthenticatedCommonBody>
}
