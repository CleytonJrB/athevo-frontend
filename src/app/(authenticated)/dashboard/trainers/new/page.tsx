import type { Metadata } from "next"

import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body"

import { InstructorCreateForm } from "./_components/instructor-create-form"

export const metadata: Metadata = {
  title: "Cadastrar novo professor",
  description: "Cadastre os dados pessoais e profissionais de um professor.",
}

export default function NewTrainerPage() {
  return (
    <AuthenticatedCommonBody>
      <InstructorCreateForm />
    </AuthenticatedCommonBody>
  )
}
