const { pool } = require('../config/database');
const blockchain = require('../services/blockchain');

class Disbursement {
    /**
     * Create a new disbursement and record it on blockchain
     */
    static async create(disbursementData) {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const { campaign_id, amount, description, recipient } = disbursementData;

            // Check if campaign has enough funds
            const [campaigns] = await connection.query(
                `SELECT current_amount FROM campaigns WHERE id = ?`,
                [campaign_id]
            );

            if (campaigns.length === 0) {
                throw new Error('Campaign not found');
            }

            if (campaigns[0].current_amount < amount) {
                throw new Error('Insufficient funds in campaign');
            }

            // Create blockchain block for this disbursement
            const blockData = {
                type: 'disbursement',
                campaign_id,
                amount,
                description,
                recipient,
                timestamp: new Date().toISOString()
            };

            const block = await blockchain.createBlock(blockData, 'disbursement');

            // Insert disbursement record
            const [result] = await connection.query(
                `INSERT INTO disbursements
                 (campaign_id, amount, description, recipient, tx_hash, block_hash, block_id, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
                [campaign_id, amount, description, recipient, block.hash.substring(0, 16), block.hash, block.blockId]
            );

            // Update campaign current_amount (subtract disbursement)
            await connection.query(
                `UPDATE campaigns SET current_amount = current_amount - ? WHERE id = ?`,
                [amount, campaign_id]
            );

            await connection.commit();

            return {
                id: result.insertId,
                ...disbursementData,
                tx_hash: block.hash.substring(0, 16),
                block_hash: block.hash,
                block_id: block.blockId,
                status: 'pending'
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * Get disbursement by ID
     */
    static async getById(id) {
        const [rows] = await pool.query(
            `SELECT d.*, c.title as campaign_title, c.charity_id
             FROM disbursements d
             JOIN campaigns c ON d.campaign_id = c.id
             WHERE d.id = ?`,
            [id]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    /**
     * Get all disbursements with filtering
     */
    static async getAll(filters = {}) {
        let query = `
            SELECT d.*, c.title as campaign_title, u.name as charity_name
            FROM disbursements d
            JOIN campaigns c ON d.campaign_id = c.id
            JOIN users u ON c.charity_id = u.id
        `;
        const params = [];
        const conditions = [];

        if (filters.campaign_id) {
            conditions.push('d.campaign_id = ?');
            params.push(filters.campaign_id);
        }

        if (filters.status) {
            conditions.push('d.status = ?');
            params.push(filters.status);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY d.timestamp DESC';

        if (filters.limit) {
            query += ' LIMIT ?';
            params.push(parseInt(filters.limit));
        }

        const [rows] = await pool.query(query, params);
        return rows;
    }

    /**
     * Update disbursement status
     */
    static async updateStatus(id, status) {
        await pool.query(
            `UPDATE disbursements SET status = ? WHERE id = ?`,
            [status, id]
        );
    }

    /**
     * Verify disbursement on blockchain
     */
    static async verifyOnBlockchain(id) {
        const disbursement = await this.getById(id);

        if (!disbursement || !disbursement.block_hash) {
            return { verified: false, message: 'Disbursement not found or not on blockchain' };
        }

        const block = await blockchain.getBlockByHash(disbursement.block_hash);

        if (!block) {
            return { verified: false, message: 'Block not found on blockchain' };
        }

        // Verify the data matches
        const blockData = block.data;
        const matches =
            blockData.campaign_id === disbursement.campaign_id &&
            parseFloat(blockData.amount) === parseFloat(disbursement.amount);

        return {
            verified: matches,
            block: block,
            message: matches ? 'Disbursement verified on blockchain' : 'Data mismatch'
        };
    }

    /**
     * Get disbursement statistics
     */
    static async getStats() {
        const [rows] = await pool.query(`
            SELECT
                COUNT(*) as total_disbursements,
                SUM(amount) as total_amount,
                AVG(amount) as avg_amount,
                COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_count,
                COUNT(CASE WHEN status = 'verified' THEN 1 END) as verified_count
            FROM disbursements
        `);

        return rows[0];
    }
}

module.exports = Disbursement;
