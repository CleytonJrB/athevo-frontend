import axios from "axios"

import type { AcceptInvitationInput, InvitationLookupResult } from "@/types/invitation"

export async function lookupInvitation(token: string) {
  const response = await axios.post<InvitationLookupResult>("/api/invitations/lookup", { token })
  return response.data
}

export async function acceptInvitation(input: AcceptInvitationInput) {
  await axios.post("/api/invitations/accept", input)
}
