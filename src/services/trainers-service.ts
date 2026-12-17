import axios, { isAxiosError } from "axios"

import type {
  CreateInstructorInvitationInput,
  InstructorInvitationRequestResult,
  InstructorPhotoResult,
  InstructorPhotoUploadAuthorization,
  InstructorDocumentCategory,
  InstructorDocumentItem,
  TrainerDetails,
  TrainerListParams,
  TrainerPage,
  UpdateInstructorInput,
} from "@/types/trainer"
import { validateTrainerDocument } from "@/lib/trainer-document-options"

interface ApiProblemDetails {
  detail?: string
  title?: string
}

function getTrainerListErrorMessage(status?: number) {
  if (status === 401) {
    return "Sua sessão expirou. Entre novamente para continuar."
  }

  if (status === 403) {
    return "Seu perfil não tem acesso à lista de professores."
  }

  if (status === 404) {
    return "A lista de professores não está disponível no momento."
  }

  return "Não foi possível carregar a equipe agora. Tente novamente em alguns instantes."
}

export async function listTrainers(
  params: TrainerListParams,
  signal?: AbortSignal,
) {
  try {
    const response = await axios.get<TrainerPage>("/api/trainers", {
      params,
      signal,
    })
    return response.data
  } catch (error) {
    if (isAxiosError<ApiProblemDetails>(error)) {
      throw new Error(getTrainerListErrorMessage(error.response?.status))
    }

    throw error
  }
}

export async function getTrainerDetails(
  tenantUserId: string,
  signal?: AbortSignal,
) {
  const response = await axios.get<TrainerDetails>(
    `/api/trainers/${tenantUserId}`,
    { signal },
  )
  return response.data
}

export async function getTrainerPhoto(
  tenantUserId: string,
  signal?: AbortSignal,
) {
  const response = await axios.get<InstructorPhotoResult>(
    `/api/trainers/${tenantUserId}/photo`,
    { signal },
  )
  return response.data
}

export async function createInstructorInvitation(
  input: CreateInstructorInvitationInput,
) {
  const response = await axios.post<InstructorInvitationRequestResult>(
    "/api/trainers",
    input,
  )
  return response.data
}

export async function updateTrainer(
  tenantUserId: string,
  input: UpdateInstructorInput,
) {
  await axios.patch(`/api/trainers/${tenantUserId}`, input)
}

export async function deleteTrainer(tenantUserId: string) {
  await axios.delete(`/api/trainers/${tenantUserId}`)
}

export async function setTrainerStatus(
  tenantUserId: string,
  status: "active" | "inactive",
) {
  await axios.patch(`/api/trainers/${tenantUserId}/status`, { status })
}

export async function resendInstructorInvitation(tenantUserId: string) {
  const response = await axios.post<InstructorInvitationRequestResult>(
    `/api/trainers/${tenantUserId}/invitation/resend`,
  )
  return response.data
}

export async function uploadTrainerPhoto(tenantUserId: string, file: File) {
  const authorization = await axios.post<InstructorPhotoUploadAuthorization>(
    `/api/trainers/${tenantUserId}/photo/uploads`,
    { byteSize: file.size, contentType: file.type },
  )

  const uploadUrl = new URL(authorization.data.uploadUrl)
  const loopbackHosts = new Set(["127.0.0.1", "::1", "localhost"])
  const storageUsesLoopback = loopbackHosts.has(uploadUrl.hostname)
  const pageUsesLoopback = loopbackHosts.has(window.location.hostname)
  const requiresServerFallback =
    (window.location.protocol === "https:" && uploadUrl.protocol === "http:") ||
    (storageUsesLoopback && !pageUsesLoopback)

  try {
    if (requiresServerFallback) throw new Error("Mixed-content upload")

    await axios.put(authorization.data.uploadUrl, file, {
      headers: authorization.data.headers,
      maxBodyLength: 5 * 1024 * 1024,
      withCredentials: false,
    })
  } catch {
    const formData = new FormData()
    formData.append("photo", file)
    const fallback = await axios.post<InstructorPhotoResult>(
      `/api/trainers/${tenantUserId}/photo/upload-fallback`,
      formData,
    )
    return fallback.data
  }

  const confirmation = await axios.post<InstructorPhotoResult>(
    `/api/trainers/${tenantUserId}/photo/uploads/${authorization.data.assetId}/confirm`,
  )
  return confirmation.data
}

export async function listTrainerDocuments(tenantUserId: string, signal?: AbortSignal) {
  const response = await axios.get<InstructorDocumentItem[]>(
    `/api/trainers/${tenantUserId}/documents`, { signal },
  )
  return response.data
}

export async function uploadTrainerDocument(
  tenantUserId: string,
  file: File,
  category: InstructorDocumentCategory,
  expiresOn?: string,
) {
  validateTrainerDocument(file)
  const formData = new FormData()
  formData.append("file", file)
  formData.append("category", category)
  if (expiresOn) formData.append("expiresOn", expiresOn)
  const response = await axios.post<InstructorDocumentItem>(
    `/api/trainers/${tenantUserId}/documents`, formData,
  )
  return response.data
}

export async function deleteTrainerDocument(tenantUserId: string, documentId: string) {
  await axios.delete(`/api/trainers/${tenantUserId}/documents/${documentId}`)
}
