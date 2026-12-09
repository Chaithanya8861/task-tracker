const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

router.post('/signup', async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6)
        return res.status(400).json({ message: 'Name, email and a password of 6+ characters are required' });
    try {
        const [exists] = await db.query('SELECT user_id FROM users WHERE email = ?', [email]);
        if (exists.length) return res.status(409).json({ message: 'Email already registered' });

        const hash = await bcrypt.hash(password, 10);
        await db.query('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, "Member")',
            [name, email, hash]);
        res.status(201).json({ message: 'Account created' });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        const user = rows[0];
        if (!user || !(await bcrypt.compare(password, user.password)))
            return res.status(401).json({ message: 'Invalid email or password' });

        const token = jwt.sign({ id: user.user_id, role: user.role },
            process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token, user: { id: user.user_id, name: user.name, email: user.email, role: user.role } });
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;