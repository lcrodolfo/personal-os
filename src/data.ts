import type { PersonalOSData, Goal, Task } from './types'

export const STORAGE_KEY = 'personal-os-v1'

export function createId(prefix: string): string {
    return `${prefix}-${crypto.randomUUID()}`
}

export function taskProgress(task: Task): number {
    if (task.progressMode === 'manual') return Math.min(1, Math.max(0, task.manualProgress))
    if (!task.subtasks.length) return task.status === 'completed' ? 1 : 0
    return task.subtasks.filter((item) => item.completed).length / task.subtasks.length
}

export function goalProgress(goal: Goal): number {
    if (goal.progressMode === 'manual') return Math.min(1, Math.max(0, goal.manualProgress))
    const keyResults = goal.objectives.flatMap((objective) => objective.keyResults)
    if (!keyResults.length) return 0
    return keyResults.reduce((total, keyResult) => {
        const range = keyResult.targetValue - keyResult.startingValue
        const value = range === 0
            ? (keyResult.currentValue >= keyResult.targetValue ? 1 : 0)
            : (keyResult.currentValue - keyResult.startingValue) / range
        return total + Math.min(1, Math.max(0, value))
    }, 0) / keyResults.length
}

export function seedData(): PersonalOSData {
    const today = new Date().toISOString().slice(0, 10)
    const careerId = createId('goal')
    const financialId = createId('goal')
    const tasks: Task[] = [
        {
            id: createId('task'), title: 'Review 2027 priorities', description: 'Review annual priorities and select the first actions.',
            notes: '', dueDate: today, priority: 'high', status: 'todo', estimatedMinutes: 30,
            recurrence: 'none', goalId: careerId, progressMode: 'automatic', manualProgress: 0,
            subtasks: [], createdAt: new Date().toISOString()
        },
        {
            id: createId('task'), title: 'Plan the current week', description: 'Create a realistic weekly plan.',
            notes: '', dueDate: today, priority: 'medium', status: 'in_progress', estimatedMinutes: 45,
            recurrence: 'weekly', progressMode: 'automatic', manualProgress: 0,
            subtasks: [{ id: createId('subtask'), title: 'Review calendar', completed: true }, { id: createId('subtask'), title: 'Schedule priorities', completed: false }],
            createdAt: new Date().toISOString()
        }
    ]

    const goals: Goal[] = [
        {
            id: careerId, title: 'Career Development', description: 'Become professionally prepared for a Senior QA Engineer position by December 2027.', category: 'Career', targetDate: '2027-12-31', priority: 'critical', status: 'in_progress', progressMode: 'automatic', manualProgress: 0, objectives: [
                { id: createId('objective'), title: 'Foundation', quarter: 1, keyResults: [{ id: createId('key-result'), title: 'Improve TypeScript and Playwright expertise', startingValue: 0, currentValue: 20, targetValue: 100, unit: '%' }] },
                { id: createId('objective'), title: 'Development', quarter: 2, keyResults: [] },
                { id: createId('objective'), title: 'Expansion', quarter: 3, keyResults: [] },
                { id: createId('objective'), title: 'Consolidation', quarter: 4, keyResults: [] }
            ]
        },
        {
            id: financialId, title: 'Financial Growth', description: 'Accumulate at least BRL 20,000 by December 2027.', category: 'Financial', targetDate: '2027-12-31', priority: 'critical', status: 'in_progress', progressMode: 'automatic', manualProgress: 0, objectives: [
                { id: createId('objective'), title: 'Build savings', quarter: 1, keyResults: [{ id: createId('key-result'), title: 'Savings balance', startingValue: 10000, currentValue: 10000, targetValue: 20000, unit: 'BRL' }] }
            ]
        },
        { id: createId('goal'), title: 'Health and Fitness', description: 'Maintain a healthy weight and improve physical conditioning.', category: 'Health', targetDate: '2027-12-31', priority: 'high', status: 'in_progress', progressMode: 'automatic', manualProgress: 0, objectives: [] },
        { id: createId('goal'), title: 'Music Production', description: 'Produce and finalize at least one original track.', category: 'Music', targetDate: '2027-12-31', priority: 'medium', status: 'not_started', progressMode: 'automatic', manualProgress: 0, objectives: [] },
        { id: createId('goal'), title: 'French Language', description: 'Progress from basic French to B1.', category: 'Language', targetDate: '2027-12-31', priority: 'high', status: 'in_progress', progressMode: 'automatic', manualProgress: 0, objectives: [] },
        { id: createId('goal'), title: 'Spanish Language', description: 'Develop an A1 foundation beginning in July 2027.', category: 'Language', targetDate: '2027-12-31', priority: 'medium', status: 'not_started', progressMode: 'automatic', manualProgress: 0, objectives: [] },
        { id: createId('goal'), title: 'Social Life and Balance', description: 'Build a more intentional and balanced social routine.', category: 'Social', targetDate: '2027-12-31', priority: 'medium', status: 'not_started', progressMode: 'automatic', manualProgress: 0, objectives: [] },
        { id: createId('goal'), title: 'Conscious Consumption', description: 'Reduce unnecessary spending and impulsive purchases.', category: 'Consumption', targetDate: '2027-12-31', priority: 'high', status: 'in_progress', progressMode: 'automatic', manualProgress: 0, objectives: [] }
    ]

    return {
        schemaVersion: 2,
        goals,
        tasks,
        habits: [
            { id: createId('habit'), title: 'Strength training', weeklyTarget: 4, isActive: true, entries: [] },
            { id: createId('habit'), title: 'Cardio', weeklyTarget: 3, isActive: true, entries: [] },
            { id: createId('habit'), title: 'French study', weeklyTarget: 4, isActive: true, entries: [] },
            { id: createId('habit'), title: 'Weekly spending review', weeklyTarget: 1, isActive: true, entries: [] }
        ],
        events: [],
        financialTransactions: [{ id: createId('transaction'), date: '2027-01-01', amount: 10000, description: 'Initial savings balance', category: 'Savings', isContribution: true }]
    }
}

