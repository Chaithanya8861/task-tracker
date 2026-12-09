const router = require('express').Router();
const db = require('../config/db');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT user_id, name, email, role FROM users WHERE role = "Member" ORDER BY name'
        );
        res.json(rows);
    } catch (e) {
        console.error(e);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;