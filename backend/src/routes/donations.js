const express = require('express');
const router = express.Router();
const Donation = require('../models/Donation');

/**
 * GET /donations
 * Get all donations with optional filtering
 */
router.get('/', async (req, res) => {
    try {
        const filters = {
            donor_id: req.query.donor_id,
            campaign_id: req.query.campaign_id,
            status: req.query.status,
            min_risk_score: req.query.min_risk_score,
            limit: req.query.limit
        };

        const donations = await Donation.getAll(filters);

        res.json({
            success: true,
            count: donations.length,
            data: donations
        });
    } catch (error) {
        console.error('Error fetching donations:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching donations',
            error: error.message
        });
    }
});

/**
 * GET /donations/:id
 * Get donation by ID with blockchain verification
 */
router.get('/:id', async (req, res) => {
    try {
        const donation = await Donation.getById(req.params.id);

        if (!donation) {
            return res.status(404).json({
                success: false,
                message: 'Donation not found'
            });
        }

        res.json({
            success: true,
            data: donation
        });
    } catch (error) {
        console.error('Error fetching donation:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching donation',
            error: error.message
        });
    }
});

/**
 * POST /donations
 * Create a new donation (donate to a campaign)
 */
router.post('/', async (req, res) => {
    try {
        const { donor_id, campaign_id, amount, payment_method, ip_address } = req.body;

        // Validate required fields
        if (!donor_id || !campaign_id || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: donor_id, campaign_id, amount'
            });
        }

        // Validate amount
        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Amount must be greater than 0'
            });
        }

        const donation = await Donation.create({
            donor_id,
            campaign_id,
            amount,
            payment_method: payment_method || 'credit_card',
            ip_address: ip_address || req.ip
        });

        res.status(201).json({
            success: true,
            message: 'Donation created successfully and recorded on blockchain',
            data: donation
        });
    } catch (error) {
        console.error('Error creating donation:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating donation',
            error: error.message
        });
    }
});

/**
 * GET /donations/:id/verify
 * Verify donation on blockchain
 */
router.get('/:id/verify', async (req, res) => {
    try {
        const verification = await Donation.verifyOnBlockchain(req.params.id);

        res.json({
            success: verification.verified,
            data: verification
        });
    } catch (error) {
        console.error('Error verifying donation:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying donation',
            error: error.message
        });
    }
});

/**
 * GET /donations/flagged/all
 * Get all flagged (high-risk) donations
 */
router.get('/flagged/all', async (req, res) => {
    try {
        const flaggedDonations = await Donation.getFlaggedDonations();

        res.json({
            success: true,
            count: flaggedDonations.length,
            data: flaggedDonations
        });
    } catch (error) {
        console.error('Error fetching flagged donations:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching flagged donations',
            error: error.message
        });
    }
});

/**
 * GET /donations/stats
 * Get donation statistics
 */
router.get('/stats/overview', async (req, res) => {
    try {
        const stats = await Donation.getStats();

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching donation stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching donation stats',
            error: error.message
        });
    }
});

/**
 * PATCH /donations/:id/risk-score
 * Update donation risk score (used by fraud detection system)
 */
router.patch('/:id/risk-score', async (req, res) => {
    try {
        const { risk_score } = req.body;

        if (risk_score === undefined || risk_score < 0 || risk_score > 1) {
            return res.status(400).json({
                success: false,
                message: 'Invalid risk_score. Must be between 0 and 1'
            });
        }

        await Donation.updateRiskScore(req.params.id, risk_score);

        res.json({
            success: true,
            message: 'Risk score updated successfully'
        });
    } catch (error) {
        console.error('Error updating risk score:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating risk score',
            error: error.message
        });
    }
});

module.exports = router;
