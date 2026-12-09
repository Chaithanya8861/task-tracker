const jwt = require('jsonwebtoken');

exports.protect = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer '))
        return res.status(401).json({ message: 'Not authenticated' });
    try {
        req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ message: 'Invalid or expired token' });
    }
};

exports.adminOnly = (req, res, next) => {
    if (req.user.role !== 'Admin')
        return res.status(403).json({ message: 'Admin access required' });
    next();
};