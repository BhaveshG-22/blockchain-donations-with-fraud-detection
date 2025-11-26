-- Database Schema for Blockchain Donation System
-- Inspired by Li et al.'s charity system architecture

CREATE DATABASE IF NOT EXISTS blockchain_donations;
USE blockchain_donations;

-- Users table (donors, charities, admins, regulators)
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role ENUM('donor', 'charity', 'admin', 'regulator') NOT NULL,
    password_hash VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Campaigns table (fundraising campaigns with SDG tags)
CREATE TABLE IF NOT EXISTS campaigns (
    id INT AUTO_INCREMENT PRIMARY KEY,
    charity_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    sdg_tag VARCHAR(50),
    target_amount DECIMAL(15, 2) NOT NULL,
    current_amount DECIMAL(15, 2) DEFAULT 0.00,
    status ENUM('active', 'completed', 'suspended') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (charity_id) REFERENCES users(id),
    INDEX idx_charity (charity_id),
    INDEX idx_status (status),
    INDEX idx_sdg (sdg_tag)
);

-- Donations table (with blockchain linkage and risk scoring)
CREATE TABLE IF NOT EXISTS donations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    donor_id INT NOT NULL,
    campaign_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tx_hash VARCHAR(64),
    block_hash VARCHAR(64),
    block_id INT,
    risk_score DECIMAL(3, 2) DEFAULT NULL,
    status ENUM('pending_risk', 'approved', 'flagged', 'rejected') DEFAULT 'pending_risk',
    payment_method VARCHAR(50),
    ip_address VARCHAR(45),
    FOREIGN KEY (donor_id) REFERENCES users(id),
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
    INDEX idx_donor (donor_id),
    INDEX idx_campaign (campaign_id),
    INDEX idx_risk (risk_score),
    INDEX idx_status (status),
    INDEX idx_timestamp (timestamp)
);

-- Disbursements table (fund usage tracking)
CREATE TABLE IF NOT EXISTS disbursements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tx_hash VARCHAR(64),
    block_hash VARCHAR(64),
    block_id INT,
    description TEXT,
    recipient VARCHAR(255),
    status ENUM('pending', 'completed', 'verified') DEFAULT 'pending',
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
    INDEX idx_campaign (campaign_id),
    INDEX idx_timestamp (timestamp)
);

-- Blockchain simulator table
CREATE TABLE IF NOT EXISTS blocks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    prev_hash VARCHAR(64),
    data_json TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    hash VARCHAR(64) UNIQUE NOT NULL,
    block_type ENUM('donation', 'disbursement', 'campaign') NOT NULL,
    INDEX idx_hash (hash),
    INDEX idx_prev_hash (prev_hash),
    INDEX idx_type (block_type)
);

-- Artifacts table (receipts, photos, etc.)
CREATE TABLE IF NOT EXISTS artifacts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    campaign_id INT,
    disbursement_id INT,
    type ENUM('receipt', 'photo', 'document', 'report') NOT NULL,
    url VARCHAR(512),
    file_hash VARCHAR(64),
    description TEXT,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
    FOREIGN KEY (disbursement_id) REFERENCES disbursements(id),
    INDEX idx_campaign (campaign_id),
    INDEX idx_disbursement (disbursement_id)
);

-- Insert sample data
INSERT INTO users (name, email, role) VALUES
('John Doe', 'john@example.com', 'donor'),
('Save the Planet', 'contact@saveplanet.org', 'charity'),
('Admin User', 'admin@system.com', 'admin'),
('Regulator', 'regulator@gov.org', 'regulator');

INSERT INTO campaigns (charity_id, title, description, sdg_tag, target_amount) VALUES
(2, 'Clean Water Initiative', 'Providing clean water to rural communities', 'SDG6', 50000.00),
(2, 'Education for All', 'Building schools in underserved areas', 'SDG4', 100000.00),
(2, 'Climate Action Project', 'Reforestation and carbon offset programs', 'SDG13', 75000.00);

-- Create genesis block
INSERT INTO blocks (prev_hash, data_json, hash, block_type) VALUES
('0', '{"type":"genesis","message":"Blockchain Donation System Initialized"}',
SHA2(CONCAT('0', '{"type":"genesis","message":"Blockchain Donation System Initialized"}', UNIX_TIMESTAMP()), 256),
'campaign');
