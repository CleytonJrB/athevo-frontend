"use client"

import { useSession } from "next-auth/react"
import { TenantRole } from "@/lib/tenant-role"
import { WorkoutLibrary } from "./workout-library"
import { WorkoutDetails } from "./workout-details"
import { WorkoutLoading } from "./workout-state"
import { MyWorkouts } from "./my-workouts"

export function WorkoutEntry({ id }: { id?: string }) {
  const { data: session, status } = useSession()
  if (status === "loading") return <WorkoutLoading />
  if (session?.user.role === TenantRole.Student) return <MyWorkouts id={id} />
  return id ? <WorkoutDetails id={id} /> : <WorkoutLibrary />
}
