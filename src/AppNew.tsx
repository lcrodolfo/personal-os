import { useState } from 'react'
import './App.css'
import { createId, goalProgress, importDesktopData, loadData, saveData, taskProgress } from './data'
import type { Goal, PersonalOSData, Task } from './types'

type Section = 'Dashboard' | 'Goals' | 'Tasks' | 'Calendar' | 'Insights'

export default function App() {
    const [data, setData] = useState<PersonalOSData>(() => loadData())
    const [section, setSection] = useState<Section>('Dashboard')
    const [taskDraft, setTaskDraft] = useState<Task | null>(null)
    const [goalDraft, setGoalDraft] = useState<Goal | null>(null)
    const [deleting, setDeleting] = useState<{ kind: 'task' | 'goal'; id: string; title: string } | null>(null)

    const commit = (updater: (value: PersonalOSData) => PersonalOSData) => {
        setData((current) => {
            const next = updater(current)
            saveData(next)
            return next
        })
    }

    const openTasks = data.tasks.filter((task) => !['completed', 'cancelled', 'archived'].includes(task.status))
    const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10)).length
    const activeGoals = data.goals.filter((goal) => goal.status !== 'archived')
    const annualProgress = activeGoals.length ? activeGoals.reduce((sum, goal) => sum + goalProgress(goal), 0) / activeGoals.length : 0

    const saveTask = (task: Task) => {
        commit((current) => {
            const exists = current.tasks.some((item) => item.id === task.id)
            return { ...current, tasks: exists ? current.tasks.map((item) => item.id === task.id ? task : item) : [task, ...current.tasks] }
        })
        setTaskDraft(null)
    }

    const saveGoal = (goal: Goal) => {
        commit((current) => {
            const exists = current.goals.some((item) => item.id === goal.id)
            return { ...current, goals: exists ? current.goals.map((item) => item.id === goal.id ? goal : item) : [goal, ...current.goals] }
        })
        setGoalDraft(null)
    }

    const remove = () => {
        if (!deleting) return
        commit((current) => deleting.kind === 'task'
            ? { ...current, tasks: current.tasks.filter((item) => item.id !== deleting.id) }
            : { ...current, goals: current.goals.filter((item) => item.id !== deleting.id) })
        setDeleting(null)
    }

    const completeTask = (id: string) => commit((current) => ({
        ...current,
        tasks: current.tasks.map((task) => task.id === id ? { ...task, status: 'completed' } : task)
    }))

    const newTask = (): Task => ({ id: createId('task'), title: '', description: '', notes: '', dueDate: new Date().toISOString().slice(0, 10), priority: 'medium', status: 'todo', estimatedMinutes: 30, recurrence: 'none', progressMode: 'automatic', manualProgress: 0, subtasks: [], createdAt: new Date().toISOString() })
    const newGoal = (): Goal => ({ id: createId('goal'), title: '', description: '', category: 'Career', targetDate: '2027-12-31', priority: 'medium', status: 'not_started', progressMode: 'automatic', manualProgress: 0, objectives: [] })

    return <div className="app-shell">
        <aside className="sidebar">
            <div className="brand"><span className="brand-mark">P</span><strong>Personal OS</strong></div>
            <nav>{(['Dashboard', 'Goals', 'Tasks', 'Calendar', 'Insights'] as Section[]).map((item) => <button key={item} className={section === item ? 'nav-item active' : 'nav-item'} onClick={() => setSection(item)}>{item}</button>)}</nav>
        </aside>

        <main className="main-content">
            <header className="topbar"><div><p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p><h1>{section === 'Dashboard' ? 'Good morning' : section}</h1></div><div className="header-actions"><label className="import-button">Import desktop JSON<input type="file" accept="application/json,.json" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { const raw = JSON.parse(await file.text()) as unknown; const migrated = importDesktopData(raw); saveData(migrated); setData(migrated) } catch { window.alert('Could not import this file. Choose a Personal OS desktop JSON export.') } }} /></label><span className="sync-state">{navigator.onLine ? 'Synced locally' : 'Offline mode'}</span><button className="avatar">J</button></div></header>

            {section === 'Dashboard' && <>
                <section className="quick-actions"><button onClick={() => setTaskDraft(newTask())}><span>＋</span> New task</button></section>
                <section className="metrics-grid">
                    <Metric label="Annual progress" value={`${Math.round(annualProgress * 100)}%`} />
                    <Metric label="Open tasks" value={String(openTasks.length)} />
                    <Metric label="Overdue" value={String(overdue)} danger={overdue > 0} />
                </section>
                <div className="dashboard-grid">
                    <section className="panel">
                        <div className="panel-heading"><h2>Today's Focus</h2><button className="button secondary" onClick={() => setTaskDraft(newTask())}>Add task</button></div>
                        {openTasks.length === 0 && <EmptyState title="No priorities" text="Add a task to create today's focus." />}
                        {openTasks.slice(0, 5).map((task) => <article className="task-card" key={task.id}>
                            <button className="task-open" onClick={() => setTaskDraft(task)}><span className="priority-dot" data-priority={task.priority}></span><span><strong>{task.title}</strong><small>{task.dueDate ? `Due ${task.dueDate}` : 'No due date'} · {task.status}</small></span></button>
                            <div className="progress-track"><span style={{ width: `${taskProgress(task) * 100}%` }} /></div>
                            <button className="complete-button" onClick={() => completeTask(task.id)}>✓</button>
                        </article>)}
                    </section>
                    <aside className="right-column">
                        <section className="panel"><h2>Active habits</h2>{data.habits.filter((habit) => habit.isActive).map((habit) => <div className="habit-row" key={habit.id}><span>{habit.title}</span><strong>{habit.weeklyTarget}x</strong></div>)}</section>
                        <section className="panel"><h2>2027 goals</h2>{activeGoals.slice(0, 4).map((goal) => <button className="goal-mini" key={goal.id} onClick={() => setGoalDraft(goal)}><span><strong>{goal.title}</strong><small>{goal.status}</small></span><b>{Math.round(goalProgress(goal) * 100)}%</b></button>)}</section>
                    </aside>
                </div>
            </>}

            {section === 'Goals' && <>
                <div className="section-toolbar"><h2>Goals</h2><button className="button primary" onClick={() => setGoalDraft(newGoal())}>＋ New goal</button></div>
                <div className="card-grid">{activeGoals.map((goal) => <article className="goal-card" key={goal.id}><div className="card-top"><span className="category-pill">{goal.category}</span><div className="card-menu"><button onClick={() => setGoalDraft(goal)}>Edit</button><button className="danger-text" onClick={() => setDeleting({ kind: 'goal', id: goal.id, title: goal.title })}>Delete</button></div></div><button className="card-body" onClick={() => setGoalDraft(goal)}><h3>{goal.title}</h3><p>{goal.description}</p><div className="progress-track"><span style={{ width: `${goalProgress(goal) * 100}%` }} /></div><div className="goal-meta"><span>{goal.status}</span><strong>{Math.round(goalProgress(goal) * 100)}%</strong></div></button></article>)}</div>
            </>}

            {section === 'Tasks' && <>
                <div className="section-toolbar"><h2>Tasks</h2><button className="button primary" onClick={() => setTaskDraft(newTask())}>＋ New task</button></div>
                <div className="task-list">{data.tasks.filter((task) => task.status !== 'archived').map((task) => <article className="task-card list" key={task.id}><button className="task-open" onClick={() => setTaskDraft(task)}><span className="priority-dot" data-priority={task.priority}></span><span><strong>{task.title}</strong><small>{task.description || 'No description'} · {task.status}</small></span></button><button className="complete-button" onClick={() => completeTask(task.id)}>✓</button><button className="icon-button danger-text" onClick={() => setDeleting({ kind: 'task', id: task.id, title: task.title })}>×</button></article>)}</div>
            </>}

            {section === 'Calendar' && <section><div className="section-toolbar"><h2>Calendar</h2></div><div className="calendar-layout"><article className="panel"><h3>{new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h3><div className="calendar-grid">{Array.from({ length: 35 }, (_, index) => <span key={index}>{index > 1 ? index - 1 : ''}</span>)}</div></article><aside className="panel"><h3>Personal events</h3>{data.events.length ? data.events.map((event) => <div className="habit-row" key={event.id}><span>{event.title}</span><small>{new Date(event.startDate).toLocaleString()}</small></div>) : <EmptyState title="No events" text="Personal events will appear here." />}</aside></div></section>}

            {section === 'Insights' && <><h2>Insights</h2><div className="metrics-grid"><Metric label="Annual progress" value={`${Math.round(annualProgress * 100)}%`} /><Metric label="Tasks completed" value={String(data.tasks.filter((task) => task.status === 'completed').length)} /><Metric label="Overdue" value={String(overdue)} danger={overdue > 0} /></div></>}
        </main>

        <nav className="bottom-nav">{(['Dashboard', 'Goals', 'Tasks', 'Calendar', 'Insights'] as Section[]).map((item) => <button key={item} className={section === item ? 'active' : ''} onClick={() => setSection(item)}>{item}</button>)}</nav>

        {taskDraft && <TaskEditor draft={taskDraft} goals={data.goals} onSave={saveTask} onClose={() => setTaskDraft(null)} />}
        {goalDraft && <GoalEditor draft={goalDraft} onSave={saveGoal} onClose={() => setGoalDraft(null)} />}
        {deleting && <div className="modal-backdrop"><div className="confirm-dialog" role="alertdialog"><h2>Delete {deleting.title}?</h2><p>This permanently removes the item.</p><div className="dialog-actions"><button className="button secondary" onClick={() => setDeleting(null)}>Cancel</button><button className="button danger" onClick={remove}>Delete</button></div></div></div>}
    </div>
}

