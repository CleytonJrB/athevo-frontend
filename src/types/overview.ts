import type { TenantRole } from "@/lib/tenant-role"

export type OverviewPeriodCode = "today" | "currentWeek" | "previousWeek" | "custom"

export interface OverviewFilter {
  period: OverviewPeriodCode
  startDate?: string
  endDate?: string
}

export interface OverviewPeriod {
  code: OverviewPeriodCode
  startDate: string
  endDate: string
}

export interface OwnerOverviewData {
  activeStudents: number
  newStudents: number
  receivedAmount: number | null
  outstandingBalance: number | null
  overdueInvoices: number
  studentsWithoutPrimaryTrainer: number
  pendingInstructorInvitations: number
  todaySchedule: unknown[]
  recentActivity: unknown[]
}

export interface AdministratorOverviewData {
  activeStudents: number
  revenue: number | null
  pendingInvitations: number
  incompleteRegistrations: number | null
  todaySchedule: unknown[]
}

export interface ManagerOverviewData {
  activeStudents: number
  activeTrainers: number
  receivedAmount: number | null
  outstandingBalance: number | null
  studentsWithoutPrimaryTrainer: number
  overdueInvoices: number
}

export interface ReceptionistOverviewData {
  checkInsToday: number | null
  appointmentsToday: number | null
  recentRegistrations: number
  pendingInvitations: number
  recentCheckIns: unknown[]
  todaySchedule: unknown[]
}

export interface InstructorOverviewData {
  myStudents: number
  appointmentsToday: number | null
  pendingAssessments: number | null
  workoutsToFollow: number | null
  students: { tenantUserId: string; name: string }[]
  todaySchedule: unknown[]
}

export interface StudentOverviewInvoice {
  id: string
  planName: string
  netAmount: number
  paidAmount: number
  dueDate: string
  status: number
}

export interface StudentOverviewData {
  nextWorkout: unknown | null
  currentEnrollment: { planName: string; status: number } | null
  latestInvoice: StudentOverviewInvoice | null
  recentCheckIns: number | null
  invoices: StudentOverviewInvoice[]
  upcomingAppointments: unknown[]
}

export type OverviewResponse =
  | { role: "Owner"; period: OverviewPeriod; data: OwnerOverviewData }
  | { role: "Administrator"; period: OverviewPeriod; data: AdministratorOverviewData }
  | { role: "Manager"; period: OverviewPeriod; data: ManagerOverviewData }
  | { role: "Receptionist"; period: OverviewPeriod; data: ReceptionistOverviewData }
  | { role: "Instructor"; period: OverviewPeriod; data: InstructorOverviewData }
  | { role: "Student"; period: OverviewPeriod; data: StudentOverviewData }

interface OverviewDataByRole {
  Owner: OwnerOverviewData
  Administrator: AdministratorOverviewData
  Manager: ManagerOverviewData
  Receptionist: ReceptionistOverviewData
  Instructor: InstructorOverviewData
  Student: StudentOverviewData
}

export type OverviewDataForRole<R extends TenantRole> = OverviewDataByRole[R]
