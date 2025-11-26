# Quick Start Guide

Get the blockchain donation system running in 5 minutes!

## Prerequisites Check

```bash
# Check Node.js (need v14+)
node --version

# Check MySQL
mysql --version

# Check Python (need 3.8+)
python3 --version
```

## Step-by-Step Setup

### 1. Database (2 minutes)

```bash
# Start MySQL
# macOS:
brew services start mysql

# Ubuntu:
sudo systemctl start mysql

# Create database
mysql -u root -p < database/schema.sql
# Enter your MySQL password when prompted
```

### 2. Backend (1 minute)

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env with your MySQL password
nano .env  # or use your preferred editor

# Start server
npm start
```

You should see:
```
✓ Database connected successfully
Server running on: http://localhost:3000
```

### 3. Fraud Detection (1 minute)

```bash
cd ../fraud-detection

# Create virtual environment (optional but recommended)
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 4. Frontend (30 seconds)

```bash
cd ../frontend/public

# Option 1: Open directly in browser
open index.html  # macOS
xdg-open index.html  # Linux

# Option 2: Use a simple server
python3 -m http.server 8080
# Then visit http://localhost:8080
```

## First Test

### 1. View Campaigns

Visit the frontend in your browser. You should see 3 sample campaigns.

### 2. Make a Donation

1. Click "Make Donation" tab
2. Keep Donor ID as 1
3. Select any campaign
4. Enter amount: 100
5. Click "Donate Now"

You should see a success message with transaction and block hashes!

### 3. Run Fraud Detection

```bash
cd fraud-detection
python graph_analysis.py
```

You should see:
```
✓ Connected to database successfully
✓ Fetched X donations
Building transaction graph...
✓ Graph built with X nodes and X edges
Computing risk scores...
✓ Computed risk scores for X donations
```

### 4. Check Admin Dashboard

1. Go to "Admin Dashboard" tab in the frontend
2. You should see statistics updated
3. Click "Verify Blockchain" - should show VALID

### 5. View Blockchain

1. Go to "Blockchain" tab
2. See all blocks with their hashes
3. Expand "View Data" to see block contents

## Common Issues

### "Database connection failed"
- Check MySQL is running: `mysql -u root -p`
- Verify password in `backend/.env`

### "Port 3000 already in use"
- Change PORT in `backend/.env` to 3001
- Update API_URL in `frontend/public/app.js`

### Frontend shows "Error loading campaigns"
- Ensure backend is running on port 3000
- Check browser console for errors
- Verify backend console shows no errors

## What's Next?

1. **Create more donations** with different donors, amounts, and payment methods
2. **Run fraud detection** again to see how risk scores change
3. **Create disbursements** to track fund usage
4. **Explore the API** using curl or Postman

## API Quick Reference

```bash
# List campaigns
curl http://localhost:3000/api/campaigns

# Create donation
curl -X POST http://localhost:3000/api/donations \
  -H "Content-Type: application/json" \
  -d '{"donor_id": 1, "campaign_id": 1, "amount": 50, "payment_method": "credit_card"}'

# Get donation stats
curl http://localhost:3000/api/donations/stats/overview

# Verify blockchain
curl http://localhost:3000/api/blockchain/verify

# Create disbursement
curl -X POST http://localhost:3000/api/disbursements \
  -H "Content-Type: application/json" \
  -d '{"campaign_id": 1, "amount": 200, "description": "Purchased supplies", "recipient": "Local supplier"}'
```

## System Architecture at a Glance

```
Browser (Frontend)
    ↓ HTTP
Express Server (Backend)
    ↓ SQL
MySQL Database ← Python Script (Fraud Detection)
    ↓
Blockchain Simulator (hash chain in DB)
```

## Testing the Full Workflow

### Scenario: Suspicious Donation Pattern

```bash
# Make multiple small donations quickly (simulates fraud)
for i in {1..5}; do
  curl -X POST http://localhost:3000/api/donations \
    -H "Content-Type: application/json" \
    -d "{\"donor_id\": 1, \"campaign_id\": 1, \"amount\": 1, \"payment_method\": \"credit_card\"}"
  sleep 1
done

# Run fraud detection
cd fraud-detection && python graph_analysis.py

# Check flagged donations
curl http://localhost:3000/api/donations/flagged/all
```

These donations should get high risk scores due to:
- Multiple donations in short time (bursty pattern)
- Small amounts (potential micro-laundering)
- Same payment method

## Success Indicators

✓ Backend starts without errors
✓ Frontend loads and shows campaigns
✓ Can create donations
✓ Blockchain verification passes
✓ Fraud detection runs successfully
✓ Admin dashboard shows statistics

If all checkmarks pass, you're good to go!

## Need Help?

1. Check `README.md` for detailed documentation
2. Review backend console logs
3. Check browser console for frontend errors
4. Verify all prerequisites are installed

Enjoy exploring the blockchain donation system!
