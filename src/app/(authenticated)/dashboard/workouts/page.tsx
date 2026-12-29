import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { WorkoutLibrary } from "./_components/workout-library"
import { WorkoutLoading } from "./_components/workout-state"

export const metadata: Metadata = { title: "Treinos", description: "Fichas e Templates de treino da academia." }
export default function WorkoutsPage() {
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12"><Suspense fallback={<WorkoutLoading />}><WorkoutLibrary /></Suspense></AuthenticatedCommonBody>
}
