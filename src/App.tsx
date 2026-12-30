import { FormEvent, useMemo, useState } from 'react'
import './App.css'
import { createId, goalProgress, loadData, saveData, taskProgress } from './data'
import type { Goal, PersonalOSData, Task } from './types'

type Section = 'Dashboard' | 'Goals' | 'Tasks' | 'Calendar' | 'Insights'

function App() {
  const [data, setData] = useState<PersonalOSData>(() => loadData())
  const [section, setSection] = useState<Section>('Dashboard')
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'task' | 'goal'; id: string; title: string } | null>(null)
  const [showInstall, setShowInstall] = useState(false)

  const commit = (updater: (current: PersonalOSData) => PersonalOSData) => {
    setData((current) => {
      const next = updater(current)
      saveData(next)
      return next
    })
  }

  const openTasks = data.tasks.filter((task) => task.status !== 'completed' && task.status !== 'cancelled' && task.status !== 'archived')
  const overdue = openTasks.filter((task) => task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10)).length
  const annualProgress = data.goals.length
    ? data.goals.filter((goal) => goal.status !== 'archived').reduce((total, goal) => total + goalProgress(goal), 0) / data.goals.filter((goal) => goal.status !== 'archived').length
    : 0

  const navItems: Section[] = ['Dashboard', 'Goals', 'Tasks', 'Calendar', 'Insights']

  const saveTask = (task: Task) => {
    commit((current) => {
      const exists = current.tasks.some((item) => item.id === task.id)
      return { ...current, tasks: exists ? current.tasks.map((item) => item.id === task.id ? task : item) : [task, ...current.tasks] }
    })
    setEditingTask(null)
  }

  const saveGoal = (goal: Goal) => {
    commit((current) => {
      const exists = current.goals.some((item) => item.id === goal.id)
      return { ...current, goals: exists ? current.goals.map((item) => item.id === goal.id ? goal : item) : [goal, ...current.goals] }
    })
    setEditingGoal(null)
  }

  const confirmRemove = () => {
    if (!confirmDelete) return
    commit((current) => confirmDelete.kind === 'task'
      ? { ...current, tasks: current.tasks.filter((task) => task.id !== confirmDelete.id) }
      : { ...current, goals: current.goals.filter((goal) => goal.id !== confirmDelete.id) })
    setConfirmDelete(null)
  }

  const completeTask = (id: string) => {
    commit((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === id ? { ...task, status: 'completed' as const } : task)
    }))
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">P</span><span>Personal OS</span></div>
        <nav aria-label="Main navigation">
          {navItems.map((item) => (
            <button className={section === item ? 'nav-item active' : 'nav-item'} key={item} onClick={() => setSection(item)}>
              <span className="nav-icon" aria-hidden="true">{item === 'Dashboard' ? '⌂' : item === 'Goals' ? '◎' : item === 'Tasks' ? '✓' : item === 'Calendar' ? '▦' : '↗'}</span>
              {item}
            </button>
          ))}
        </nav>
        <button className="install-link" onClick={() => setShowInstall(true)}>Install app</button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            <h1>{section === 'Dashboard' ? 'Good morning' : section}</h1>
          </div>
          <button className="avatar" aria-label="Profile">J</button>
        </header>

        {section === 'Dashboard' && <Dashboard data={data} openTasks={openTasks} overdue={overdue} annualProgress={annualProgress} onComplete={completeTask} onOpenTask={setEditingTask} onAddTask={() => setEditingTask(newTask())} onOpenGoal={setEditingGoal} />}
        {section === 'Goals' && <GoalsView data={data} onAdd={() => setEditingGoal(newGoal())} onEdit={setEditingGoal} onDelete={(goal) => setConfirmDelete({ kind: 'goal', id: goal.id, title: goal.title })} />}
        {section === 'Tasks' && <TasksView tasks={data.tasks} onAdd={() => setEditingTask(newTask())} onOpen={setEditingTask} onComplete={completeTask} onDelete={(task) => setConfirmDelete({ kind: 'task', id: task.id, title: task.title })} />}
        {section === 'Calendar' && <CalendarView events={data.events} />}
        {section === 'Insights' && <InsightsView data={data} annualProgress={annualProgress} />}
      </main>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {navItems.map((item) => (
          <button key={item} className={section === item ? 'active' : ''} onClick={() => setSection(item)}>
            <span>{item === 'Dashboard' ? '⌂' : item === 'Goals' ? '◎' : item === 'Tasks' ? '✓' : item === 'Calendar' ? '▦' : '↗'}</span>
            {item}
          </button>
        ))}
      </nav>

      {editingTask && <TaskModal task={editingTask} goals={data.goals} onSave={saveTask} onClose={() => setEditingTask(null)} />}
      {editingGoal && <GoalModal goal={editingGoal} onSave={saveGoal} onClose={() => setEditingGoal(null)} />}
      {confirmDelete && (
        <div className="modal-backdrop" role="presentation">
          <div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title">
            <h2 id="delete-title">Delete {confirmDelete.title}?</h2>
            <p>This permanently removes the item and its associated links.</p>
            <div className="dialog-actions"><button className="button secondary" onClick={() => setConfirmDelete(null)}>Cancel</button><button className="button danger" onClick={confirmRemove}>Delete</button></div>
          </div>
        </div>
      )}
      {showInstall && <InstallModal onClose={() => setShowInstall(false)} />}
    </div>
  )
}

