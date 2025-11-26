#!/usr/bin/env python3
"""
Fraud Detection System using Graph Analysis
Inspired by BRIGHT's Two-Stage Directed Graph + Lambda Neural Network

This implements a simplified version of BRIGHT's approach:
- Batch graph analytics to compute per-donor and per-campaign risk scores
- Transaction graph with donors, campaigns, and payment methods as nodes
- Rule-based risk scoring using graph features
"""

import os
import sys
from datetime import datetime, timedelta
import mysql.connector
from mysql.connector import Error
import networkx as nx
from collections import defaultdict
import json
from dotenv import load_dotenv

# Load environment variables
load_dotenv('../backend/.env')


class FraudDetectionSystem:
    def __init__(self):
        """Initialize the fraud detection system"""
        self.db_connection = None
        self.graph = nx.DiGraph()
        self.risk_scores = {}

    def connect_db(self):
        """Connect to MySQL database"""
        try:
            self.db_connection = mysql.connector.connect(
                host=os.getenv('DB_HOST', 'localhost'),
                user=os.getenv('DB_USER', 'root'),
                password=os.getenv('DB_PASSWORD', ''),
                database=os.getenv('DB_NAME', 'blockchain_donations'),
                port=int(os.getenv('DB_PORT', 3306))
            )

            if self.db_connection.is_connected():
                print("✓ Connected to database successfully")
                return True
        except Error as e:
            print(f"✗ Error connecting to database: {e}")
            return False

    def fetch_data(self):
        """Fetch donations, donors, campaigns, and payment methods from database"""
        try:
            cursor = self.db_connection.cursor(dictionary=True)

            # Fetch all donations with related information
            query = """
                SELECT
                    d.id as donation_id,
                    d.donor_id,
                    d.campaign_id,
                    d.amount,
                    d.timestamp,
                    d.payment_method,
                    d.ip_address,
                    d.risk_score as current_risk_score,
                    u.email as donor_email,
                    c.title as campaign_title
                FROM donations d
                JOIN users u ON d.donor_id = u.id
                JOIN campaigns c ON d.campaign_id = c.id
                ORDER BY d.timestamp DESC
            """

            cursor.execute(query)
            donations = cursor.fetchall()

            cursor.close()
            print(f"✓ Fetched {len(donations)} donations")

            return donations

        except Error as e:
            print(f"✗ Error fetching data: {e}")
            return []

    def build_transaction_graph(self, donations):
        """
        Build a transaction graph inspired by BRIGHT's approach
        Nodes: Donors, Campaigns, PaymentMethods, IPAddresses
        Edges: Donor -> Campaign (donation), Donor -> PaymentMethod, Donor -> IP
        """
        print("\nBuilding transaction graph...")

        # Clear existing graph
        self.graph.clear()

        # Track entities
        donor_campaigns = defaultdict(set)
        payment_methods = defaultdict(set)  # payment_method -> set of donors
        ip_addresses = defaultdict(set)     # ip -> set of donors
        campaign_donors = defaultdict(set)
        donation_times = defaultdict(list)

        for donation in donations:
            donor_id = f"Donor_{donation['donor_id']}"
            campaign_id = f"Campaign_{donation['campaign_id']}"
            payment_id = f"Payment_{donation['payment_method']}"
            ip_id = f"IP_{donation['ip_address']}" if donation['ip_address'] else None

            # Add nodes
            self.graph.add_node(donor_id, type='donor', email=donation['donor_email'])
            self.graph.add_node(campaign_id, type='campaign', title=donation['campaign_title'])
            self.graph.add_node(payment_id, type='payment_method')
            if ip_id:
                self.graph.add_node(ip_id, type='ip_address')

            # Add edges
            self.graph.add_edge(
                donor_id,
                campaign_id,
                type='donation',
                amount=float(donation['amount']),
                timestamp=donation['timestamp'],
                donation_id=donation['donation_id']
            )

            self.graph.add_edge(donor_id, payment_id, type='uses_payment_method')

            if ip_id:
                self.graph.add_edge(donor_id, ip_id, type='from_ip')

            # Track relationships
            donor_campaigns[donor_id].add(campaign_id)
            payment_methods[payment_id].add(donor_id)
            if ip_id:
                ip_addresses[ip_id].add(donor_id)
            campaign_donors[campaign_id].add(donor_id)
            donation_times[donor_id].append(donation['timestamp'])

        print(f"✓ Graph built with {self.graph.number_of_nodes()} nodes and {self.graph.number_of_edges()} edges")
        print(f"  - Donors: {len([n for n, d in self.graph.nodes(data=True) if d.get('type') == 'donor'])}")
        print(f"  - Campaigns: {len([n for n, d in self.graph.nodes(data=True) if d.get('type') == 'campaign'])}")
        print(f"  - Payment Methods: {len([n for n, d in self.graph.nodes(data=True) if d.get('type') == 'payment_method'])}")

        return {
            'donor_campaigns': donor_campaigns,
            'payment_methods': payment_methods,
            'ip_addresses': ip_addresses,
            'campaign_donors': campaign_donors,
            'donation_times': donation_times
        }

    def compute_risk_scores(self, donations, graph_data):
        """
        Compute risk scores for each donation based on graph features
        Inspired by BRIGHT's approach of using graph structure for fraud detection

        Risk factors:
        1. High donor degree (donating to too many campaigns)
        2. Shared payment methods across different donors
        3. Bursty donation patterns (many donations in short time)
        4. Shared IP addresses
        5. Small donation amounts (potential micro-laundering)
        """
        print("\nComputing risk scores...")

        risk_scores_list = []

        for donation in donations:
            donor_id = f"Donor_{donation['donor_id']}"
            campaign_id = f"Campaign_{donation['campaign_id']}"
            payment_id = f"Payment_{donation['payment_method']}"
            ip_id = f"IP_{donation['ip_address']}" if donation['ip_address'] else None

            risk_score = 0.0
            risk_factors = []

            # Factor 1: High donor degree (donating to many campaigns)
            donor_degree = len(graph_data['donor_campaigns'].get(donor_id, set()))
            if donor_degree > 10:
                risk_score += 0.4
                risk_factors.append(f"High campaign count: {donor_degree}")
            elif donor_degree > 5:
                risk_score += 0.2
                risk_factors.append(f"Moderate campaign count: {donor_degree}")

            # Factor 2: Shared payment method (potential coordinated fraud)
            donors_with_same_payment = len(graph_data['payment_methods'].get(payment_id, set()))
            if donors_with_same_payment > 5:
                risk_score += 0.3
                risk_factors.append(f"Shared payment method with {donors_with_same_payment} donors")
            elif donors_with_same_payment > 2:
                risk_score += 0.15
                risk_factors.append(f"Payment method shared by {donors_with_same_payment} donors")

            # Factor 3: Bursty pattern (many donations in short time window)
            donor_times = graph_data['donation_times'].get(donor_id, [])
            recent_donations = sum(
                1 for t in donor_times
                if (donation['timestamp'] - t).total_seconds() < 3600  # within 1 hour
            )
            if recent_donations > 5:
                risk_score += 0.3
                risk_factors.append(f"Bursty pattern: {recent_donations} donations in 1 hour")
            elif recent_donations > 2:
                risk_score += 0.15
                risk_factors.append(f"Multiple donations: {recent_donations} in 1 hour")

            # Factor 4: Shared IP address
            if ip_id:
                donors_with_same_ip = len(graph_data['ip_addresses'].get(ip_id, set()))
                if donors_with_same_ip > 3:
                    risk_score += 0.25
                    risk_factors.append(f"Shared IP with {donors_with_same_ip} donors")

            # Factor 5: Suspicious amount patterns
            amount = float(donation['amount'])
            if amount < 1.0:
                risk_score += 0.2
                risk_factors.append(f"Very small amount: ${amount}")
            elif amount > 50000:
                risk_score += 0.15
                risk_factors.append(f"Very large amount: ${amount}")

            # Normalize risk score to [0, 1]
            risk_score = min(risk_score, 1.0)

            risk_scores_list.append({
                'donation_id': donation['donation_id'],
                'risk_score': round(risk_score, 2),
                'risk_factors': risk_factors
            })

            self.risk_scores[donation['donation_id']] = risk_score

        print(f"✓ Computed risk scores for {len(risk_scores_list)} donations")

        # Print statistics
        high_risk = sum(1 for r in risk_scores_list if r['risk_score'] > 0.7)
        medium_risk = sum(1 for r in risk_scores_list if 0.4 < r['risk_score'] <= 0.7)
        low_risk = sum(1 for r in risk_scores_list if r['risk_score'] <= 0.4)

        print(f"  - High risk (>0.7): {high_risk}")
        print(f"  - Medium risk (0.4-0.7): {medium_risk}")
        print(f"  - Low risk (<=0.4): {low_risk}")

        return risk_scores_list

    def update_database(self, risk_scores_list):
        """Update the database with computed risk scores"""
        print("\nUpdating database with risk scores...")

        try:
            cursor = self.db_connection.cursor()

            updated_count = 0
            for risk_data in risk_scores_list:
                donation_id = risk_data['donation_id']
                risk_score = risk_data['risk_score']

                # Determine status based on risk score
                if risk_score > 0.9:
                    status = 'rejected'
                elif risk_score > 0.7:
                    status = 'flagged'
                else:
                    status = 'approved'

                update_query = """
                    UPDATE donations
                    SET risk_score = %s, status = %s
                    WHERE id = %s
                """

                cursor.execute(update_query, (risk_score, status, donation_id))
                updated_count += 1

            self.db_connection.commit()
            cursor.close()

            print(f"✓ Updated {updated_count} donations in database")

        except Error as e:
            print(f"✗ Error updating database: {e}")
            self.db_connection.rollback()

    def generate_report(self, risk_scores_list):
        """Generate a fraud detection report"""
        print("\n" + "="*60)
        print("FRAUD DETECTION REPORT")
        print("="*60)
        print(f"Timestamp: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"Total donations analyzed: {len(risk_scores_list)}")

        # High risk donations
        high_risk_donations = [r for r in risk_scores_list if r['risk_score'] > 0.7]
        print(f"\nHigh-risk donations (score > 0.7): {len(high_risk_donations)}")

        if high_risk_donations:
            print("\nTop 10 highest risk donations:")
            sorted_risks = sorted(high_risk_donations, key=lambda x: x['risk_score'], reverse=True)[:10]
            for i, risk_data in enumerate(sorted_risks, 1):
                print(f"\n{i}. Donation ID: {risk_data['donation_id']}")
                print(f"   Risk Score: {risk_data['risk_score']}")
                print(f"   Risk Factors:")
                for factor in risk_data['risk_factors']:
                    print(f"     - {factor}")

        print("\n" + "="*60)

    def run(self):
        """Run the complete fraud detection pipeline"""
        print("\n" + "="*60)
        print("BLOCKCHAIN DONATION FRAUD DETECTION SYSTEM")
        print("Inspired by BRIGHT's Graph-Based Fraud Detection")
        print("="*60)

        # Step 1: Connect to database
        if not self.connect_db():
            print("Failed to connect to database. Exiting.")
            return

        # Step 2: Fetch data
        donations = self.fetch_data()
        if not donations:
            print("No donations found. Exiting.")
            return

        # Step 3: Build transaction graph
        graph_data = self.build_transaction_graph(donations)

        # Step 4: Compute risk scores
        risk_scores_list = self.compute_risk_scores(donations, graph_data)

        # Step 5: Update database
        self.update_database(risk_scores_list)

        # Step 6: Generate report
        self.generate_report(risk_scores_list)

        # Cleanup
        if self.db_connection and self.db_connection.is_connected():
            self.db_connection.close()
            print("\n✓ Database connection closed")

        print("\n✓ Fraud detection complete!\n")


if __name__ == "__main__":
    fraud_detector = FraudDetectionSystem()
    fraud_detector.run()
