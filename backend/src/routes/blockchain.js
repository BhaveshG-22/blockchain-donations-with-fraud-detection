const express = require('express');
const router = express.Router();
const blockchain = require('../services/blockchain');

/**
 * GET /blockchain/verify
 * Verify the integrity of the entire blockchain
 */
router.get('/verify', async (req, res) => {
    try {
        const verification = await blockchain.verifyChain();

        res.json({
            success: verification.valid,
            data: verification
        });
    } catch (error) {
        console.error('Error verifying blockchain:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying blockchain',
            error: error.message
        });
    }
});

/**
 * GET /blockchain/blocks
 * Get recent blocks
 */
router.get('/blocks', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const blocks = await blockchain.getRecentBlocks(limit);

        res.json({
            success: true,
            count: blocks.length,
            data: blocks
        });
    } catch (error) {
        console.error('Error fetching blocks:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching blocks',
            error: error.message
        });
    }
});

/**
 * GET /blockchain/blocks/:hash
 * Get block by hash
 */
router.get('/blocks/:hash', async (req, res) => {
    try {
        const block = await blockchain.getBlockByHash(req.params.hash);

        if (!block) {
            return res.status(404).json({
                success: false,
                message: 'Block not found'
            });
        }

        res.json({
            success: true,
            data: block
        });
    } catch (error) {
        console.error('Error fetching block:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching block',
            error: error.message
        });
    }
});

/**
 * GET /blockchain/stats
 * Get blockchain statistics
 */
router.get('/stats', async (req, res) => {
    try {
        const stats = await blockchain.getStats();

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching blockchain stats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching blockchain stats',
            error: error.message
        });
    }
});

module.exports = router;
