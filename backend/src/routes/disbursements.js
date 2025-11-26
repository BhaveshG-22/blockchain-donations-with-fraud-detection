const express = require('express');
const router = express.Router();
const Disbursement = require('../models/Disbursement');

/**
 * GET /disbursements
 * Get all disbursements with optional filtering
 */
router.get('/', async (req, res) => {
    try {
        const filters = {
            campaign_id: req.query.campaign_id,
            status: req.query.status,
            limit: req.query.limit
        };

        const disbursements = await Disbursement.getAll(filters);

        res.json({
            success: true,
            count: disbursements.length,
            data: disbursements
        });
    } catch (error) {
        console.error('Error fetching disbursements:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching disbursements',
            error: error.message
        });
    }
});

/**
 * GET /disbursements/:id
 * Get disbursement by ID
 */
router.get('/:id', async (req, res) => {
    try {
        const disbursement = await Disbursement.getById(req.params.id);

        if (!disbursement) {
            return res.status(404).json({
                success: false,
                message: 'Disbursement not found'
            });
        }

        res.json({
            success: true,
            data: disbursement
        });
    } catch (error) {
        console.error('Error fetching disbursement:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching disbursement',
            error: error.message
        });
    }
});

/**
 * POST /disbursements
 * Create a new disbursement (record fund usage)
 */
router.post('/', async (req, res) => {
    try {
        const { campaign_id, amount, description, recipient } = req.body;

        // Validate required fields
        if (!campaign_id || !amount || !description) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: campaign_id, amount, description'
            });
        }

        // Validate amount
        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        const disbursement = await Disbursement.create({
            campaign_id,
            amount,
            description,
            recipient: recipient || 'Not specified'
        });

        res.status(201).json({
            success: true,
            message: 'Disbursement created successfully and recorded on blockchain',
            data: disbursement
        });
    } catch (error) {
        console.error('Error creating disbursement:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating disbursement',
            error: error.message
        });
    }
});

/**
 * GET /disbursements/:id/verify
 * Verify disbursement on blockchain
 */
router.get('/:id/verify', async (req, res) => {
    try {
        const verification = await Disbursement.verifyOnBlockchain(req.params.id);

        res.json({
            success: verification.verified,
            data: verification
        });
    } catch (error) {
        console.error('Error verifying disbursement:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying disbursement',
            error: error.message
        });
    }
});

/**
 * PATCH /disbursements/:id/status
 * Update disbursement status
 */
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        if (!['pending', 'completed', 'verified'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be: pending, completed, or verified'
            });
        }

        await Disbursement.updateStatus(req.params.id, status);

        res.json({
            success: true,
            message: 'Disbursement status updated successfully'
        });
    } catch (error) {
        console.error('Error updating disbursement status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating disbursement status',
            error: error.message
        });
    }
});

/**
 * GET /disbursements/stats/overview
 * Get disbursement statistics
 */
router.get('/stats/overview', async (req, res) => {
    try {
        const stats = await Disbursement.getStats();

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching disbursement stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching disbursement stats',
            error: error.message
        });
    }
});

module.exports = router;
