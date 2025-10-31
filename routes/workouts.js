// File: routes/workouts.js
const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { generateTestToken } = require('../middlewares/auth');

const WORKOUTS_FILE = path.join(__dirname, '..', 'workouts.json');

// --- Utility Functions for File I/O ---
const readWorkouts = () => {
    try {
        return JSON.parse(fs.readFileSync(WORKOUTS_FILE, 'utf8'));
    } catch (error) {
        console.error("Error reading/parsing workouts.json:", error.message);
        // Task: Handle missing or corrupted files gracefully
        return []; 
    }
};

const writeWorkouts = (workouts) => {
    try {
        fs.writeFileSync(WORKOUTS_FILE, JSON.stringify(workouts, null, 2), 'utf8');
    } catch (error) {
        console.error("Error writing to workouts.json:", error.message);
    }
};

// --- Task 1: Add a new workout entry (POST /api/workouts) ---
router.post('/', (req, res) => {
    const workouts = readWorkouts();
    const { date, exercise, duration, caloriesBurned, notes } = req.body;
    const userId = req.userId; // Set by authenticateToken

    // 1. Simple validation (Task: Validate data)
    if (!date || !exercise || !duration || !caloriesBurned) {
        return res.status(400).json({ message: 'Missing required fields: date, exercise, duration (in minutes), or caloriesBurned.' });
    }
    const numDuration = Number(duration);
    const numCalories = Number(caloriesBurned);
    if (isNaN(numDuration) || numDuration <= 0 || isNaN(numCalories) || numCalories <= 0) {
        return res.status(400).json({ message: 'Duration and caloriesBurned must be positive numbers.' });
    }
    
    // 2. Reject duplicate workouts (Task: Reject duplicate submissions)
    const isDuplicate = workouts.some(w => 
        w.date === date && 
        w.exercise.toLowerCase() === exercise.toLowerCase() &&
        w.userId === userId
    );
    if (isDuplicate) {
        return res.status(409).json({ message: 'Duplicate workout: An entry for this date, exercise, and user already exists.' });
    }
    
    // 3. Create the new workout object
    const newWorkout = {
        id: uuidv4(), // Task: Automatically generate a unique id
        userId: userId, // Task: Authenticated users can submit workouts
        date,
        exercise,
        duration: numDuration,
        caloriesBurned: numCalories,
        notes: notes || null
    };

    // 4. Store and return
    workouts.push(newWorkout);
    writeWorkouts(workouts);

    res.status(201).json(newWorkout); // Task: Returns 201
});

// --- Task 2: Get all workouts with filtering (GET /api/workouts) ---
router.get('/', (req, res) => {
    let workouts = readWorkouts();
    const { exercise, date, sort } = req.query; // Task: Accept optional query parameters

    // 1. Filtering
    let filteredWorkouts = workouts.filter(w => {
        // Filter by exercise type (case-insensitive)
        if (exercise && w.exercise.toLowerCase() !== exercise.toLowerCase()) {
            return false;
        }
        // Filter by specific date
        if (date && w.date !== date) {
            return false;
        }
        return true;
    });

    // 2. Sorting
    if (sort) {
        const [field, order] = sort.split(':'); // e.g., duration:asc
        const validFields = ['duration', 'caloriesBurned'];
        const validOrder = ['asc', 'desc'];

        if (validFields.includes(field) && validOrder.includes(order)) {
            filteredWorkouts.sort((a, b) => {
                const aVal = a[field];
                const bVal = b[field];

                if (order === 'asc') {
                    return aVal - bVal;
                } else {
                    return bVal - aVal;
                }
            });
        }
    }

    // Task: Return results as a JSON array (or empty array if no matches)
    res.status(200).json(filteredWorkouts); 
});


// --- Task 3: Update an existing workout (PUT /api/workouts/:id) ---
router.put('/:id', (req, res) => {
    const workouts = readWorkouts();
    const { id } = req.params;
    const updateData = req.body;
    const workoutIndex = workouts.findIndex(w => w.id === id);

    // 1. Validate that the workout exists (Task 3)
    if (workoutIndex === -1) {
        return res.status(404).json({ message: 'Invalid workout ID: Resource not found.' });
    }

    const existingWorkout = workouts[workoutIndex];

    // 2. Authorization (Task: Only the user who submitted or admin can update)
    const isOwner = existingWorkout.userId === req.userId;
    const isAdmin = req.isAdmin; 

    if (!isOwner && !isAdmin) {
        // Task: Return meaningful error messages for unauthorized users
        return res.status(403).json({ message: 'Unauthorized: You can only update your own workout entries.' });
    }

    // 3. Apply updates
    const validFields = ['duration', 'caloriesBurned', 'notes', 'exercise'];
    let hasValidUpdate = false;
    let updatedWorkout = { ...existingWorkout };

    for (const key of validFields) {
        if (updateData.hasOwnProperty(key)) {
            // Task: Validate data
            if ((key === 'duration' || key === 'caloriesBurned') && (isNaN(updateData[key]) || Number(updateData[key]) <= 0)) {
                return res.status(400).json({ message: `${key} must be a positive number.` });
            }
            updatedWorkout[key] = updateData[key];
            hasValidUpdate = true;
        }
    }
    
    // Task: Keep id, date, and userId unchanged
    if (!hasValidUpdate) {
        return res.status(400).json({ message: 'No valid fields (duration, caloriesBurned, notes, or exercise) provided for update.' });
    }

    // 4. Store and return
    workouts[workoutIndex] = updatedWorkout;
    writeWorkouts(workouts);

    res.status(200).json(updatedWorkout); 
});

// --- Task 4: Delete a workout (DELETE /api/workouts/:id) ---
router.delete('/:id', (req, res) => {
    let workouts = readWorkouts();
    const { id } = req.params;
    const workoutIndex = workouts.findIndex(w => w.id === id);

    // 1. Validate that the workout exists (Task 4)
    if (workoutIndex === -1) {
        return res.status(404).json({ message: 'Invalid workout ID: Resource not found.' });
    }

    const existingWorkout = workouts[workoutIndex];

    // 2. Authorization (Task: Only the user who submitted or admin can delete)
    const isOwner = existingWorkout.userId === req.userId;
    const isAdmin = req.isAdmin;

    if (!isOwner && !isAdmin) {
        return res.status(403).json({ message: 'Unauthorized: You can only delete your own workout entries.' });
    }

    // 3. Remove the workout (Task 4)
    workouts.splice(workoutIndex, 1);
    writeWorkouts(workouts);

    // 4. Return success message (Task 4)
    res.status(200).json({ message: `Workout with ID ${id} deleted successfully.` });
});


// --- Helper endpoint for token generation (MUST NOT require authentication middleware) ---
router.post('/login', (req, res) => {
    // Simple mock login for testing
    const { userId } = req.body; 
    if (!userId) {
        return res.status(400).json({ message: "Please provide a userId to generate a token." });
    }
    
    const token = generateTestToken(userId);

    res.json({ 
        message: `Token generated successfully for user ${userId}.,`,
        token: token,
        // Provide the admin token for easy testing of deletion/updates
        'admin-token': generateTestToken(process.env.ADMIN_ID)
    });
});


module.exports = router;