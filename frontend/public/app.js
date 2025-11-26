// API Base URL
const API_URL = 'http://localhost:3000/api';

// Tab switching
function showTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active class from all buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');

    // Load data for the selected tab
    if (tabName === 'campaigns') {
        loadCampaigns();
    } else if (tabName === 'donate') {
        loadCampaignsForDonation();
    } else if (tabName === 'admin') {
        loadAdminDashboard();
    } else if (tabName === 'blockchain') {
        loadBlockchainData();
    }
}

// Load campaigns
async function loadCampaigns() {
    try {
        const response = await fetch(`${API_URL}/campaigns`);
        const result = await response.json();

        const container = document.getElementById('campaigns-list');

        if (result.success && result.data.length > 0) {
            container.innerHTML = result.data.map(campaign => {
                const progress = (campaign.current_amount / campaign.target_amount) * 100;
                return `
                    <div class="campaign-card">
                        <span class="sdg-tag">${campaign.sdg_tag || 'General'}</span>
                        <h3>${campaign.title}</h3>
                        <p>${campaign.description || 'No description available'}</p>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${Math.min(progress, 100)}%"></div>
                        </div>
                        <p><strong>$${parseFloat(campaign.current_amount).toLocaleString()}</strong> raised of $${parseFloat(campaign.target_amount).toLocaleString()}</p>
                        <p style="color: #6c757d; font-size: 0.9em;">by ${campaign.charity_name}</p>
                    </div>
                `;
            }).join('');
        } else {
            container.innerHTML = '<p class="loading">No campaigns found</p>';
        }
    } catch (error) {
        console.error('Error loading campaigns:', error);
        document.getElementById('campaigns-list').innerHTML = '<p class="loading">Error loading campaigns</p>';
    }
}

// Load campaigns for donation form
async function loadCampaignsForDonation() {
    try {
        const response = await fetch(`${API_URL}/campaigns?status=active`);
        const result = await response.json();

        const select = document.getElementById('campaign-select');
        select.innerHTML = '<option value="">Select a campaign...</option>';

        if (result.success && result.data.length > 0) {
            result.data.forEach(campaign => {
                const option = document.createElement('option');
                option.value = campaign.id;
                option.textContent = `${campaign.title} (${campaign.sdg_tag || 'General'})`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading campaigns for donation:', error);
    }
}

// Handle donation form submission
document.getElementById('donation-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const donorId = document.getElementById('donor-id').value;
    const campaignId = document.getElementById('campaign-select').value;
    const amount = document.getElementById('amount').value;
    const paymentMethod = document.getElementById('payment-method').value;

    const resultDiv = document.getElementById('donation-result');

    try {
        const response = await fetch(`${API_URL}/donations`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                donor_id: parseInt(donorId),
                campaign_id: parseInt(campaignId),
                amount: parseFloat(amount),
                payment_method: paymentMethod
            })
        });

        const result = await response.json();

        if (result.success) {
            resultDiv.className = 'result-message success';
            resultDiv.innerHTML = `
                <h3>Donation Successful!</h3>
                <p>Thank you for your donation of $${amount}</p>
                <p>Transaction Hash: <span class="block-hash">${result.data.tx_hash}</span></p>
                <p>Block Hash: <span class="block-hash">${result.data.block_hash}</span></p>
                <p>Your donation has been recorded on the blockchain and is pending fraud analysis.</p>
            `;
            document.getElementById('donation-form').reset();
        } else {
            resultDiv.className = 'result-message error';
            resultDiv.textContent = `Error: ${result.message}`;
        }
    } catch (error) {
        console.error('Error submitting donation:', error);
        resultDiv.className = 'result-message error';
        resultDiv.textContent = 'Error submitting donation. Please try again.';
    }
});

