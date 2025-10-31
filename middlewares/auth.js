// File: middlewares/auth.js
const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    // 1. Get the token from the Authorization header
    const authHeader = req.headers['authorization'];
    // Expects: "Bearer TOKEN"
    const token = authHeader && authHeader.split(' ')[1]; 

    if (!token) {
        // Return 401 Unauthorized if token is missing
        return res.status(401).json({ message: 'Authentication required: Missing Bearer token.' });
    }

    // 2. Verify the token
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            // Return 403 Forbidden for an invalid or expired token
            return res.status(403).json({ message: 'Invalid or expired token.' });
        }
        
        // 3. Attach user ID and admin status to the request object
        req.userId = user.id; 
        req.isAdmin = user.id === process.env.ADMIN_ID; 

        next(); // Proceed to the route handler
    });
};

const generateTestToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1d' });
};

module.exports = { authenticateToken, generateTestToken };