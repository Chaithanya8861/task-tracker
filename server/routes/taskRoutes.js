const router = require('express').Router();
const db = require('../config/db');
const { protect, adminOnly } = require('../middleware/auth');

const PRIORITIES = ['Low', 'Medium', 'High'];
const STATUSES = ['Pending', 'In Progress', 'Completed'];

router.use(protect); // every task route requires login

const BASE_SELECT = `
  SELECT t.task_id, t.title, t.description, t.priority, t.due_date, t.status,
         t.assigned_to, u.name AS assignee_name, t.created_by
  FROM tasks t
  LEFT JOIN users u ON t.assigned_to = u.user_id`;

// CREATE (Admin only)
router.post('/', adminOnly, async (req, res) => {
    const { title, description, priority = 'Medium', due_date, assigned_to, status = 'Pending' } = req.body;

    if (!title || !title.trim()) return res.status(400).json({ message: 'Title is required' });
    if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: 'Invalid priority' });
    if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    if (due_date && isNaN(Date.parse(due_date))) return res.status(400).json({ message: 'Invalid due date' });

    try {
        if (assigned_to) {
            const [u] = await db.query('SELECT user_id FROM users WHERE user_id = ?', [assigned_to]);
            if (!u.length) return res.status(400).json({ message: 'Assignee does not exist' });
        }
        const [result] = await db.query(
            `INSERT INTO tasks (title, description, priority, due_date, assigned_to, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [title.trim(), description || null, priority, due_date || null, assigned_to || null, status, req.user.id]
        );
        res.status(201).json({ message: 'Task created', task_id: result.insertId });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

// READ ALL (Admin: everything, Member: only own) with optional filters
router.get('/', async (req, res) => {
    const { status, priority } = req.query;
    const where = [];
    const params = [];

    if (req.user.role !== 'Admin') {
        where.push('t.assigned_to = ?');
        params.push(req.user.id);
    }
    if (status) { where.push('t.status = ?'); params.push(status); }
    if (priority) { where.push('t.priority = ?'); params.push(priority); }

    const sql = BASE_SELECT +
        (where.length ? ' WHERE ' + where.join(' AND ') : '') +
        ' ORDER BY t.due_date IS NULL, t.due_date ASC, t.task_id DESC';

    try {
        const [rows] = await db.query(sql, params);
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

// READ ONE
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query(BASE_SELECT + ' WHERE t.task_id = ?', [req.params.id]);
        const task = rows[0];
        if (!task) return res.status(404).json({ message: 'Task not found' });
        if (req.user.role !== 'Admin' && task.assigned_to !== req.user.id)
            return res.status(403).json({ message: 'Not your task' });
        res.json(task);
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

// UPDATE (Admin: all fields, Member: status of own task only)
router.put('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM tasks WHERE task_id = ?', [req.params.id]);
        const task = rows[0];
        if (!task) return res.status(404).json({ message: 'Task not found' });

        if (req.user.role !== 'Admin') {
            if (task.assigned_to !== req.user.id)
                return res.status(403).json({ message: 'Not your task' });
            if (!STATUSES.includes(req.body.status))
                return res.status(400).json({ message: 'A valid status is required' });
            await db.query('UPDATE tasks SET status = ? WHERE task_id = ?', [req.body.status, task.task_id]);
            return res.json({ message: 'Status updated' });
        }

        // Admin: keep old values for anything not sent
        const title = req.body.title !== undefined ? req.body.title.trim() : task.title;
        const description = req.body.description !== undefined ? req.body.description : task.description;
        const priority = req.body.priority ?? task.priority;
        const status = req.body.status ?? task.status;
        const due_date = req.body.due_date !== undefined ? (req.body.due_date || null) : task.due_date;
        const assigned_to = req.body.assigned_to !== undefined ? (req.body.assigned_to || null) : task.assigned_to;

        if (!title) return res.status(400).json({ message: 'Title is required' });
        if (!PRIORITIES.includes(priority)) return res.status(400).json({ message: 'Invalid priority' });
        if (!STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
        if (due_date && isNaN(Date.parse(due_date))) return res.status(400).json({ message: 'Invalid due date' });

        if (assigned_to) {
            const [u] = await db.query('SELECT user_id FROM users WHERE user_id = ?', [assigned_to]);
            if (!u.length) return res.status(400).json({ message: 'Assignee does not exist' });
        }

        await db.query(
            `UPDATE tasks SET title=?, description=?, priority=?, due_date=?, assigned_to=?, status=?
       WHERE task_id=?`,
            [title, description, priority, due_date, assigned_to, status, task.task_id]
        );
        res.json({ message: 'Task updated' });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

// DELETE (Admin only)
router.delete('/:id', adminOnly, async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM tasks WHERE task_id = ?', [req.params.id]);
        if (!result.affectedRows) return res.status(404).json({ message: 'Task not found' });
        res.json({ message: 'Task deleted' });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;