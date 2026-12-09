import { useState } from 'react';
import api from '../api';

export default function TaskForm({ task, members, onClose, onSaved }) {
    const isEdit = !!task?.task_id;
    const [form, setForm] = useState({
        title: task?.title || '',
        description: task?.description || '',
        priority: task?.priority || 'Medium',
        due_date: task?.due_date ? task.due_date.slice(0, 10) : '',
        assigned_to: task?.assigned_to || '',
        status: task?.status || 'Pending',
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!form.title.trim()) return setError('Title is required');
        if (!form.assigned_to) return setError('Please choose a member to assign');
        setSaving(true);
        try {
            const payload = { ...form, assigned_to: Number(form.assigned_to), due_date: form.due_date || null };
            if (isEdit) await api.put(`/tasks/${task.task_id}`, payload);
            else await api.post('/tasks', payload);
            onSaved();
        } catch (err) {
            setError(err.response?.data?.message || 'Could not save task');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="modal-bg" onClick={onClose}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>{isEdit ? 'Edit Task' : 'Create Task'}</h3>
                {error && <p className="error">{error}</p>}
                <form onSubmit={handleSubmit}>
                    <label>Title</label>
                    <input value={form.title} onChange={set('title')} placeholder="Develop Login Page" />

                    <label>Description</label>
                    <textarea rows="3" value={form.description} onChange={set('description')} />

                    <div className="row">
                        <div>
                            <label>Priority</label>
                            <select value={form.priority} onChange={set('priority')}>
                                <option>Low</option><option>Medium</option><option>High</option>
                            </select>
                        </div>
                        <div>
                            <label>Status</label>
                            <select value={form.status} onChange={set('status')}>
                                <option>Pending</option><option>In Progress</option><option>Completed</option>
                            </select>
                        </div>
                    </div>

                    <div className="row">
                        <div>
                            <label>Due date</label>
                            <input type="date" value={form.due_date} onChange={set('due_date')} />
                        </div>
                        <div>
                            <label>Assign to</label>
                            <select value={form.assigned_to} onChange={set('assigned_to')}>
                                <option value="">Select member</option>
                                {members.map((m) => (
                                    <option key={m.user_id} value={m.user_id}>{m.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="row">
                        <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
                        <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}