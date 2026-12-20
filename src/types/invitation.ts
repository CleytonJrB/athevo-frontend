export interface InvitationLookupResult {
  academyName: string
  expiresAt: string
  purpose: "student" | "instructor"
  requiresAccountSetup: boolean
}

export interface AcceptInvitationInput {
  acceptedTerms: boolean
  password?: string
  passwordConfirmation?: string
  token: string
}
