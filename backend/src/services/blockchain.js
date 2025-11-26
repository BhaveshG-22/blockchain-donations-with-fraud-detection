const crypto = require('crypto');
const { pool } = require('../config/database');

/**
 * Blockchain Simulator Service
 * Implements a simple blockchain using database storage
 * Each block contains: prev_hash, data_json, timestamp, hash
 * Inspired by Li et al.'s hybrid storage approach
 */

class BlockchainSimulator {
    /**
     * Create a new block in the blockchain
     * @param {Object} data - The data to store in the block
     * @param {string} blockType - Type of block (donation, disbursement, campaign)
     * @returns {Object} Block details including hash
     */
    async createBlock(data, blockType = 'donation') {
        try {
            // Get the latest block
            const [rows] = await pool.query(
                'SELECT hash FROM blocks ORDER BY id DESC LIMIT 1'
            );

            const prevHash = rows.length > 0 ? rows[0].hash : '0';
            const timestamp = new Date().toISOString();
            const dataJson = JSON.stringify(data);

            // Calculate hash: SHA256(prev_hash + data + timestamp)
            const hash = crypto
                .createHash('sha256')
                .update(prevHash + dataJson + timestamp)
                .digest('hex');

            // Insert block into database
            const [result] = await pool.query(
                `INSERT INTO blocks (prev_hash, data_json, timestamp, hash, block_type)
                 VALUES (?, ?, ?, ?, ?)`,
                [prevHash, dataJson, timestamp, hash, blockType]
            );

            return {
                blockId: result.insertId,
                hash: hash,
                prevHash: prevHash,
                timestamp: timestamp,
                data: data,
                blockType: blockType
            };
        } catch (error) {
            console.error('Error creating block:', error);
            throw error;
        }
    }

    /**
     * Verify the integrity of the blockchain
     * @returns {Object} Verification result
     */
    async verifyChain() {
        try {
            const [blocks] = await pool.query(
                'SELECT * FROM blocks ORDER BY id ASC'
            );

            for (let i = 1; i < blocks.length; i++) {
                const currentBlock = blocks[i];
                const previousBlock = blocks[i - 1];

                // Verify prev_hash linkage
                if (currentBlock.prev_hash !== previousBlock.hash) {
                    return {
                        valid: false,
                        message: `Block ${currentBlock.id} has invalid prev_hash`,
                        blockId: currentBlock.id
                    };
                }

                // Verify hash calculation
                const calculatedHash = crypto
                    .createHash('sha256')
                    .update(
                        currentBlock.prev_hash +
                        currentBlock.data_json +
                        new Date(currentBlock.timestamp).toISOString()
                    )
                    .digest('hex');

                if (calculatedHash !== currentBlock.hash) {
                    return {
                        valid: false,
                        message: `Block ${currentBlock.id} has invalid hash`,
                        blockId: currentBlock.id
                    };
                }
            }

            return {
                valid: true,
                message: 'Blockchain is valid',
                totalBlocks: blocks.length
            };
        } catch (error) {
            console.error('Error verifying chain:', error);
            throw error;
        }
    }

    /**
     * Get block by hash
     * @param {string} hash - Block hash
     * @returns {Object} Block data
     */
    async getBlockByHash(hash) {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM blocks WHERE hash = ?',
                [hash]
            );

            if (rows.length === 0) {
                return null;
            }

            const block = rows[0];
            return {
                ...block,
                data: JSON.parse(block.data_json)
            };
        } catch (error) {
            console.error('Error getting block:', error);
            throw error;
        }
    }

    /**
     * Get recent blocks
     * @param {number} limit - Number of blocks to retrieve
     * @returns {Array} Array of blocks
     */
    async getRecentBlocks(limit = 10) {
        try {
            const [rows] = await pool.query(
                'SELECT * FROM blocks ORDER BY id DESC LIMIT ?',
                [limit]
            );

            return rows.map(block => ({
                ...block,
                data: JSON.parse(block.data_json)
            }));
        } catch (error) {
            console.error('Error getting recent blocks:', error);
            throw error;
        }
    }

    /**
     * Get blockchain statistics
     * @returns {Object} Blockchain stats
     */
    async getStats() {
        try {
            const [stats] = await pool.query(`
                SELECT
                    COUNT(*) as total_blocks,
                    COUNT(CASE WHEN block_type = 'donation' THEN 1 END) as donation_blocks,
                    COUNT(CASE WHEN block_type = 'disbursement' THEN 1 END) as disbursement_blocks,
                    COUNT(CASE WHEN block_type = 'campaign' THEN 1 END) as campaign_blocks,
                    MIN(timestamp) as first_block_time,
                    MAX(timestamp) as latest_block_time
                FROM blocks
            `);

            return stats[0];
        } catch (error) {
            console.error('Error getting blockchain stats:', error);
            throw error;
        }
    }
}

module.exports = new BlockchainSimulator();