function newTask(): Task {
  return { id: createId('task'), title: '', description: '', notes: '', dueDate: new Date().toISOString().slice(0, 10), priority: 'medium', status: 'todo', estimatedMinutes: 30, recurrence: 'none', progressMode: 'automatic', manualProgress: 0, subtasks: [], createdAt: new Date().toISOString() }
}

function newGoal(): Goal {
  return { id: createId('goal'), title: '', description: '', category: 'Career', targetDate: '2027-12-31', priority: 'medium', status: 'not_started', progressMode: 'automatic', manualProgress: 0, objectives: [] }
}

function Dashboard({ data, openTasks, overdue, annualProgress, onComplete, onOpenTask, onAddTask, onOpenGoal }: {
  data: PersonalOSData; openTasks: Task[]; overdue: number; annualProgress: number
  onComplete: (id: string) => void; onOpenTask: (task: Task) => void; onAddTask: () => void; onOpenGoal: (goal: Goal) => void
}) {
  return <>
    <section className="quick-actions">
      <button onClick={onAddTask}><span>＋</span> New task</button>
      <button onClick={() => onOpenTask(newTask())}><span>○</span> Quick note</button>
    </section>
    <section className="metrics-grid">
      <Metric label="Annual progress" value={`${Math.round(annualProgress * 100)}%`} />
      <Metric label="Open tasks" value={String(openTasks.length)} />
      <Metric label="Overdue" value={String(overdue)} danger={overdue > 0} />
    </section>
    <div className="dashboard-grid">
      <section className="panel today-panel">
        <div className="panel-heading"><div><p className="eyebrow">Daily execution</p><h2>Today's Focus</h2></div><button className="button secondary" onClick={onAddTask}>Add task</button></div>
        {openTasks.length === 0 ? <EmptyState title="No priorities" text="Add a task to create today's focus." /> : openTasks.slice(0, 5).map((task) => (
          <article className="task-card" key={task.id}>
            <button className="task-open" onClick={() => onOpenTask(task)}>
              <span className="priority-dot" data-priority={task.priority}></span>
              <span><strong>{task.title}</strong><small>{task.dueDate ? `Due ${task.dueDate}` : 'No due date'} · {task.status.replace('_', ' ')}</small></span>
            </button>
            <div className="progress-track"><span style={{ width: `${taskProgress(task) * 100}%` }} /></div>
            <button className="complete-button" aria-label={`Complete ${task.title}`} onClick={() => onComplete(task.id)}>✓</button>
          </article>
        ))}
      </section>
      <aside className="right-column">
        <section className="panel"><div className="panel-heading"><h2>Active habits</h2></div>{data.habits.filter((habit) => habit.isActive).slice(0, 4).map((habit) => <div className="habit-row" key={habit.id}><span>{habit.title}</span><strong>{habit.weeklyTarget}x</strong></div>)}</section>
        <section className="panel"><div className="panel-heading"><h2>2027 goals</h2></div>{data.goals.filter((goal) => goal.status !== 'archived').slice(0, 4).map((goal) => <button className="goal-mini" key={goal.id} onClick={() => onOpenGoal(goal)}><span><strong>{goal.title}</strong><small>{goal.status.replace('_', ' ')}</small></span><b>{Math.round(goalProgress(goal) * 100)}%</b></button>)}</section>
      </aside>
    </div>
  </>
}

