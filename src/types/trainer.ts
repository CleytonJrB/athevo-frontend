export type TrainerStatus = "active" | "inactive" | "pendingInvitation"

export interface Trainer {
  active: boolean
  activity: string | null
  canResendInvitation: boolean
  createdAt: string
  email: string
  hasPendingPhoto: boolean
  hasPhoto: boolean
  id: string
  tenantUserId: string
  linkedStudentsCount: number | null
  name: string
  registrationNumber: string | null
  shift: string | null
  specialty: string | null
  status: TrainerStatus
  weeklyHours: number | null
}

export interface TrainerDetails {
  active: boolean
  canResendInvitation: boolean
  councilState: string | null
  councilType: string | null
  createdAt: string
  department: string | null
  email: string
  firstName: string
  hasPendingPhoto: boolean
  hasPhoto: boolean
  id: string
  jobTitle: string | null
  lastName: string
  linkedStudentsCount: number
  name: string
  phone: string | null
  registrationNumber: string | null
  shift: string | null
  specialties: string[]
  status: TrainerStatus
  technicalProfile: string | null
  tenantUserId: string
  weeklyHours: number | null
  weekendAvailable: boolean | null
}

export interface TrainerSummary {
  active: number
  inactive: number
  pendingInvitation: number
  total: number
}

export interface TrainerPage {
  items: Trainer[]
  page: number
  pageSize: number
  summary: TrainerSummary
  totalCount: number
}

export interface TrainerListParams {
  active?: boolean
  page: number
  pageSize: number
  search?: string
}

export interface CreateInstructorInvitationInput {
  councilState?: string
  councilType?: string
  department: string
  document: string
  documentType: "cpf" | "cnpj"
  email: string
  firstName: string
  jobTitle?: string
  lastName: string
  phone?: string
  primaryShift: string
  professionalRegistration?: string
  specialties: string[]
  technicalProfile: string
  weekendAvailable: boolean
  weeklyHours: number
}

export interface InstructorInvitationRequestResult {
  message: string
  status: "pending-invitation"
  tenantUserId: string
}

export interface UpdateInstructorInput {
  councilState?: string
  councilType?: string
  department: string
  jobTitle?: string
  phone?: string
  primaryShift: string
  professionalRegistration?: string
  specialties: string[]
  technicalProfile: string
  weekendAvailable: boolean
  weeklyHours: number
}

export interface InstructorPhotoUploadAuthorization {
  assetId: string
  expiresAt: string
  headers: Record<string, string>
  method: "PUT"
  uploadUrl: string
}

export interface InstructorPhotoResult {
  assetId: string
  expiresAt: string
  url: string
}

export type InstructorDocumentCategory =
  | "professional-registration"
  | "graduation-diploma"
  | "specialization-certificate"
  | "course-certificate"

export interface InstructorDocumentItem {
  id: string
  category: InstructorDocumentCategory
  status: "pending" | "ready" | "rejected" | "expired"
  expiresOn: string | null
  createdAt: string
}

export interface InstructorDocumentReadResult {
  documentId: string
  url: string
  expiresAt: string
}
