import type { Metadata } from "next"
import { Suspense } from "react"

import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"

import { ExercisesLibrary } from "./_components/exercises-library"

export const metadata: Metadata = {
  title: "Exercícios",
  description: "Gerencie a biblioteca de exercícios da academia.",
}

export default function ExercisesPage() {
  return (
    <AuthenticatedCommonBody className="gap-0 px-4 py-6 sm:px-6 lg:px-12">
      <Suspense fallback={null}><ExercisesLibrary /></Suspense>
    </AuthenticatedCommonBody>
  )
}
