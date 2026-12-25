import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { ExerciseEditor, ExerciseEditorLoading } from "../_components/exercise-editor"

export const metadata: Metadata = { title: "Novo exercício", description: "Cadastre um exercício da academia." }

export default function NewExercisePage() {
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12">
    <Suspense fallback={<ExerciseEditorLoading />}><ExerciseEditor /></Suspense>
  </AuthenticatedCommonBody>
}
