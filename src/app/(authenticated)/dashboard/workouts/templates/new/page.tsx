import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { WorkoutEditor } from "../../_components/workout-editor"
import { WorkoutLoading } from "../../_components/workout-state"

export const metadata: Metadata = { title: "Novo Template" }
export default function NewWorkoutTemplatePage() {
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12"><Suspense fallback={<WorkoutLoading />}><WorkoutEditor template /></Suspense></AuthenticatedCommonBody>
}
