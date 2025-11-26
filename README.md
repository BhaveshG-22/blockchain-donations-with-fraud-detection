# Blockchain-Based Donation System with Fraud Detection

A transparent donation platform combining blockchain technology with graph-based fraud detection. This system implements a hybrid storage approach (on-chain + off-chain) inspired by Li et al.'s charity traceability system and fraud detection methods inspired by BRIGHT's graph neural network approach.

## Overview

### Key Features

1. **Hybrid Blockchain Storage**
   - On-chain: Donation and disbursement hashes for immutability
   - Off-chain: User profiles, campaign details, SDG tags (MySQL)
   - Simple blockchain simulator using SHA-256 hashing

2. **Fraud Detection System**
   - Graph-based transaction analysis using NetworkX
   - Risk scoring based on multiple factors:
     - Donor degree (number of campaigns donated to)
     - Shared payment methods
     - Bursty donation patterns
     - IP address sharing
     - Amount anomalies
   - Inspired by BRIGHT's Two-Stage Directed Graph approach

3. **Complete Donation Workflow**
   - Donor → Campaign → Disbursement tracking
   - Transparent fund usage monitoring
   - SDG (Sustainable Development Goals) tagging
   - Real-time blockchain verification

4. **Admin Dashboard**
   - Risk score monitoring
   - Flagged donations review
   - Blockchain integrity verification
   - Campaign and donation statistics

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Web UI)                     │
│                 HTML/CSS/JavaScript (Vanilla)                │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST API
┌─────────────────────────▼───────────────────────────────────┐
│                   Backend (Node.js + Express)                │
│  ┌────────────────┐  ┌──────────────┐  ┌─────────────────┐ │
│  │   Campaign     │  │   Donation   │  │  Disbursement   │ │
│  │   Routes       │  │   Routes     │  │   Routes        │ │
│  └────────┬───────┘  └──────┬───────┘  └────────┬────────┘ │
│           │                  │                    │          │
│  ┌────────▼──────────────────▼────────────────────▼────────┐│
│  │              Blockchain Simulator Service               ││
│  │           (SHA-256 based hash chaining)                 ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────┬───────────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────────┐
│                    MySQL Database                            │
│  Tables: users, campaigns, donations, disbursements,         │
│          blocks, artifacts                                   │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│           Fraud Detection (Python + NetworkX)                │
│  1. Build transaction graph (Donors, Campaigns, Payments)   │
│  2. Compute graph features (degree, clustering, patterns)   │
│  3. Calculate risk scores using heuristics                  │
│  4. Update database with risk scores                        │
└──────────────────────────────────────────────────────────────┘
```

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (can be swapped with PostgreSQL)
- **Blockchain**: Custom simulator using SHA-256

### Fraud Detection
- **Language**: Python 3
- **Libraries**:
  - NetworkX (graph analysis)
  - mysql-connector-python (database access)
  - python-dotenv (configuration)

### Frontend
- **Stack**: Vanilla HTML/CSS/JavaScript
- **No frameworks required** (simple and lightweight)

## Installation & Setup

### Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- Python 3.8+
- npm or yarn

### Step 1: Database Setup

1. Install and start MySQL:
```bash
# macOS
brew install mysql
brew services start mysql

# Ubuntu/Debian
sudo apt-get install mysql-server
sudo systemctl start mysql
```

2. Create database and import schema:
```bash
mysql -u root -p
# Enter your MySQL password

# Then run:
source database/schema.sql
```

Or manually:
```bash
mysql -u root -p < database/schema.sql
```

### Step 2: Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Edit `.env` with your MySQL credentials:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=blockchain_donations
DB_PORT=3306

PORT=3000
NODE_ENV=development
ENABLE_BLOCKCHAIN_SIM=true
```

5. Start the backend server:
```bash
npm start
# or for development with auto-reload:
npm run dev
```

The server should start at `http://localhost:3000`

### Step 3: Fraud Detection Setup

1. Navigate to fraud detection directory:
```bash
cd ../fraud-detection
```

2. Create Python virtual environment (recommended):
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install Python dependencies:
```bash
pip install -r requirements.txt
```

4. Verify it works:
```bash
python graph_analysis.py
```

### Step 4: Frontend Setup

1. Open `frontend/public/index.html` in a web browser, or

2. Use a simple HTTP server:
```bash
cd ../frontend/public
python3 -m http.server 8080
```