export function loadData(): PersonalOSData {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
        const seeded = seedData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
        return seeded
    }
    try { return JSON.parse(raw) as PersonalOSData } catch {
        const seeded = seedData()
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
        return seeded
    }
}

export function saveData(data: PersonalOSData): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function importDesktopData(raw: unknown): PersonalOSData {
    const document = raw as {
        Goals?: Array<Record<string, unknown>>
        Tasks?: Array<Record<string, unknown>>
        Habits?: Array<Record<string, unknown>>
        Events?: Array<Record<string, unknown>>
        FinancialTransactions?: Array<Record<string, unknown>>
    }

    const goals = (document.Goals ?? []).map((goal): Goal => ({
        id: String(goal.Id ?? createId('goal')),
        title: String(goal.Title ?? 'Untitled goal'),
        description: String(goal.Description ?? ''),
        category: String(goal.Category ?? 'Other'),
        targetDate: String(goal.TargetDate ?? '2027-12-31').slice(0, 10),
        priority: ['low', 'medium', 'high', 'critical'][Number(goal.Priority ?? 1)] as Goal['priority'],
        status: ['not_started', 'in_progress', 'at_risk', 'completed', 'paused', 'archived'][Number(goal.Status ?? 0)] as Goal['status'],
        progressMode: Number(goal.ProgressMode ?? 1) === 0 ? 'manual' : 'automatic',
        manualProgress: Number(goal.ManualProgress ?? 0),
        objectives: (Array.isArray(goal.Objectives) ? goal.Objectives : []).map((objective: unknown) => {
            const item = objective as Record<string, unknown>
            return {
                id: String(item.Id ?? createId('objective')),
                title: String(item.Title ?? 'Objective'),
                quarter: Number(item.Quarter ?? 1) as 1 | 2 | 3 | 4,
                keyResults: (Array.isArray(item.KeyResults) ? item.KeyResults : []).map((keyResult: unknown) => {
                    const result = keyResult as Record<string, unknown>
                    return {
                        id: String(result.Id ?? createId('key-result')),
                        title: String(result.Title ?? 'Key Result'),
                        startingValue: Number(result.StartingValue ?? 0),
                        currentValue: Number(result.CurrentValue ?? 0),
                        targetValue: Number(result.TargetValue ?? 100),
                        unit: String(result.Unit ?? '%')
                    }
                })
            }
        })
    }))

    const tasks = (document.Tasks ?? []).map((task): Task => ({
        id: String(task.Id ?? createId('task')),
        title: String(task.Title ?? 'Untitled task'),
        description: String(task.Description ?? ''),
        notes: String(task.Notes ?? ''),
        dueDate: task.DueDate ? String(task.DueDate).slice(0, 10) : undefined,
        reminderDate: task.ReminderDate ? String(task.ReminderDate) : undefined,
        priority: ['low', 'medium', 'high', 'critical'][Number(task.Priority ?? 1)] as Task['priority'],
        status: ['todo', 'in_progress', 'completed', 'cancelled', 'archived'][Number(task.Status ?? 0)] as Task['status'],
        estimatedMinutes: Number(task.EstimatedMinutes ?? 30),
        recurrence: ['none', 'daily', 'weekly', 'monthly', 'yearly'][Number(task.Recurrence ?? 0)] as Task['recurrence'],
        goalId: task.GoalId ? String(task.GoalId) : undefined,
        keyResultId: task.KeyResultId ? String(task.KeyResultId) : undefined,
        progressMode: Number(task.ProgressMode ?? 1) === 0 ? 'manual' : 'automatic',
        manualProgress: Number(task.ManualProgress ?? 0),
        subtasks: (Array.isArray(task.Subtasks) ? task.Subtasks : []).map((subtask: unknown) => {
            const item = subtask as Record<string, unknown>
            return {
                id: String(item.Id ?? createId('subtask')),
                title: String(item.Title ?? 'Subtask'),
                completed: Number(item.Status ?? 0) === 2,
                dueDate: item.DueDate ? String(item.DueDate).slice(0, 10) : undefined
            }
        }),
        createdAt: String(task.CreatedAt ?? new Date().toISOString())
    }))

    return {
        schemaVersion: 2,
        goals,
        tasks,
        habits: (document.Habits ?? []).map((habit) => ({
            id: String(habit.Id ?? createId('habit')),
            title: String(habit.Title ?? 'Habit'),
            weeklyTarget: Number(habit.WeeklyTarget ?? 1),
            isActive: habit.IsActive !== false,
            entries: []
        })),
        events: (document.Events ?? []).map((event) => ({
            id: String(event.Id ?? createId('event')),
            title: String(event.Title ?? 'Event'),
            startDate: String(event.StartDate ?? new Date().toISOString()),
            endDate: String(event.EndDate ?? new Date().toISOString()),
            location: String(event.Location ?? '')
        })),
        financialTransactions: (document.FinancialTransactions ?? []).map((transaction) => ({
            id: String(transaction.Id ?? createId('transaction')),
            date: String(transaction.Date ?? new Date().toISOString()).slice(0, 10),
            amount: Number(transaction.Amount ?? 0),
            description: String(transaction.Description ?? ''),
            category: String(transaction.Category ?? ''),
            isContribution: transaction.IsContribution !== false
        }))
    }
}
