// File: server.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const workoutRoutes = require('./routes/workouts');
const { authenticateToken } = require('./middlewares/auth');

// Load environment variables
dotenv.config();

const app = express();
// Task: Use process.env.PORT
const PORT = process.env.PORT || 5000; 

// --- Middleware Setup ---

// Task: Ensure proper CORS headers (for frontend integration)
app.use(cors({
    origin: '*', // Allow all origins for simplicity in testing
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
}));

// Middleware for parsing JSON request bodies
app.use(express.json());

// --- Routes ---

// Public helper route for token generation
app.use('/api', workoutRoutes); 

// Health check route (Good practice for deployment and server status)
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Apply authentication middleware to all main API routes
// Note: This applies 'authenticateToken' to all requests starting with /api/workouts
app.use('/api/workouts', authenticateToken, workoutRoutes); 


// --- Global Error Handler (Handles unexpected errors gracefully) ---
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        message: 'An unexpected server error occurred.',
        error: process.env.NODE_ENV === 'production' ? null : err.message
    });
});


// Start the server
app.listen(PORT, () => {
    // Task: console.log('Server running') on successful startup
    console.log(`Server running on port ${PORT}`);
});