Then visit `http://localhost:8080`

## Usage Guide

### 1. Making a Donation

**Via Frontend:**
1. Open the web interface
2. Go to "Make Donation" tab
3. Select donor ID (default: 1)
4. Choose a campaign
5. Enter amount
6. Select payment method
7. Click "Donate Now"

**Via API:**
```bash
curl -X POST http://localhost:3000/api/donations \
  -H "Content-Type: application/json" \
  -d '{
    "donor_id": 1,
    "campaign_id": 1,
    "amount": 100.00,
    "payment_method": "credit_card"
  }'
```

### 2. Running Fraud Detection

Execute the fraud detection script to analyze all donations:

```bash
cd fraud-detection
python graph_analysis.py
```

This will:
1. Build a transaction graph from all donations
2. Compute risk scores based on graph features
3. Update the database with risk scores
4. Generate a fraud detection report

Sample output:
```
============================================================
BLOCKCHAIN DONATION FRAUD DETECTION SYSTEM
Inspired by BRIGHT's Graph-Based Fraud Detection
============================================================

✓ Connected to database successfully
✓ Fetched 45 donations

Building transaction graph...
✓ Graph built with 68 nodes and 142 edges
  - Donors: 12
  - Campaigns: 3
  - Payment Methods: 5

Computing risk scores...
✓ Computed risk scores for 45 donations
  - High risk (>0.7): 3
  - Medium risk (0.4-0.7): 8
  - Low risk (<=0.4): 34

✓ Updated 45 donations in database
```

### 3. Verifying Blockchain Integrity

**Via Frontend:**
- Go to "Admin Dashboard" tab
- Click "Verify Blockchain" button

**Via API:**
```bash
curl http://localhost:3000/api/blockchain/verify
```

### 4. Creating Disbursements

Record how campaign funds are being used:

```bash
curl -X POST http://localhost:3000/api/disbursements \
  -H "Content-Type: application/json" \
  -d '{
    "campaign_id": 1,
    "amount": 500.00,
    "description": "Purchased water purification equipment",
    "recipient": "Clean Water Foundation"
  }'
```

## API Documentation

### Campaigns

- `GET /api/campaigns` - List all campaigns
- `GET /api/campaigns/:id` - Get campaign details
- `POST /api/campaigns` - Create new campaign
- `GET /api/campaigns/:id/donations` - Get campaign donations
- `GET /api/campaigns/:id/disbursements` - Get campaign disbursements

### Donations

- `GET /api/donations` - List all donations
- `GET /api/donations/:id` - Get donation details
- `POST /api/donations` - Create new donation
- `GET /api/donations/:id/verify` - Verify donation on blockchain
- `GET /api/donations/flagged/all` - Get high-risk donations
- `GET /api/donations/stats/overview` - Get donation statistics

### Disbursements

- `GET /api/disbursements` - List all disbursements
- `GET /api/disbursements/:id` - Get disbursement details
- `POST /api/disbursements` - Create new disbursement
- `GET /api/disbursements/:id/verify` - Verify disbursement on blockchain

### Blockchain

- `GET /api/blockchain/verify` - Verify blockchain integrity
- `GET /api/blockchain/blocks` - Get recent blocks
- `GET /api/blockchain/blocks/:hash` - Get block by hash
- `GET /api/blockchain/stats` - Get blockchain statistics

## How It Works

### Blockchain Simulator

The blockchain simulator implements a simple but effective hash-chain:

1. **Genesis Block**: Created when database is initialized
2. **Block Creation**: For each donation/disbursement:
   ```
   hash = SHA256(prev_hash + data_json + timestamp)
   ```
3. **Verification**: Check that each block's `prev_hash` matches the previous block's `hash`

This provides:
- **Immutability**: Any change to historical data breaks the hash chain
- **Traceability**: Every transaction is permanently recorded
- **Transparency**: Anyone can verify the blockchain integrity

### Fraud Detection Algorithm

Inspired by BRIGHT's graph-based approach, the system:

1. **Builds Transaction Graph**:
   - Nodes: Donors, Campaigns, Payment Methods, IP Addresses
   - Edges: Donations, payment method usage, IP connections

2. **Computes Graph Features**:
   - Donor degree (how many campaigns)
   - Payment method sharing
   - IP address sharing
   - Temporal patterns (bursty donations)
   - Amount anomalies