function Metric({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return <article className="metric"><p>{label}</p><strong className={danger ? 'danger-text' : ''}>{value}</strong></article>
}

function GoalsView({ data, onAdd, onEdit, onDelete }: { data: PersonalOSData; onAdd: () => void; onEdit: (goal: Goal) => void; onDelete: (goal: Goal) => void }) {
  const goals = data.goals.filter((goal) => goal.status !== 'archived')
  return <section><div className="section-toolbar"><div><p className="eyebrow">2027 plan</p><h2>Goals</h2></div><button className="button primary" onClick={onAdd}>＋ New goal</button></div><div className="card-grid">{goals.map((goal) => <article className="goal-card" key={goal.id}><div className="card-top"><span className="category-pill">{goal.category}</span><div className="card-menu"><button onClick={() => onEdit(goal)}>Edit</button><button className="danger-text" onClick={() => onDelete(goal)}>Delete</button></div></div><button className="card-body" onClick={() => onEdit(goal)}><h3>{goal.title}</h3><p>{goal.description}</p><div className="progress-track"><span style={{ width: `${goalProgress(goal) * 100}%` }} /></div><div className="goal-meta"><span>{goal.status.replace('_', ' ')}</span><strong>{Math.round(goalProgress(goal) * 100)}%</strong></div></button></article>)}</div></section>
}

function TasksView({ tasks, onAdd, onOpen, onComplete, onDelete }: { tasks: Task[]; onAdd: () => void; onOpen: (task: Task) => void; onComplete: (id: string) => void; onDelete: (task: Task) => void }) {
  const active = tasks.filter((task) => task.status !== 'archived')
  return <section><div className="section-toolbar"><div><p className="eyebrow">Execution</p><h2>Tasks</h2></div><button className="button primary" onClick={onAdd}>＋ New task</button></div><div className="task-list">{active.map((task) => <article className="task-card list" key={task.id}><button className="task-open" onClick={() => onOpen(task)}><span className="priority-dot" data-priority={task.priority}></span><span><strong>{task.title}</strong><small>{task.description || 'No description'} · {task.status.replace('_', ' ')}</small></span></button><button className="complete-button" onClick={() => onComplete(task.id)}>✓</button><button className="icon-button danger-text" aria-label="Delete task" onClick={() => onDelete(task)}>×</button></article>)}</div></section>
}

function CalendarView({ events }: { events: PersonalOSData['events'] }) {
  const today = new Date()
  const monthName = today.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  return <section><div className="section-toolbar"><div><p className="eyebrow">Schedule</p><h2>Calendar</h2></div></div><div className="calendar-layout"><article className="panel"><h3>{monthName}</h3><div className="calendar-grid">{Array.from({ length: 35 }, (_, index) => <span className={index === today.getDate() + 2 ? 'current' : ''} key={index}>{index < 2 ? '' : index - 1}</span>)}</div></article><aside className="panel"><h3>Personal events</h3>{events.length ? events.map((event) => <div className="habit-row" key={event.id}><span>{event.title}</span><small>{new Date(event.startDate).toLocaleString()}</small></div>) : <EmptyState title="No events" text="Personal events will appear here." />}</aside></div></section>
}

function InsightsView({ data, annualProgress }: { data: PersonalOSData; annualProgress: number }) {
  const completed = data.tasks.filter((task) => task.status === 'completed').length
  const overdue = data.tasks.filter((task) => task.status !== 'completed' && task.status !== 'cancelled' && task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10)).length
  return <section><p className="eyebrow">Performance</p><h2>Insights</h2><div className="metrics-grid"><Metric label="Annual progress" value={`${Math.round(annualProgress * 100)}%`} /><Metric label="Tasks completed" value={String(completed)} /><Metric label="Overdue tasks" value={String(overdue)} danger={overdue > 0} /></div></section>
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="empty-state"><strong>{title}</strong><p>{text}</p></div>
}