// Load admin dashboard
async function loadAdminDashboard() {
    try {
        // Load donation stats
        const statsResponse = await fetch(`${API_URL}/donations/stats/overview`);
        const statsResult = await statsResponse.json();

        if (statsResult.success) {
            const stats = statsResult.data;
            document.getElementById('total-donations').textContent = stats.total_donations || 0;
            document.getElementById('total-amount').textContent = `$${parseFloat(stats.total_amount || 0).toLocaleString()}`;
            document.getElementById('flagged-donations').textContent = stats.flagged_count || 0;
            document.getElementById('avg-risk').textContent = stats.avg_risk_score ? parseFloat(stats.avg_risk_score).toFixed(2) : '0.00';
        }

        // Load flagged donations
        const flaggedResponse = await fetch(`${API_URL}/donations/flagged/all`);
        const flaggedResult = await flaggedResponse.json();

        const flaggedContainer = document.getElementById('flagged-list');

        if (flaggedResult.success && flaggedResult.data.length > 0) {
            flaggedContainer.innerHTML = flaggedResult.data.map(donation => {
                const riskClass = donation.risk_score > 0.7 ? 'high' : 'medium';
                return `
                    <div class="donation-item high-risk">
                        <h4>Donation #${donation.id}</h4>
                        <p><strong>Donor:</strong> ${donation.donor_name} (${donation.donor_email})</p>
                        <p><strong>Campaign:</strong> ${donation.campaign_title}</p>
                        <p><strong>Amount:</strong> $${parseFloat(donation.amount).toFixed(2)}</p>
                        <p><strong>Risk Score:</strong> <span class="risk-badge ${riskClass}">${parseFloat(donation.risk_score).toFixed(2)}</span></p>
                        <p><strong>Status:</strong> ${donation.status}</p>
                        <p style="font-size: 0.85em; color: #6c757d;">Block: ${donation.block_hash}</p>
                    </div>
                `;
            }).join('');
        } else {
            flaggedContainer.innerHTML = '<p class="loading">No flagged donations</p>';
        }
    } catch (error) {
        console.error('Error loading admin dashboard:', error);
    }
}

// Run fraud detection (placeholder - would call Python script)
function runFraudDetection() {
    alert('Fraud detection script should be run on the server.\n\nRun: cd fraud-detection && python3 graph_analysis.py');
}

// Verify blockchain
async function verifyBlockchain() {
    try {
        const response = await fetch(`${API_URL}/blockchain/verify`);
        const result = await response.json();

        if (result.success) {
            alert(`Blockchain Verification: VALID\n\nTotal Blocks: ${result.data.totalBlocks}\n${result.data.message}`);
        } else {
            alert(`Blockchain Verification: INVALID\n\n${result.data.message}\nProblem at Block: ${result.data.blockId}`);
        }
    } catch (error) {
        console.error('Error verifying blockchain:', error);
        alert('Error verifying blockchain');
    }
}

// Load blockchain data
async function loadBlockchainData() {
    try {
        // Load blockchain stats
        const statsResponse = await fetch(`${API_URL}/blockchain/stats`);
        const statsResult = await statsResponse.json();

        if (statsResult.success) {
            const stats = statsResult.data;
            document.getElementById('total-blocks').textContent = stats.total_blocks || 0;
            document.getElementById('donation-blocks').textContent = stats.donation_blocks || 0;
            document.getElementById('disbursement-blocks').textContent = stats.disbursement_blocks || 0;
        }

        // Load recent blocks
        const blocksResponse = await fetch(`${API_URL}/blockchain/blocks?limit=10`);
        const blocksResult = await blocksResponse.json();

        const blocksContainer = document.getElementById('blocks-list');

        if (blocksResult.success && blocksResult.data.length > 0) {
            blocksContainer.innerHTML = blocksResult.data.map(block => {
                return `
                    <div class="block-item">
                        <h4>Block #${block.id} - ${block.block_type}</h4>
                        <p><strong>Hash:</strong> <span class="block-hash">${block.hash}</span></p>
                        <p><strong>Previous Hash:</strong> <span class="block-hash">${block.prev_hash}</span></p>
                        <p><strong>Timestamp:</strong> ${new Date(block.timestamp).toLocaleString()}</p>
                        <details>
                            <summary style="cursor: pointer; color: #667eea;">View Data</summary>
                            <pre style="background: #f8f9fa; padding: 10px; border-radius: 4px; overflow-x: auto;">${JSON.stringify(block.data, null, 2)}</pre>
                        </details>
                    </div>
                `;
            }).join('');
        } else {
            blocksContainer.innerHTML = '<p class="loading">No blocks found</p>';
        }
    } catch (error) {
        console.error('Error loading blockchain data:', error);
    }
}

// Initial load
loadCampaigns();
