const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const { testConnection } = require('./config/database');

// Import routes
const campaignsRouter = require('./routes/campaigns');
const donationsRouter = require('./routes/donations');
const disbursementsRouter = require('./routes/disbursements');
const blockchainRouter = require('./routes/blockchain');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'Blockchain Donation System'
    });
});

// API routes
app.use('/api/campaigns', campaignsRouter);
app.use('/api/donations', donationsRouter);
app.use('/api/disbursements', disbursementsRouter);
app.use('/api/blockchain', blockchainRouter);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Blockchain-based Donation System API',
        version: '1.0.0',
        description: 'Hybrid blockchain donation platform with fraud detection',
        endpoints: {
            campaigns: '/api/campaigns',
            donations: '/api/donations',
            disbursements: '/api/disbursements',
            blockchain: '/api/blockchain'
        },
        documentation: 'See README.md for detailed API documentation'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint not found'
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Start server
async function startServer() {
    try {
        // Test database connection
        const dbConnected = await testConnection();

        if (!dbConnected) {
            console.error('Failed to connect to database. Please check your configuration.');
            process.exit(1);
        }

        app.listen(PORT, () => {
            console.log('='.repeat(50));
            console.log('Blockchain Donation System - Backend Server');
            console.log('='.repeat(50));
            console.log(`Server running on: http://localhost:${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log('='.repeat(50));
            console.log('\nAvailable endpoints:');
            console.log(`  - GET  /health`);
            console.log(`  - GET  /api/campaigns`);
            console.log(`  - POST /api/campaigns`);
            console.log(`  - POST /api/donations`);
            console.log(`  - GET  /api/donations`);
            console.log(`  - POST /api/disbursements`);
            console.log(`  - GET  /api/blockchain/verify`);
            console.log(`  - GET  /api/blockchain/stats`);
            console.log('='.repeat(50));
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();

module.exports = app;
