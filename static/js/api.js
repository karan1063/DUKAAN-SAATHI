/**
 * DukaanSaathi - API Client Layer
 * Encapsulates all backend REST communications.
 */

const API = {
  async getStatus() {
    const res = await fetch('/api/status');
    return res.json();
  },

  async resetSeed() {
    const res = await fetch('/api/seed/reset', { method: 'POST' });
    return res.json();
  },

  async processVoice(transcript, language = 'auto') {
    const res = await fetch('/api/voice/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language })
    });
    return res.json();
  },

  async getWholesalers(q = '', type = '') {
    const params = new URLSearchParams();
    if (q) params.append('q', q);
    if (type && type !== 'all') params.append('type', type);
    const qs = params.toString();
    const url = qs ? `/api/wholesalers?${qs}` : '/api/wholesalers';
    const res = await fetch(url);
    return res.json();
  },

  async getWholesalerDetail(id) {
    const res = await fetch(`/api/wholesalers/${id}`);
    return res.json();
  },

  async getWholesalerSummary(wholesalerId = 'wholesaler_sharma') {
    const res = await fetch(`/api/wholesaler/summary?wholesaler_id=${wholesalerId}`);
    return res.json();
  },

  async getProducts(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`/api/products?${qs}`);
    return res.json();
  },

  async createProduct(productData) {
    const res = await fetch('/api/products/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productData)
    });
    return res.json();
  },

  async updateProduct(id, updates) {
    const res = await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    return res.json();
  },

  async deleteProduct(id) {
    const res = await fetch(`/api/products/${id}/delete`, { method: 'DELETE' });
    return res.json();
  },

  async getOrders(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`/api/orders?${qs}`);
    return res.json();
  },

  async createOrder(orderPayload) {
    const res = await fetch('/api/orders/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });
    return res.json();
  },

  async updateOrderStatus(orderId, status, note = '') {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, note })
    });
    return res.json();
  },

  async getInventory(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`/api/inventory?${qs}`);
    return res.json();
  },

  async updateInventoryStock(itemId, currentStock) {
    const res = await fetch(`/api/inventory/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current_stock: currentStock })
    });
    return res.json();
  },

  async getPassbook(q = '') {
    const url = q ? `/api/passbook?q=${encodeURIComponent(q)}` : '/api/passbook';
    const res = await fetch(url);
    return res.json();
  },

  async recordPayment(customerId, amount, note = 'Cash payment', method = 'Cash') {
    const res = await fetch(`/api/passbook/${customerId}/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, note, method })
    });
    return res.json();
  },

  async getWhatsAppPreview(customerId) {
    const res = await fetch(`/api/passbook/${customerId}/reminder`);
    return res.json();
  }
};
