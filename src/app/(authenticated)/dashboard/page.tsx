import type { Metadata } from "next";

import { AuthenticatedCommonBody } from "@/components/layout/authenticated-common-body";
import Overview from "./_components/overview";

export const metadata: Metadata = {
  title: "Visão geral",
  description: "Acompanhe os principais indicadores e atividades da sua academia.",
};

export default function Page() {
  return (
    <AuthenticatedCommonBody className="max-w-[1600px] gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <Overview />
    </AuthenticatedCommonBody>
  )
}
