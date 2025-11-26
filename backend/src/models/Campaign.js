const { pool } = require('../config/database');

class Campaign {
    /**
     * Create a new campaign
     */
    static async create(campaignData) {
        const { charity_id, title, description, sdg_tag, target_amount } = campaignData;

        const [result] = await pool.query(
            `INSERT INTO campaigns (charity_id, title, description, sdg_tag, target_amount)
             VALUES (?, ?, ?, ?, ?)`,
            [charity_id, title, description, sdg_tag, target_amount]
        );

        return {
            id: result.insertId,
            ...campaignData,
            current_amount: 0,
            status: 'active'
        };
    }

    /**
     * Get all campaigns with optional filtering
     */
    static async getAll(filters = {}) {
        let query = `
            SELECT c.*, u.name as charity_name, u.email as charity_email
            FROM campaigns c
            JOIN users u ON c.charity_id = u.id
        `;
        const params = [];
        const conditions = [];

        if (filters.status) {
            conditions.push('c.status = ?');
            params.push(filters.status);
        }

        if (filters.sdg_tag) {
            conditions.push('c.sdg_tag = ?');
            params.push(filters.sdg_tag);
        }

        if (filters.charity_id) {
            conditions.push('c.charity_id = ?');
            params.push(filters.charity_id);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY c.created_at DESC';

        const [rows] = await pool.query(query, params);
        return rows;
    }

    /**
     * Get campaign by ID with detailed information
     */
    static async getById(id) {
        const [rows] = await pool.query(
            `SELECT c.*, u.name as charity_name, u.email as charity_email,
                    (SELECT COUNT(*) FROM donations WHERE campaign_id = c.id) as donation_count,
                    (SELECT COUNT(*) FROM disbursements WHERE campaign_id = c.id) as disbursement_count
             FROM campaigns c
             JOIN users u ON c.charity_id = u.id
             WHERE c.id = ?`,
            [id]
        );

        return rows.length > 0 ? rows[0] : null;
    }

    /**
     * Update campaign amount
     */
    static async updateAmount(id, amount) {
        await pool.query(
            `UPDATE campaigns SET current_amount = current_amount + ? WHERE id = ?`,
            [amount, id]
        );
    }

    /**
     * Update campaign status
     */
    static async updateStatus(id, status) {
        await pool.query(
            `UPDATE campaigns SET status = ? WHERE id = ?`,
            [status, id]
        );
    }

    /**
     * Get campaign donations
     */
    static async getDonations(campaignId) {
        const [rows] = await pool.query(
            `SELECT d.*, u.name as donor_name, u.email as donor_email
             FROM donations d
             JOIN users u ON d.donor_id = u.id
             WHERE d.campaign_id = ?
             ORDER BY d.timestamp DESC`,
            [campaignId]
        );

        return rows;
    }

    /**
     * Get campaign disbursements
     */
    static async getDisbursements(campaignId) {
        const [rows] = await pool.query(
            `SELECT * FROM disbursements
             WHERE campaign_id = ?
             ORDER BY timestamp DESC`,
            [campaignId]
        );

        return rows;
    }

    /**
     * Get campaign statistics
     */
    static async getStats(campaignId) {
        const [rows] = await pool.query(
            `SELECT
                COUNT(DISTINCT d.donor_id) as unique_donors,
                COUNT(d.id) as total_donations,
                SUM(d.amount) as total_donated,
                AVG(d.amount) as avg_donation,
                SUM(CASE WHEN d.risk_score > 0.7 THEN 1 ELSE 0 END) as high_risk_donations,
                (SELECT SUM(amount) FROM disbursements WHERE campaign_id = ?) as total_disbursed
             FROM donations d
             WHERE d.campaign_id = ?`,
            [campaignId, campaignId]
        );

        return rows[0];
    }
}

module.exports = Campaign;
