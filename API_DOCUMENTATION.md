# API Documentation

Complete reference for the Blockchain Donation System API.

**Base URL**: `http://localhost:3000/api`

## Table of Contents

1. [Campaigns](#campaigns)
2. [Donations](#donations)
3. [Disbursements](#disbursements)
4. [Blockchain](#blockchain)

---

## Campaigns

### List All Campaigns

**GET** `/campaigns`

Get all campaigns with optional filtering.

**Query Parameters:**
- `status` (optional): Filter by status (`active`, `completed`, `suspended`)
- `sdg_tag` (optional): Filter by SDG tag
- `charity_id` (optional): Filter by charity ID

**Example Request:**
```bash
curl http://localhost:3000/api/campaigns?status=active
```

**Example Response:**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": 1,
      "charity_id": 2,
      "title": "Clean Water Initiative",
      "description": "Providing clean water to rural communities",
      "sdg_tag": "SDG6",
      "target_amount": "50000.00",
      "current_amount": "15000.00",
      "status": "active",
      "created_at": "2024-01-15T10:00:00.000Z",
      "charity_name": "Save the Planet",
      "charity_email": "contact@saveplanet.org"
    }
  ]
}
```

---

### Get Campaign Details

**GET** `/campaigns/:id`

Get detailed information about a specific campaign.

**Example Request:**
```bash
curl http://localhost:3000/api/campaigns/1
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "charity_id": 2,
    "title": "Clean Water Initiative",
    "description": "Providing clean water to rural communities",
    "sdg_tag": "SDG6",
    "target_amount": "50000.00",
    "current_amount": "15000.00",
    "status": "active",
    "donation_count": 45,
    "disbursement_count": 3,
    "charity_name": "Save the Planet",
    "stats": {
      "unique_donors": 28,
      "total_donations": 45,
      "total_donated": "15000.00",
      "avg_donation": "333.33",
      "high_risk_donations": 2,
      "total_disbursed": "5000.00"
    }
  }
}
```

---

### Create Campaign

**POST** `/campaigns`

Create a new fundraising campaign.

**Request Body:**
```json
{
  "charity_id": 2,
  "title": "Education for All",
  "description": "Building schools in underserved areas",
  "sdg_tag": "SDG4",
  "target_amount": 100000.00
}
```

**Example Request:**
```bash
curl -X POST http://localhost:3000/api/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "charity_id": 2,
    "title": "Education for All",
    "description": "Building schools in underserved areas",
    "sdg_tag": "SDG4",
    "target_amount": 100000.00
  }'
```

**Example Response:**
```json
{
  "success": true,
  "message": "Campaign created successfully",
  "data": {
    "id": 4,
    "charity_id": 2,
    "title": "Education for All",
    "description": "Building schools in underserved areas",
    "sdg_tag": "SDG4",
    "target_amount": 100000.00,
    "current_amount": 0,
    "status": "active"
  }
}
```

---

### Get Campaign Donations

**GET** `/campaigns/:id/donations`

Get all donations for a specific campaign.

**Example Request:**
```bash
curl http://localhost:3000/api/campaigns/1/donations
```

**Example Response:**
```json
{
  "success": true,
  "count": 10,
  "data": [
    {
      "id": 25,
      "donor_id": 1,
      "campaign_id": 1,
      "amount": "500.00",
      "timestamp": "2024-01-20T14:30:00.000Z",
      "tx_hash": "a1b2c3d4e5f6g7h8",
      "block_hash": "9i0j1k2l3m4n5o6p...",
      "risk_score": "0.15",
      "status": "approved",
      "donor_name": "John Doe",
      "donor_email": "john@example.com"
    }
  ]
}
```

---

### Get Campaign Disbursements

**GET** `/campaigns/:id/disbursements`

Get all disbursements (fund usage) for a specific campaign.

**Example Request:**
```bash
curl http://localhost:3000/api/campaigns/1/disbursements
```

---

## Donations

### List All Donations

**GET** `/donations`

Get all donations with optional filtering.

**Query Parameters:**
- `donor_id` (optional): Filter by donor
- `campaign_id` (optional): Filter by campaign
- `status` (optional): Filter by status (`pending_risk`, `approved`, `flagged`, `rejected`)
- `min_risk_score` (optional): Filter by minimum risk score (0-1)
- `limit` (optional): Limit number of results

**Example Request:**
```bash
curl http://localhost:3000/api/donations?status=flagged&limit=10
```

**Example Response:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "id": 15,
      "donor_id": 3,
      "campaign_id": 2,
      "amount": "0.50",
      "timestamp": "2024-01-20T10:15:00.000Z",
      "risk_score": "0.85",
      "status": "flagged",
      "donor_name": "Jane Smith",
      "campaign_title": "Education for All"
    }
  ]
}
```

