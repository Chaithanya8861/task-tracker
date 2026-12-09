import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import TaskForm from '../components/TaskForm';

const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD

export default function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const isAdmin = user.role === 'Admin';

    const [allTasks, setAllTasks] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [members, setMembers] = useState([]);
    const [filters, setFilters] = useState({ status: '', priority: '' });
    const [editing, setEditing] = useState(null); // null = closed, {} = new, task = edit
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        try {
            const params = {};
            if (filters.status) params.status = filters.status;
            if (filters.priority) params.priority = filters.priority;
            const [all, filtered] = await Promise.all([
                api.get('/tasks'),
                api.get('/tasks', { params }),
            ]);
            setAllTasks(all.data);
            setTasks(filtered.data);
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load tasks');
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        if (isAdmin) {
            api.get('/users').then((r) => setMembers(r.data)).catch(() => { });
        }
    }, [isAdmin]);

    const stats = {
        total: allTasks.length,
        completed: allTasks.filter((t) => t.status === 'Completed').length,
        pending: allTasks.filter((t) => t.status === 'Pending').length,
        inProgress: allTasks.filter((t) => t.status === 'In Progress').length,
    };

    const changeStatus = async (task, status) => {
        try {
            await api.put(`/tasks/${task.task_id}`, { status });
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not update status');
        }
    };

    const deleteTask = async (task) => {
        if (!window.confirm(`Delete "${task.title}"?`)) return;
        try {
            await api.delete(`/tasks/${task.task_id}`);
            load();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not delete task');
        }
    };

    const handleLogout = () => { logout(); navigate('/login'); };
    const isOverdue = (t) => t.due_date && t.due_date.slice(0, 10) < today() && t.status !== 'Completed';

    return (
        <div>
            <header className="topbar">
                <h1>Task Tracker</h1>
                <div className="topbar-right">
                    <span>{user.name} <span className={`badge role-${user.role}`}>{user.role}</span></span>
                    <button className="btn-small btn-secondary" onClick={handleLogout}>Logout</button>
                </div>
            </header>

            <main className="container">
                <div className="stats">
                    <div className="stat"><span>Total Tasks</span><strong>{stats.total}</strong></div>
                    <div className="stat s-done"><span>Completed</span><strong>{stats.completed}</strong></div>
                    <div className="stat s-pending"><span>Pending</span><strong>{stats.pending}</strong></div>
                    <div className="stat s-progress"><span>In Progress</span><strong>{stats.inProgress}</strong></div>
                </div>

                <div className="toolbar">
                    <div className="filters">
                        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
                            <option value="">All statuses</option>
                            <option>Pending</option><option>In Progress</option><option>Completed</option>
                        </select>
                        <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
                            <option value="">All priorities</option>
                            <option>Low</option><option>Medium</option><option>High</option>
                        </select>
                        {(filters.status || filters.priority) && (
                            <button className="btn-small btn-secondary" onClick={() => setFilters({ status: '', priority: '' })}>
                                Clear
                            </button>
                        )}
                    </div>
                    {isAdmin && <button className="btn-small" onClick={() => setEditing({})}>+ New Task</button>}
                </div>

                {error && <p className="error">{error}</p>}
                {loading ? <p>Loading...</p> : tasks.length === 0 ? (
                    <p className="empty">{isAdmin ? 'No tasks found.' : 'No tasks assigned to you yet.'}</p>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Title</th><th>Priority</th><th>Due</th>
                                    {isAdmin && <th>Assignee</th>}
                                    <th>Status</th>{isAdmin && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {tasks.map((t) => (
                                    <tr key={t.task_id}>
                                        <td>
                                            <strong>{t.title}</strong>
                                            {t.description && <div className="desc">{t.description}</div>}
                                        </td>
                                        <td><span className={`badge p-${t.priority}`}>{t.priority}</span></td>
                                        <td className={isOverdue(t) ? 'overdue' : ''}>
                                            {t.due_date ? t.due_date.slice(0, 10) : '-'}{isOverdue(t) && ' (overdue)'}
                                        </td>
                                        {isAdmin && <td>{t.assignee_name || 'Unassigned'}</td>}
                                        <td>
                                            <select value={t.status} onChange={(e) => changeStatus(t, e.target.value)}>
                                                <option>Pending</option><option>In Progress</option><option>Completed</option>
                                            </select>
                                        </td>
                                        {isAdmin && (
                                            <td className="actions">
                                                <button className="btn-small btn-secondary" onClick={() => setEditing(t)}>Edit</button>
                                                <button className="btn-small btn-danger" onClick={() => deleteTask(t)}>Delete</button>
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </main>

            {editing && (
                <TaskForm
                    task={editing}
                    members={members}
                    onClose={() => setEditing(null)}
                    onSaved={() => { setEditing(null); load(); }}
                />
            )}
        </div>
    );
}