function TaskModal({ task, goals, onSave, onClose }: { task: Task; goals: Goal[]; onSave: (task: Task) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Task>(() => JSON.parse(JSON.stringify(task)) as Task)
  const [error, setError] = useState('')
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const keyResults = useMemo(() => goals.flatMap((goal) => goal.objectives.flatMap((objective) => objective.keyResults.map((keyResult) => ({ goalId: goal.id, keyResult })))), [goals])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim()) { setError('Title is required.'); return }
    onSave({ ...draft, title: draft.title.trim(), description: draft.description.trim(), notes: draft.notes.trim() })
  }

  return <div className="modal-backdrop" role="presentation"><form className="editor-modal" role="dialog" aria-modal="true" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">Task details</p><h2>{task.createdAt ? 'Edit task' : 'New task'}</h2></div><button type="button" className="icon-button" onClick={onClose}>×</button></div><div className="form-grid"><label className="full">Title *<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label className="full">Description<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label>Due date<input type="date" value={draft.dueDate ?? ''} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value || undefined })} /></label><label>Reminder<input type="datetime-local" value={draft.reminderDate ?? ''} onChange={(event) => setDraft({ ...draft, reminderDate: event.target.value || undefined })} /></label><label>Priority<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as Task['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Task['status'] })}><option value="todo">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="archived">Archived</option></select></label><label>Estimated minutes<input type="number" min="0" value={draft.estimatedMinutes} onChange={(event) => setDraft({ ...draft, estimatedMinutes: Number(event.target.value) })} /></label><label>Recurrence<select value={draft.recurrence} onChange={(event) => setDraft({ ...draft, recurrence: event.target.value as Task['recurrence'] })}><option value="none">None</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label><label>Goal<select value={draft.goalId ?? ''} onChange={(event) => setDraft({ ...draft, goalId: event.target.value || undefined })}><option value="">None</option>{goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label><label>Key Result<select value={draft.keyResultId ?? ''} onChange={(event) => setDraft({ ...draft, keyResultId: event.target.value || undefined })}><option value="">None</option>{keyResults.map(({ keyResult }) => <option key={keyResult.id} value={keyResult.id}>{keyResult.title}</option>)}</select></label><label>Progress mode<select value={draft.progressMode} onChange={(event) => setDraft({ ...draft, progressMode: event.target.value as Task['progressMode'] })><option value="automatic">Automatic</option><option value="manual">Manual</option></select></label>{draft.progressMode === 'manual' && <label>Manual progress (%)<input type="number" min="0" max="100" value={Math.round(draft.manualProgress * 100)} onChange={(event) => setDraft({ ...draft, manualProgress: Number(event.target.value) / 100 })} /></label>}<label className="full">Notes<textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label></div><section className="subtasks-editor"><div className="panel-heading"><h3>Subtasks</h3><strong>{draft.subtasks.length ? `${draft.subtasks.filter((item) => item.completed).length}/${draft.subtasks.length}` : '0'}</strong></div><div className="subtask-add"><input value={subtaskTitle} placeholder="Add a subtask" onChange={(event) => setSubtaskTitle(event.target.value)} /><button type="button" className="button secondary" onClick={() => { if (subtaskTitle.trim()) { setDraft({ ...draft, subtasks: [...draft.subtasks, { id: createId('subtask'), title: subtaskTitle.trim(), completed: false }] }); setSubtaskTitle('') } }}>Add</button></div>{draft.subtasks.map((subtask) => <div className="subtask-row" key={subtask.id}><label><input type="checkbox" checked={subtask.completed} onChange={(event) => setDraft({ ...draft, subtasks: draft.subtasks.map((item) => item.id === subtask.id ? { ...item, completed: event.target.checked } : item) })} /><span>{subtask.title}</span></label><button type="button" className="icon-button danger-text" onClick={() => setDraft({ ...draft, subtasks: draft.subtasks.filter((item) => item.id !== subtask.id) })}>×</button></div>)}</section>{ error && <p className="form-error">{error}</p> } <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Save task</button></div></form ></div >
}