---

### Get Donation Details

**GET** `/donations/:id`

Get detailed information about a specific donation.

**Example Request:**
```bash
curl http://localhost:3000/api/donations/15
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "id": 15,
    "donor_id": 3,
    "campaign_id": 2,
    "amount": "500.00",
    "timestamp": "2024-01-20T10:15:00.000Z",
    "tx_hash": "f7e6d5c4b3a29180",
    "block_hash": "7a8b9c0d1e2f3g4h...",
    "block_id": 42,
    "risk_score": "0.25",
    "status": "approved",
    "payment_method": "credit_card",
    "ip_address": "192.168.1.100",
    "donor_name": "Jane Smith",
    "donor_email": "jane@example.com",
    "campaign_title": "Education for All"
  }
}
```

---

### Create Donation

**POST** `/donations`

Make a donation to a campaign.

**Request Body:**
```json
{
  "donor_id": 1,
  "campaign_id": 1,
  "amount": 100.00,
  "payment_method": "credit_card",
  "ip_address": "192.168.1.100"
}
```

**Example Request:**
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

**Example Response:**
```json
{
  "success": true,
  "message": "Donation created successfully and recorded on blockchain",
  "data": {
    "id": 46,
    "donor_id": 1,
    "campaign_id": 1,
    "amount": 100.00,
    "payment_method": "credit_card",
    "tx_hash": "1a2b3c4d5e6f7g8h",
    "block_hash": "9i0j1k2l3m4n5o6p7q8r9s0t1u2v3w4x5y6z...",
    "block_id": 67,
    "status": "pending_risk"
  }
}
```

---

### Verify Donation on Blockchain

**GET** `/donations/:id/verify`

Verify that a donation exists on the blockchain and data matches.

**Example Request:**
```bash
curl http://localhost:3000/api/donations/15/verify
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "verified": true,
    "message": "Donation verified on blockchain",
    "block": {
      "id": 42,
      "hash": "7a8b9c0d1e2f3g4h...",
      "prev_hash": "6i9j0k1l2m3n4o5p...",
      "timestamp": "2024-01-20T10:15:00.000Z",
      "data": {
        "type": "donation",
        "donor_id": 3,
        "campaign_id": 2,
        "amount": 500.00
      }
    }
  }
}
```

---

### Get Flagged Donations

**GET** `/donations/flagged/all`

Get all high-risk donations that have been flagged.

**Example Request:**
```bash
curl http://localhost:3000/api/donations/flagged/all
```

---

### Get Donation Statistics

**GET** `/donations/stats/overview`

Get overall donation statistics.

**Example Request:**
```bash
curl http://localhost:3000/api/donations/stats/overview
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "total_donations": 125,
    "total_amount": "45000.00",
    "avg_amount": "360.00",
    "unique_donors": 45,
    "flagged_count": 8,
    "rejected_count": 2,
    "avg_risk_score": "0.32"
  }
}
```

---

### Update Donation Risk Score

**PATCH** `/donations/:id/risk-score`

Update the risk score for a donation (used by fraud detection system).

**Request Body:**
```json
{
  "risk_score": 0.75
}
```

**Example Request:**
```bash
curl -X PATCH http://localhost:3000/api/donations/15/risk-score \
  -H "Content-Type: application/json" \
  -d '{"risk_score": 0.75}'
```

---

## Disbursements

### List All Disbursements

**GET** `/disbursements`

Get all disbursements with optional filtering.

**Query Parameters:**
- `campaign_id` (optional): Filter by campaign
- `status` (optional): Filter by status (`pending`, `completed`, `verified`)
- `limit` (optional): Limit number of results

**Example Request:**
```bash
curl http://localhost:3000/api/disbursements?campaign_id=1
```

---

### Get Disbursement Details

**GET** `/disbursements/:id`

Get detailed information about a specific disbursement.

**Example Request:**
```bash
curl http://localhost:3000/api/disbursements/5
```

---

### Create Disbursement

**POST** `/disbursements`

Record how campaign funds are being used.

**Request Body:**
```json
{
  "campaign_id": 1,
  "amount": 500.00,
  "description": "Purchased water purification equipment",
  "recipient": "Clean Water Foundation"
}
```

**Example Request:**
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

