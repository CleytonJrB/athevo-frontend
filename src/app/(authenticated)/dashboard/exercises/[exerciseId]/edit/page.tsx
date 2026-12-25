import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"
import { ExerciseEditor, ExerciseEditorLoading } from "../../_components/exercise-editor"

export const metadata: Metadata = { title: "Editar exercício", description: "Edite um exercício da academia." }

export default async function EditExercisePage({ params }: { params: Promise<{ exerciseId: string }> }) {
  const { exerciseId } = await params
  return <AuthenticatedCommonBody className="px-4 py-6 sm:px-6 lg:px-12">
    <Suspense fallback={<ExerciseEditorLoading />}><ExerciseEditor exerciseId={exerciseId} /></Suspense>
  </AuthenticatedCommonBody>
}
