import LogoSimple from "@/components/icons/logo-simple"
import Link from "next/link"

export function AuthenticatedFooter() {
  return (
    <footer className="flex min-h-10 shrink-0 items-center justify-between gap-4 border-t border-border px-6 py-2 text-xs text-on-surface-variant md:px-8">
      <span className="hidden items-center gap-2 sm:flex">
        <LogoSimple width={14} height={12} className="h-3 w-auto shrink-0" />
        Athevo Gym Management Platform © 2026. Todos os direitos reservados.
      </span>
      <Link href="/fontes-e-licencas" className="hover:text-primary-container hover:underline">
        Fontes e licenças
      </Link>
    </footer>
  )
}