**Example Response:**
```json
{
  "success": true,
  "message": "Disbursement created successfully and recorded on blockchain",
  "data": {
    "id": 6,
    "campaign_id": 1,
    "amount": 500.00,
    "description": "Purchased water purification equipment",
    "recipient": "Clean Water Foundation",
    "tx_hash": "x1y2z3a4b5c6d7e8",
    "block_hash": "f9g0h1i2j3k4l5m6n7o8p9q0r1s2t3u4v5w6...",
    "block_id": 68,
    "status": "pending"
  }
}
```

---

### Verify Disbursement on Blockchain

**GET** `/disbursements/:id/verify`

Verify that a disbursement exists on the blockchain.

**Example Request:**
```bash
curl http://localhost:3000/api/disbursements/5/verify
```

---

### Update Disbursement Status

**PATCH** `/disbursements/:id/status`

Update the status of a disbursement.

**Request Body:**
```json
{
  "status": "completed"
}
```

**Valid statuses**: `pending`, `completed`, `verified`

---

### Get Disbursement Statistics

**GET** `/disbursements/stats/overview`

Get overall disbursement statistics.

**Example Request:**
```bash
curl http://localhost:3000/api/disbursements/stats/overview
```

---

## Blockchain

### Verify Blockchain Integrity

**GET** `/blockchain/verify`

Verify the integrity of the entire blockchain.

**Example Request:**
```bash
curl http://localhost:3000/api/blockchain/verify
```

**Example Response (Valid):**
```json
{
  "success": true,
  "data": {
    "valid": true,
    "message": "Blockchain is valid",
    "totalBlocks": 150
  }
}
```

**Example Response (Invalid):**
```json
{
  "success": false,
  "data": {
    "valid": false,
    "message": "Block 42 has invalid prev_hash",
    "blockId": 42
  }
}
```

---

### Get Recent Blocks

**GET** `/blockchain/blocks`

Get recent blocks from the blockchain.

**Query Parameters:**
- `limit` (optional): Number of blocks to retrieve (default: 10)

**Example Request:**
```bash
curl http://localhost:3000/api/blockchain/blocks?limit=5
```

**Example Response:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "id": 68,
      "prev_hash": "a1b2c3d4...",
      "data": {
        "type": "donation",
        "donor_id": 1,
        "campaign_id": 1,
        "amount": 100.00
      },
      "timestamp": "2024-01-20T15:30:00.000Z",
      "hash": "x1y2z3a4...",
      "block_type": "donation"
    }
  ]
}
```

---

### Get Block by Hash

**GET** `/blockchain/blocks/:hash`

Get a specific block by its hash.

**Example Request:**
```bash
curl http://localhost:3000/api/blockchain/blocks/x1y2z3a4b5c6d7e8f9g0h1i2...
```

---

### Get Blockchain Statistics

**GET** `/blockchain/stats`

Get statistics about the blockchain.

**Example Request:**
```bash
curl http://localhost:3000/api/blockchain/stats
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "total_blocks": 150,
    "donation_blocks": 125,
    "disbursement_blocks": 20,
    "campaign_blocks": 5,
    "first_block_time": "2024-01-01T00:00:00.000Z",
    "latest_block_time": "2024-01-20T15:30:00.000Z"
  }
}
```

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message (development only)"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `404` - Not Found
- `500` - Internal Server Error

---

## Rate Limiting

Currently no rate limiting implemented. For production, consider adding rate limiting middleware.

## Authentication

Currently no authentication required. For production, add JWT or session-based authentication.

## CORS

CORS is enabled for all origins in development. For production, configure specific allowed origins.

---

## Testing with cURL Examples

### Complete Donation Flow

```bash
# 1. List campaigns
curl http://localhost:3000/api/campaigns

# 2. Create a donation
curl -X POST http://localhost:3000/api/donations \
  -H "Content-Type: application/json" \
  -d '{"donor_id": 1, "campaign_id": 1, "amount": 100, "payment_method": "credit_card"}'

# 3. Verify the donation on blockchain
curl http://localhost:3000/api/donations/1/verify

# 4. Check blockchain integrity
curl http://localhost:3000/api/blockchain/verify
```

### Complete Disbursement Flow

```bash
# 1. Create a disbursement
curl -X POST http://localhost:3000/api/disbursements \
  -H "Content-Type: application/json" \
  -d '{"campaign_id": 1, "amount": 500, "description": "Equipment purchase", "recipient": "Supplier Inc"}'

# 2. Verify disbursement
curl http://localhost:3000/api/disbursements/1/verify

# 3. Update status
curl -X PATCH http://localhost:3000/api/disbursements/1/status \
  -H "Content-Type: application/json" \
  -d '{"status": "completed"}'
```

---

For more information, see the main [README.md](README.md).
