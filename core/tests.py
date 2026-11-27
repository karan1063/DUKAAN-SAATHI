import json
from django.test import TestCase, Client
from core.db import db
from core.nlp import parse_voice_command

class DukaanSaathiTests(TestCase):
    def setUp(self):
        self.client = Client()
        db.reset_database()

    def test_api_status(self):
        res = self.client.get('/api/status')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn('connected', data)
        self.assertIn('is_demo_mode', data)
        self.assertIn('counts', data)
        self.assertGreaterEqual(data['counts']['wholesalers'], 4)
        self.assertGreaterEqual(data['counts']['products'], 8)

    def test_wholesalers_list_and_search(self):
        res = self.client.get('/api/wholesalers?q=atta')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreaterEqual(len(data['wholesalers']), 1)
        names = [w['name'] for w in data['wholesalers']]
        self.assertIn('Sharma Traders', names)

    def test_voice_nlp_main_journey_step1(self):
        # 1. Kirana says: "Mere paas ke atta wholesalers dikhao."
        cmd = "Mere paas ke atta wholesalers dikhao."
        parsed = parse_voice_command(cmd, db)
        self.assertEqual(parsed['intent'], 'find_wholesalers')
        self.assertEqual(parsed['target_tab'], 'wholesalers')
        self.assertIn('Sharma Traders', parsed['reply_hinglish'])
        self.assertIn('शर्मा ट्रेडर्स', parsed['reply_hindi'])

    def test_voice_nlp_main_journey_step2(self):
        # 2. Kirana says: "Sharma Traders se 5 bag atta book karo."
        cmd = "Sharma Traders se 5 bag atta book karo."
        parsed = parse_voice_command(cmd, db)
        self.assertEqual(parsed['intent'], 'draft_order')
        self.assertTrue(parsed['requires_confirmation'])
        self.assertEqual(parsed['parameters']['quantity'], 5)
        self.assertEqual(parsed['parameters']['wholesaler_name'], 'Sharma Traders')
        self.assertEqual(parsed['parameters']['total_amount'], 1900)  # 5 * 380

    def test_voice_nlp_other_commands(self):
        # Stock check: "Cheeni ke kitne packet bache hain?"
        p1 = parse_voice_command("Cheeni ke kitne packet bache hain?", db)
        self.assertEqual(p1['intent'], 'check_stock')
        self.assertEqual(p1['parameters']['current_stock'], 4)
        self.assertTrue(p1['parameters']['is_low_stock'])

        # Expiry check: "Kaunse products agle mahine expire honge?"
        p2 = parse_voice_command("Kaunse products agle mahine expire honge?", db)
        self.assertEqual(p2['intent'], 'check_expiry')
        self.assertGreaterEqual(p2['parameters']['expiring_count'], 2)

        # Udhaar check: "Ramesh ne kya udhaar liya tha?"
        p3 = parse_voice_command("Ramesh ne kya udhaar liya tha?", db)
        self.assertEqual(p3['intent'], 'check_udhaar')
        self.assertEqual(p3['parameters']['customer_name'], 'Ramesh Kumar')
        self.assertEqual(p3['parameters']['udhaar_balance'], 850)

        # Payment: "Ramesh ne 500 rupaye lauta diye."
        p4 = parse_voice_command("Ramesh ne 500 rupaye lauta diye.", db)
        self.assertEqual(p4['intent'], 'record_payment')
        self.assertEqual(p4['parameters']['amount_paid'], 500)
        self.assertEqual(p4['parameters']['remaining_balance'], 350)
        self.assertTrue(p4['requires_confirmation'])

        # Reminder: "Suresh ko samaan lautane ka reminder dikhao."
        p5 = parse_voice_command("Suresh ko samaan lautane ka reminder dikhao.", db)
        self.assertEqual(p5['intent'], 'show_reminder')
        self.assertEqual(p5['parameters']['customer_name'], 'Suresh Verma')
        self.assertIn('3 Dudh ke Plastic Crate', p5['parameters']['message_hinglish'])

    def test_voice_nlp_hindi_commands(self):
        # Pure Hindi: "मेरे पास के आटा थोक विक्रेता दिखाओ"
        h1 = parse_voice_command("मेरे पास के आटा थोक विक्रेता दिखाओ", db)
        self.assertEqual(h1['intent'], 'find_wholesalers')

        # Pure Hindi: "शर्मा ट्रेडर्स से 5 बोरी आटा बुक करो"
        h2 = parse_voice_command("शर्मा ट्रेडर्स से 5 बोरी आटा बुक करो", db)
        self.assertEqual(h2['intent'], 'draft_order')
        self.assertEqual(h2['parameters']['quantity'], 5)

        # Pure Hindi: "चीनी के कितने पैकेट बचे हैं"
        h3 = parse_voice_command("चीनी के कितने पैकेट बचे हैं", db)
        self.assertEqual(h3['intent'], 'check_stock')

        # Pure Hindi: "रमेश ने 500 रुपये लौटा दिए"
        h4 = parse_voice_command("रमेश ने 500 रुपये लौटा दिए", db)
        self.assertEqual(h4['intent'], 'record_payment')
        self.assertEqual(h4['parameters']['amount_paid'], 500)

    def test_voice_nlp_navigation_commands(self):
        # 1. Navigation to Khata book: "खाता बुक" or "Passbook"
        n1 = parse_voice_command("खाता बुक", db)
        self.assertEqual(n1['intent'], 'navigate_passbook')
        self.assertEqual(n1['target_tab'], 'passbook')
        self.assertIn('खाता बुक', n1['reply_hindi'])

        n1_en = parse_voice_command("passbook", db)
        self.assertEqual(n1_en['intent'], 'navigate_passbook')
        self.assertEqual(n1_en['target_tab'], 'passbook')

        # 2. Navigation to Booking / Wholesalers: "Booking" or "सप्लायर"
        n2 = parse_voice_command("booking", db)
        self.assertEqual(n2['intent'], 'navigate_wholesalers')
        self.assertEqual(n2['target_tab'], 'wholesalers')

        n2_hi = parse_voice_command("थोक सप्लायर", db)
        self.assertEqual(n2_hi['intent'], 'navigate_wholesalers')
        self.assertEqual(n2_hi['target_tab'], 'wholesalers')

        # 3. Navigation to Stock: "Stock" or "दुकान का सामान"
        n3 = parse_voice_command("दुकान का सामान", db)
        self.assertEqual(n3['intent'], 'navigate_inventory')
        self.assertEqual(n3['target_tab'], 'inventory')

        # 4. Navigation to Orders: "मेरे ऑर्डर"
        n4 = parse_voice_command("मेरे ऑर्डर", db)
        self.assertEqual(n4['intent'], 'navigate_orders')
        self.assertEqual(n4['target_tab'], 'orders')

    def test_order_creation_validation_and_status_lifecycle(self):
        # 1. Minimum order quantity validation failure
        invalid_payload = {
            "wholesaler_id": "wholesaler_sharma",
            "items": [
                {
                    "product_id": "prod_sharma_atta_10kg",
                    "quantity": 2  # MOQ is 5!
                }
            ]
        }
        res = self.client.post('/api/orders/create', json.dumps(invalid_payload), content_type='application/json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('Minimum order quantity', res.json()['error'])

        # 2. Valid Order Creation
        valid_payload = {
            "wholesaler_id": "wholesaler_sharma",
            "items": [
                {
                    "product_id": "prod_sharma_atta_10kg",
                    "quantity": 5
                }
            ],
            "created_via": "voice"
        }
        res2 = self.client.post('/api/orders/create', json.dumps(valid_payload), content_type='application/json')
        self.assertEqual(res2.status_code, 201)
        created_order = res2.json()['order']
        order_id = created_order['id']
        self.assertEqual(created_order['status'], 'pending')
        self.assertEqual(created_order['total_amount'], 1900)

        # 3. Wholesaler accepts order
        res3 = self.client.patch(f'/api/orders/{order_id}/status', json.dumps({"status": "accepted"}), content_type='application/json')
        self.assertEqual(res3.status_code, 200)
        self.assertEqual(res3.json()['order']['status'], 'accepted')

        # 4. Wholesaler dispatches order
        res4 = self.client.patch(f'/api/orders/{order_id}/status', json.dumps({"status": "out_for_delivery"}), content_type='application/json')
        self.assertEqual(res4.status_code, 200)
        self.assertEqual(res4.json()['order']['status'], 'out_for_delivery')

        # 5. Wholesaler marks delivered
        res5 = self.client.patch(f'/api/orders/{order_id}/status', json.dumps({"status": "delivered"}), content_type='application/json')
        self.assertEqual(res5.status_code, 200)
        self.assertEqual(res5.json()['order']['status'], 'delivered')

    def test_passbook_payment_and_reminder(self):
        # Initial Ramesh balance is 850
        res = self.client.post('/api/passbook/cust_ramesh/payment', json.dumps({"amount": 500}), content_type='application/json')
        self.assertEqual(res.status_code, 200)
        updated = res.json()['customer']
        self.assertEqual(updated['udhaar_balance'], 350)

        # WhatsApp preview for Suresh
        res2 = self.client.get('/api/passbook/cust_suresh/reminder')
        self.assertEqual(res2.status_code, 200)
        wa_data = res2.json()
        self.assertTrue(wa_data['is_simulated'])
        self.assertIn('3 Dudh ke Plastic Crate', wa_data['message_hinglish'])
        self.assertIn('3 दूध के प्लास्टिक क्रेट', wa_data['message_hindi'])
