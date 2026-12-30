export type Priority = 'low' | 'medium' | 'high' | 'critical'
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'cancelled' | 'archived'
export type GoalStatus = 'not_started' | 'in_progress' | 'at_risk' | 'completed' | 'paused' | 'archived'
export type ProgressMode = 'manual' | 'automatic'

export interface Subtask {
    id: string
    title: string
    completed: boolean
    dueDate?: string
}

export interface Task {
    id: string
    title: string
    description: string
    notes: string
    dueDate?: string
    reminderDate?: string
    priority: Priority
    status: TaskStatus
    estimatedMinutes: number
    recurrence: 'none' | 'daily' | 'weekly' | 'monthly'
    goalId?: string
    keyResultId?: string
    progressMode: ProgressMode
    manualProgress: number
    subtasks: Subtask[]
    createdAt: string
}

export interface KeyResult {
    id: string
    title: string
    startingValue: number
    currentValue: number
    targetValue: number
    unit: string
}

export interface Objective {
    id: string
    title: string
    quarter: 1 | 2 | 3 | 4
    keyResults: KeyResult[]
}

export interface Goal {
    id: string
    title: string
    description: string
    category: string
    targetDate: string
    priority: Priority
    status: GoalStatus
    progressMode: ProgressMode
    manualProgress: number
    objectives: Objective[]
}

export interface Habit {
    id: string
    title: string
    weeklyTarget: number
    isActive: boolean
    entries: string[]
}

export interface PersonalEvent {
    id: string
    title: string
    startDate: string
    endDate: string
    location: string
}

export interface FinancialTransaction {
    id: string
    date: string
    amount: number
    description: string
    category: string
    isContribution: boolean
}

export interface PersonalOSData {
    schemaVersion: number
    goals: Goal[]
    tasks: Task[]
    habits: Habit[]
    events: PersonalEvent[]
    financialTransactions: FinancialTransaction[]
}
