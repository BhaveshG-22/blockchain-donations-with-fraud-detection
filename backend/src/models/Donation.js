const { pool } = require('../config/database');
const blockchain = require('../services/blockchain');

class Donation {
    /**
     * Create a new donation and record it on blockchain
     */
    static async create(donationData) {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            const { donor_id, campaign_id, amount, payment_method, ip_address } = donationData;

            // Create blockchain block for this donation
            const blockData = {
                type: 'donation',
                donor_id,
                campaign_id,
                amount,
                timestamp: new Date().toISOString()
            };

            const block = await blockchain.createBlock(blockData, 'donation');

            // Insert donation record
            const [result] = await connection.query(
                `INSERT INTO donations
                 (donor_id, campaign_id, amount, tx_hash, block_hash, block_id, payment_method, ip_address, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending_risk')`,
                [donor_id, campaign_id, amount, block.hash.substring(0, 16), block.hash, block.blockId, payment_method, ip_address]
            );

            // Update campaign current_amount
            await connection.query(
                `UPDATE campaigns SET current_amount = current_amount + ? WHERE id = ?`,
                [amount, campaign_id]
            );

            await connection.commit();

            return {
                id: result.insertId,
                ...donationData,
                tx_hash: block.hash.substring(0, 16),
                block_hash: block.hash,
                block_id: block.blockId,
                status: 'pending_risk'
            };
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * Get donation by ID
     */
    static async getById(id) {
        const [rows] = await pool.query(
            `SELECT d.*, u.name as donor_name, u.email as donor_email,
                    c.title as campaign_title
             FROM donations d
             JOIN users u ON d.donor_id = u.id
             JOIN campaigns c ON d.campaign_id = c.id
             WHERE d.id = ?`,
            [id]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    /**
     * Get all donations with filtering
     */
    static async getAll(filters = {}) {
        let query = `
            SELECT d.*, u.name as donor_name, c.title as campaign_title
            FROM donations d
            JOIN users u ON d.donor_id = u.id
            JOIN campaigns c ON d.campaign_id = c.id
        `;
        const params = [];
        const conditions = [];

        if (filters.donor_id) {
            conditions.push('d.donor_id = ?');
            params.push(filters.donor_id);
        }

        if (filters.campaign_id) {
            conditions.push('d.campaign_id = ?');
            params.push(filters.campaign_id);
        }

        if (filters.status) {
            conditions.push('d.status = ?');
            params.push(filters.status);
        }

        if (filters.min_risk_score !== undefined) {
            conditions.push('d.risk_score >= ?');
            params.push(filters.min_risk_score);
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
     * Update donation risk score
     */
    static async updateRiskScore(id, riskScore) {
        let status = 'approved';
        if (riskScore > 0.7) {
            status = 'flagged';
        } else if (riskScore > 0.9) {
            status = 'rejected';
        }

        await pool.query(
            `UPDATE donations SET risk_score = ?, status = ? WHERE id = ?`,
            [riskScore, status, id]
        );
    }

    /**
     * Batch update risk scores (used by fraud detection script)
     */
    static async batchUpdateRiskScores(riskScores) {
        const connection = await pool.getConnection();

        try {
            await connection.beginTransaction();

            for (const { donation_id, risk_score } of riskScores) {
                let status = 'approved';
                if (risk_score > 0.7) {
                    status = 'flagged';
                } else if (risk_score > 0.9) {
                    status = 'rejected';
                }

                await connection.query(
                    `UPDATE donations SET risk_score = ?, status = ? WHERE id = ?`,
                    [risk_score, status, donation_id]
                );
            }

            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }

    /**
     * Get flagged donations (high risk)
     */
    static async getFlaggedDonations() {
        const [rows] = await pool.query(
            `SELECT d.*, u.name as donor_name, u.email as donor_email,
                    c.title as campaign_title
             FROM donations d
             JOIN users u ON d.donor_id = u.id
             JOIN campaigns c ON d.campaign_id = c.id
             WHERE d.status = 'flagged' OR d.risk_score > 0.7
             ORDER BY d.risk_score DESC, d.timestamp DESC`
        );

        return rows;
    }

    /**
     * Get donation statistics
     */
    static async getStats() {
        const [rows] = await pool.query(`
            SELECT
                COUNT(*) as total_donations,
                SUM(amount) as total_amount,
                AVG(amount) as avg_amount,
                COUNT(DISTINCT donor_id) as unique_donors,
                COUNT(CASE WHEN status = 'flagged' THEN 1 END) as flagged_count,
                COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_count,
                AVG(risk_score) as avg_risk_score
            FROM donations
        `);

        return rows[0];
    }

    /**
     * Verify donation on blockchain
     */
    static async verifyOnBlockchain(id) {
        const donation = await this.getById(id);

        if (!donation || !donation.block_hash) {
            return { verified: false, message: 'Donation not found or not on blockchain' };
        }

        const block = await blockchain.getBlockByHash(donation.block_hash);

        if (!block) {
            return { verified: false, message: 'Block not found on blockchain' };
        }

        // Verify the data matches
        const blockData = block.data;
        const matches =
            blockData.donor_id === donation.donor_id &&
            blockData.campaign_id === donation.campaign_id &&
            parseFloat(blockData.amount) === parseFloat(donation.amount);

        return {
            verified: matches,
            block: block,
            message: matches ? 'Donation verified on blockchain' : 'Data mismatch'
        };
    }
}

module.exports = Donation;
