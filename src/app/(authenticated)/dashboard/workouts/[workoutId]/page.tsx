import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { WorkoutDetails } from "../_components/workout-details"
import { WorkoutLoading } from "../_components/workout-state"

export const metadata: Metadata = { title: "Detalhes da ficha", description: "Revisões, divisões e prescrições da ficha de treino." }
export default async function WorkoutDetailPage({ params }: { params: Promise<{ workoutId: string }> }) {
  const { workoutId } = await params
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12"><Suspense fallback={<WorkoutLoading />}><WorkoutDetails id={workoutId} /></Suspense></AuthenticatedCommonBody>
}