function GoalModal({ goal, onSave, onClose }: { goal: Goal; onSave: (goal: Goal) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Goal>(() => JSON.parse(JSON.stringify(goal)) as Goal)
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => { event.preventDefault(); if (!draft.title.trim()) { setError('Title is required.'); return }; onSave({ ...draft, title: draft.title.trim(), description: draft.description.trim() }) }
  return <div className="modal-backdrop" role="presentation"><form className="editor-modal" role="dialog" aria-modal="true" onSubmit={submit}><div className="modal-header"><div><p className="eyebrow">Goal details</p><h2>Edit goal</h2></div><button type="button" className="icon-button" onClick={onClose}>×</button></div><div className="form-grid"><label className="full">Title *<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label><label className="full">Description<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label><label>Category<select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{['Career', 'Financial', 'Health', 'Music', 'Language', 'Social', 'Consumption'].map((category) => <option key={category}>{category}</option>)}</select></label><label>Target date<input type="date" value={draft.targetDate} onChange={(event) => setDraft({ ...draft, targetDate: event.target.value })} /></label><label>Priority<select value={draft.priority} onChange={(event) => setDraft({ ...draft, priority: event.target.value as Goal['priority'] })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label><label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Goal['status'] }) ><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="at_risk">At risk</option><option value="completed">Completed</option><option value="paused">Paused</option><option value="archived">Archived</option></select></label><label>Progress mode<select value={draft.progressMode} onChange={(event) => setDraft({ ...draft, progressMode: event.target.value as Goal['progressMode'] }) ><option value="automatic">Automatic</option><option value="manual">Manual</option></select></label>{draft.progressMode === 'manual' && <label>Manual progress (%)<input type="number" min="0" max="100" value={Math.round(draft.manualProgress * 100)} onChange={(event) => setDraft({ ...draft, manualProgress: Number(event.target.value) / 100 })} /></label>}</div>{ error && <p className="form-error">{error}</p> } <div className="dialog-actions"><button type="button" className="button secondary" onClick={onClose}>Cancel</button><button type="submit" className="button primary">Save goal</button></div></form ></div >
}

function InstallModal({ onClose }: { onClose: () => void }) {
  return <div className="modal-backdrop"><div className="editor-modal install-modal"><div className="modal-header"><div><p className="eyebrow">PWA installation</p><h2>Install Personal OS</h2></div><button className="icon-button" onClick={onClose}>×</button></div><p>On iPhone or iPad, open this app in Safari, tap Share, then choose <strong>Add to Home Screen</strong>.</p><ol><li>Open Personal OS in Safari.</li><li>Tap the Share button.</li><li>Select Add to Home Screen.</li><li>Confirm the name and tap Add.</li></ol><div className="dialog-actions"><button className="button primary" onClick={onClose}>Done</button></div></div></div>
}

export default App