function Metric({ label, value, danger }: { label: string; value: string; danger?: boolean }) { return <article className="metric"><p>{label}</p><strong className={danger ? 'danger-text' : ''}>{value}</strong></article> }
function EmptyState({ title, text }: { title: string; text: string }) { return <div className="empty-state"><strong>{title}</strong><p>{text}</p></div> }

function TaskEditor({ draft, goals, onSave, onClose }: { draft: Task; goals: Goal[]; onSave: (task: Task) => void; onClose: () => void }) {
    const [value, setValue] = useState<Task>(() => JSON.parse(JSON.stringify(draft)) as Task)
    const [error, setError] = useState('')
    const [subtask, setSubtask] = useState('')
    const save = () => { if (!value.title.trim()) { setError('Title is required.'); return } onSave({ ...value, title: value.title.trim() }) }
    return <div className="modal-backdrop"><section className="editor-modal" role="dialog"><div className="modal-header"><h2>{value.createdAt ? 'Task details' : 'New task'}</h2><button className="icon-button" onClick={onClose}>×</button></div>
        <div className="form-grid">
            <label className="full">Title *<input value={value.title} onChange={(event) => setValue({ ...value, title: event.target.value })} /></label>
            <label className="full">Description<textarea value={value.description} onChange={(event) => setValue({ ...value, description: event.target.value })} /></label>
            <label>Due date<input type="date" value={value.dueDate ?? ''} onChange={(event) => setValue({ ...value, dueDate: event.target.value || undefined })} /></label>
            <label>Reminder<input type="datetime-local" value={value.reminderDate ?? ''} onChange={(event) => setValue({ ...value, reminderDate: event.target.value || undefined })} /></label>
            <label>Priority<select value={value.priority} onChange={(event) => setValue({ ...value, priority: event.target.value as Task['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
            <label>Status<select value={value.status} onChange={(event) => setValue({ ...value, status: event.target.value as Task['status'] })}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="archived">Archived</option></select></label>
            <label>Minutes<input type="number" min="0" value={value.estimatedMinutes} onChange={(event) => setValue({ ...value, estimatedMinutes: Number(event.target.value) })} /></label>
            <label>Recurrence<select value={value.recurrence} onChange={(event) => setValue({ ...value, recurrence: event.target.value as Task['recurrence'] })}><option value="none">None</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
            <label>Goal<select value={value.goalId ?? ''} onChange={(event) => setValue({ ...value, goalId: event.target.value || undefined })}><option value="">None</option>{goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label>
            <label>Progress mode<select value={value.progressMode} onChange={(event) => setValue({ ...value, progressMode: event.target.value as Task['progressMode'] })}><option value="automatic">Automatic</option><option value="manual">Manual</option></select></label>
            {value.progressMode === 'manual' && <label>Progress (%)<input type="number" min="0" max="100" value={Math.round(value.manualProgress * 100)} onChange={(event) => setValue({ ...value, manualProgress: Number(event.target.value) / 100 })} /></label>}
            <label className="full">Notes<textarea value={value.notes} onChange={(event) => setValue({ ...value, notes: event.target.value })} /></label>
        </div>
        <section className="subtasks-editor"><div className="panel-heading"><h3>Subtasks</h3></div><div className="subtask-add"><input value={subtask} placeholder="Add a subtask" onChange={(event) => setSubtask(event.target.value)} /><button className="button secondary" onClick={() => { if (subtask.trim()) { setValue({ ...value, subtasks: [...value.subtasks, { id: createId('subtask'), title: subtask.trim(), completed: false }] }); setSubtask('') } }}>Add</button></div>{value.subtasks.map((item) => <div className="subtask-row" key={item.id}><label><input type="checkbox" checked={item.completed} onChange={(event) => setValue({ ...value, subtasks: value.subtasks.map((sub) => sub.id === item.id ? { ...sub, completed: event.target.checked } : sub) })} /><span>{item.title}</span></label><button className="icon-button danger-text" onClick={() => setValue({ ...value, subtasks: value.subtasks.filter((sub) => sub.id !== item.id) })}>×</button></div>)}</section>
        {error && <p className="form-error">{error}</p>}<div className="dialog-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={save}>Save task</button></div>
    </section></div>
}

function GoalEditor({ draft, onSave, onClose }: { draft: Goal; onSave: (goal: Goal) => void; onClose: () => void }) {
    const [value, setValue] = useState<Goal>(() => JSON.parse(JSON.stringify(draft)) as Goal)
    const [error, setError] = useState('')
    const save = () => { if (!value.title.trim()) { setError('Title is required.'); return } onSave({ ...value, title: value.title.trim() }) }
    return <div className="modal-backdrop"><section className="editor-modal" role="dialog"><div className="modal-header"><h2>Goal details</h2><button className="icon-button" onClick={onClose}>×</button></div><div className="form-grid"><label className="full">Title *<input value={value.title} onChange={(event) => setValue({ ...value, title: event.target.value })} /></label><label className="full">Description<textarea value={value.description} onChange={(event) => setValue({ ...value, description: event.target.value })} /></label><label>Category<select value={value.category} onChange={(event) => setValue({ ...value, category: event.target.value })}>{['Career', 'Financial', 'Health', 'Music', 'Language', 'Social', 'Consumption'].map((item) => <option key={item}>{item}</option>)}</select></label><label>Target date<input type="date" value={value.targetDate} onChange={(event) => setValue({ ...value, targetDate: event.target.value })} /></label><label>Priority<select value={value.priority} onChange={(event) => setValue({ ...value, priority: event.target.value as Goal['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label><label>Status<select value={value.status} onChange={(event) => setValue({ ...value, status: event.target.value as Goal['status'] })}><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="at_risk">At risk</option><option value="completed">Completed</option><option value="paused">Paused</option><option value="archived">Archived</option></select></label><label>Progress mode<select value={value.progressMode} onChange={(event) => setValue({ ...value, progressMode: event.target.value as Goal['progressMode'] })}><option value="automatic">Automatic</option><option value="manual">Manual</option></select></label>{value.progressMode === 'manual' && <label>Progress (%)<input type="number" min="0" max="100" value={Math.round(value.manualProgress * 100)} onChange={(event) => setValue({ ...value, manualProgress: Number(event.target.value) / 100 })} /></label>}</div>{error && <p className="form-error">{error}</p>}<div className="dialog-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={save}>Save goal</button></div></section></div>
}
