const express = require('express');
const router = express.Router();
const Campaign = require('../models/Campaign');
const blockchain = require('../services/blockchain');

/**
 * GET /campaigns
 * Get all campaigns with optional filtering
 */
router.get('/', async (req, res) => {
    try {
        const filters = {
            status: req.query.status,
            sdg_tag: req.query.sdg_tag,
            charity_id: req.query.charity_id
        };

        const campaigns = await Campaign.getAll(filters);
        res.json({
            success: true,
            count: campaigns.length,
            data: campaigns
        });
    } catch (error) {
        console.error('Error fetching campaigns:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching campaigns',
            error: error.message
        });
    }
});

/**
 * GET /campaigns/:id
 * Get campaign by ID with detailed information
 */
router.get('/:id', async (req, res) => {
    try {
        const campaign = await Campaign.getById(req.params.id);

        if (!campaign) {
            return res.status(404).json({
                success: false,
                message: 'Campaign not found'
            });
        }

        // Get campaign statistics
        const stats = await Campaign.getStats(req.params.id);

        res.json({
            success: true,
            data: {
                ...campaign,
                stats: stats
            }
        });
    } catch (error) {
        console.error('Error fetching campaign:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching campaign',
            error: error.message
        });
    }
});

/**
 * POST /campaigns
 * Create a new campaign
 */
router.post('/', async (req, res) => {
    try {
        const { charity_id, title, description, sdg_tag, target_amount } = req.body;

        // Validate required fields
        if (!charity_id || !title || !target_amount) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: charity_id, title, target_amount'
            });
        }

        const campaign = await Campaign.create({
            charity_id,
            title,
            description,
            sdg_tag,
            target_amount
        });

        // Create blockchain block for campaign creation
        await blockchain.createBlock({
            type: 'campaign_created',
            campaign_id: campaign.id,
            charity_id,
            title,
            sdg_tag,
            target_amount
        }, 'campaign');

        res.status(201).json({
            success: true,
            message: 'Campaign created successfully',
            data: campaign
        });
    } catch (error) {
        console.error('Error creating campaign:', error);
        res.status(500).json({
            success: false,
            message: 'Error creating campaign',
            error: error.message
        });
    }
});

/**
 * GET /campaigns/:id/donations
 * Get all donations for a campaign
 */
router.get('/:id/donations', async (req, res) => {
    try {
        const donations = await Campaign.getDonations(req.params.id);

        res.json({
            success: true,
            count: donations.length,
            data: donations
        });
    } catch (error) {
        console.error('Error fetching campaign donations:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching campaign donations',
            error: error.message
        });
    }
});

/**
 * GET /campaigns/:id/disbursements
 * Get all disbursements for a campaign
 */
router.get('/:id/disbursements', async (req, res) => {
    try {
        const disbursements = await Campaign.getDisbursements(req.params.id);

        res.json({
            success: true,
            count: disbursements.length,
            data: disbursements
        });
    } catch (error) {
        console.error('Error fetching campaign disbursements:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching campaign disbursements',
            error: error.message
        });
    }
});

/**
 * PATCH /campaigns/:id/status
 * Update campaign status
 */
router.patch('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        if (!['active', 'completed', 'suspended'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be: active, completed, or suspended'
            });
        }

        await Campaign.updateStatus(req.params.id, status);

        res.json({
            success: true,
            message: 'Campaign status updated successfully'
        });
    } catch (error) {
        console.error('Error updating campaign status:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating campaign status',
            error: error.message
        });
    }
});

module.exports = router;