3. **Calculates Risk Score** (0-1):
   ```python
   risk_score = 0
   if high_degree: risk_score += 0.4
   if shared_payment: risk_score += 0.3
   if bursty_pattern: risk_score += 0.3
   if shared_ip: risk_score += 0.25
   if anomalous_amount: risk_score += 0.2
   risk_score = min(risk_score, 1.0)
   ```

4. **Updates Status**:
   - Risk > 0.9: `rejected`
   - Risk > 0.7: `flagged`
   - Risk ≤ 0.7: `approved`

## Academic References

This implementation is inspired by:

1. **Li et al.** - "Charity Donation System Based on Blockchain"
   - Hybrid storage approach (blockchain + MySQL)
   - Transparent donation and fund usage tracking
   - Efficient query performance

2. **BRIGHT** - Graph-based fraud detection
   - Two-Stage Directed Graph construction
   - Transaction graph with multiple entity types
   - Batch graph analytics for risk scoring
   - (Simplified from their Lambda Neural Network approach)

## Project Structure

```
blockchain-donations-with-fraud-detection/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js          # MySQL connection
│   │   ├── models/
│   │   │   ├── Campaign.js          # Campaign model
│   │   │   ├── Donation.js          # Donation model
│   │   │   └── Disbursement.js      # Disbursement model
│   │   ├── routes/
│   │   │   ├── campaigns.js         # Campaign endpoints
│   │   │   ├── donations.js         # Donation endpoints
│   │   │   ├── disbursements.js     # Disbursement endpoints
│   │   │   └── blockchain.js        # Blockchain endpoints
│   │   ├── services/
│   │   │   └── blockchain.js        # Blockchain simulator
│   │   └── server.js                # Express server
│   ├── package.json
│   └── .env.example
├── fraud-detection/
│   ├── graph_analysis.py            # Fraud detection script
│   └── requirements.txt             # Python dependencies
├── frontend/
│   └── public/
│       ├── index.html               # Web interface
│       ├── styles.css               # Styling
│       └── app.js                   # Frontend logic
├── database/
│   └── schema.sql                   # Database schema
└── README.md                        # This file
```

## Future Enhancements

### For v2:
- [ ] Real Ethereum integration (Hardhat + Solidity)
- [ ] PyTorch Geometric GNN for fraud detection
- [ ] User authentication (JWT)
- [ ] File upload for receipts/artifacts
- [ ] Real-time fraud detection (instead of batch)
- [ ] ZK-SNARKs for donor privacy
- [ ] Oracle integration for external verification
- [ ] Multi-signature disbursements

## Testing

### Manual Testing

1. Create a campaign
2. Make several donations
3. Run fraud detection
4. Check admin dashboard for risk scores
5. Verify blockchain integrity
6. Create disbursements

### Sample Test Flow

```bash
# 1. Start backend
cd backend && npm start

# 2. In another terminal, create donations
curl -X POST http://localhost:3000/api/donations \
  -H "Content-Type: application/json" \
  -d '{"donor_id": 1, "campaign_id": 1, "amount": 100, "payment_method": "credit_card"}'

# 3. Run fraud detection
cd fraud-detection
python graph_analysis.py

# 4. Check results
curl http://localhost:3000/api/donations/flagged/all

# 5. Verify blockchain
curl http://localhost:3000/api/blockchain/verify
```

## Troubleshooting

### Database Connection Issues
- Verify MySQL is running: `mysql -u root -p`
- Check credentials in `.env` file
- Ensure database exists: `SHOW DATABASES;`

### Backend Won't Start
- Check if port 3000 is available: `lsof -i :3000`
- Verify all npm packages installed: `npm install`
- Check Node version: `node --version` (should be v14+)

### Fraud Detection Errors
- Ensure Python dependencies installed: `pip list`
- Check database connection in Python script
- Verify .env file exists in backend directory

### Frontend Not Loading
- Check browser console for errors
- Verify backend is running on port 3000
- Check CORS is enabled (already configured in backend)

## License

MIT License - Feel free to use for educational purposes

## Contributors

Developed as a demonstration of blockchain-based donation systems with fraud detection for COSC 4437.

## Support

For issues or questions:
1. Check the Troubleshooting section
2. Review API documentation
3. Examine browser/server console logs
4. Check database for data integrity

---

**Note**: This is a v1 implementation focused on demonstrating core concepts. For production use, additional security measures, authentication, and testing would be required.
