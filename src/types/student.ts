export type StudentStatus = "active" | "inactive" | "pendingInvitation"

export interface Student {
  active: boolean
  canResendInvitation: boolean
  createdAt: string
  email: string
  id: string
  tenantUserId: string
  hasPhoto: boolean
  hasPendingPhoto: boolean
  lastCheckInAt: string | null
  name: string
  planName: string | null
  trainerName: string | null
}

export type StudentDetails = Student

export interface StudentEdit {
  tenantUserId: string
  profileVersion: string
  personal: {
    firstName: string
    lastName: string
    email: string
    phone: string | null
    birthDate: string | null
    documentMasked: string | null
    hasDocument: boolean
  }
  address: {
    zipCode: string | null
    state: string | null
    city: string | null
    district: string | null
    street: string | null
    number: string | null
    complement: string | null
  }
  enrollment: {
    status: string
    planName: string | null
    agreedAmount: number
    currency: string
    startDate: string
    dueDay: number
    autoRenew: boolean
  } | null
  primaryTrainer: { tenantUserId: string; name: string } | null
  hasPhoto: boolean
}

export interface UpdateStudentProfileInput {
  expectedProfileVersion: string
  phone: string
  birthDate: string
  zipCode: string
  state: string
  city: string
  district: string
  street: string
  number: string
  complement: string | null
}

export interface StudentPage {
  items: Student[]
  page: number
  pageSize: number
  totalCount: number
}

export interface StudentListParams {
  active?: boolean
  page: number
  pageSize: number
  search?: string
}

export interface CreateStudentInvitationInput {
  autoRenew: boolean
  birthDate: string
  city: string
  complement?: string
  district: string
  document: string
  email: string
  firstName: string
  lastName: string
  membershipPlanPriceId: string
  number: string
  phone: string
  startDate: string
  state: string
  street: string
  trainerTenantUserId?: string
  dueDay: number
  zipCode: string
}

export interface StudentInvitationRequestResult {
  message: string
  tenantUserId?: string
}

export interface StudentPhotoUploadAuthorization {
  assetId: string
  expiresAt: string
  headers: Record<string, string>
  method: "PUT"
  uploadUrl: string
}

export interface StudentPhotoResult {
  assetId: string
  expiresAt: string
  url: string
}

export interface StudentInvitationLookupResult {
  academyName: string
  expiresAt: string
  requiresAccountSetup: boolean
}

export interface AcceptStudentInvitationInput {
  acceptedTerms: boolean
  password?: string
  passwordConfirmation?: string
  token: string
}
