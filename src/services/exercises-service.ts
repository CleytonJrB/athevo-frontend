import axios, { isAxiosError } from "axios"

import type {
  ExerciseDetails,
  ExerciseListParams,
  ExercisePage,
  ExerciseEdit,
  ExerciseReferenceKind,
  ExerciseReferencePage,
  ExerciseWriteInput,
  ExerciseUpdateInput,
} from "@/types/exercise"

interface ApiProblemDetails {
  code?: string
  errors?: Record<string, string[]>
  detail?: string
  title?: string
}

export class ExerciseServiceError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly code?: string,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message)
    this.name = "ExerciseServiceError"
  }
}

function getExerciseErrorMessage(status?: number) {
  if (status === 401) {
    return "Sua sessão expirou. Entre novamente para continuar."
  }

  if (status === 403) {
    return "Seu acesso a esta operação está indisponível. Confira suas permissões e o acesso à academia."
  }

  if (status === 404) {
    return "O exercício solicitado não foi encontrado."
  }

  if (status === 429) {
    return "Muitas consultas foram realizadas. Aguarde antes de tentar novamente."
  }

  return "Não foi possível carregar os exercícios agora. Tente novamente em alguns instantes."
}

export async function listExercises(
  params: ExerciseListParams,
  signal?: AbortSignal,
) {
  try {
    const response = await axios.get<ExercisePage>("/api/exercises", {
      params,
      signal,
      timeout: 20_000,
    })
    return response.data
  } catch (error) {
    if (isAxiosError<ApiProblemDetails>(error)) {
      throw new ExerciseServiceError(
        getExerciseErrorMessage(error.response?.status),
        error.response?.status,
      )
    }

    throw error
  }
}

export async function getExerciseDetails(id: string, signal?: AbortSignal) {
  try {
    const response = await axios.get<ExerciseDetails>(`/api/exercises/${id}`, {
      params: { languageCode: "pt-BR" },
      signal,
    })
    return response.data
  } catch (error) {
    if (isAxiosError<ApiProblemDetails>(error)) {
      throw new ExerciseServiceError(
        getExerciseErrorMessage(error.response?.status),
        error.response?.status,
      )
    }

    throw error
  }
}

function writeError(error: unknown): never {
  if (!isAxiosError<ApiProblemDetails>(error)) throw error
  const status = error.response?.status
  const problem = error.response?.data
  const message = status === 401 || status === 403 || status === 404 || status === 429
    ? getExerciseErrorMessage(status)
    : problem?.detail ?? problem?.title ?? "Não foi possível confirmar a operação. Confira a biblioteca antes de tentar novamente."
  throw new ExerciseServiceError(message, status, problem?.code, problem?.errors)
}

export async function getExerciseEdit(id: string, signal?: AbortSignal) {
  try {
    return (await axios.get<ExerciseEdit>(`/api/exercises/${id}/edit`, { signal })).data
  } catch (error) { return writeError(error) }
}

export async function listExerciseReferences(kind: ExerciseReferenceKind, page: number, search: string, signal?: AbortSignal) {
  try {
    return (await axios.get<ExerciseReferencePage>(`/api/exercises/references/${kind}`, {
      params: { page, pageSize: 20, search: search || undefined }, signal,
    })).data
  } catch (error) { return writeError(error) }
}

export async function createExercise(input: ExerciseWriteInput) {
  try { return (await axios.post<ExerciseDetails>("/api/exercises", input)).data }
  catch (error) { return writeError(error) }
}

export async function updateExercise(id: string, input: ExerciseUpdateInput) {
  try { return (await axios.put<ExerciseDetails>(`/api/exercises/${id}`, input)).data }
  catch (error) { return writeError(error) }
}

export async function deleteExercise(id: string, expectedExerciseVersion: string) {
  try { await axios.delete(`/api/exercises/${id}`, { params: { expectedExerciseVersion } }) }
  catch (error) { return writeError(error) }
}
