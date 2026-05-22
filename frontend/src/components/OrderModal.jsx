import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

function OrderModal({ isOpen, onClose, onSuccess }) {
  const [orderId, setOrderId] = useState('');
  const [channelId, setChannelId] = useState('1');
  const [isCOD, setIsCOD] = useState(false);
  const [items, setItems] = useState([{ productId: '', size: 'M', quantity: 1 }]);
  const [products, setProducts] = useState([]);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchProducts();
      fetchChannels();
    }
  }, [isOpen]);

  const fetchProducts = async () => {
    try {
      const res = await axios.get('/api/dashboard/products');
      setProducts(res.data);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const fetchChannels = async () => {
    try {
      const res = await axios.get('/api/channels');
      setChannels(res.data);
    } catch (error) {
      console.error('Error fetching channels:', error);
    }
  };

  const addItem = () => {
    setItems([...items, { productId: '', size: 'M', quantity: 1 }]);
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const calculateGross = () => {
    let total = 0;
    items.forEach(item => {
      const product = products.find(p => p.id == item.productId);
      if (product) total += product.price * item.quantity;
    });
    return total;
  };

  const handleSubmit = async () => {
    if (!orderId) {
      toast.error('Nomor pesanan wajib diisi');
      return;
    }

    const validItems = items.filter(i => i.productId && i.quantity > 0);
    if (validItems.length === 0) {
      toast.error('Minimal 1 produk');
      return;
    }

    setLoading(true);
    try {
      await axios.post('/api/orders', {
        orderId,
        channelId: parseInt(channelId),
        items: validItems,
        isCOD
      });
      toast.success('Pesanan berhasil disimpan!');
      onSuccess();
      onClose();
      resetForm();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Gagal menyimpan pesanan');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setOrderId('');
    setChannelId('1');
    setIsCOD(false);
    setItems([{ productId: '', size: 'M', quantity: 1 }]);
  };

  if (!isOpen) return null;

  const grossAmount = calculateGross();
  const selectedChannel = channels.find(c => c.id == channelId);
  const commission = grossAmount * (selectedChannel?.commission / 100 || 0);
  const paymentFee = grossAmount * (selectedChannel?.payment_fee / 100 || 0);
  const totalDeductions = commission + paymentFee + (selectedChannel?.flat_fee || 0) + (isCOD ? 5000 : 0);
  const netAmount = Math.max(0, grossAmount - totalDeductions);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h2 className="text-xl font-semibold">➕ Input Pesanan Baru</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nomor Pesanan</label>
            <input
              type="text"
              className="w-full border rounded-lg p-2"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="ORD-12345"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Saluran Penjualan</label>
            <select className="w-full border rounded-lg p-2" value={channelId} onChange={(e) => setChannelId(e.target.value)}>
              {channels.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input type="checkbox" id="isCOD" checked={isCOD} onChange={(e) => setIsCOD(e.target.checked)} />
            <label htmlFor="isCOD">Pesanan COD</label>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Produk</label>
            {items.map((item, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <select className="flex-1 border rounded-lg p-2" value={item.productId} onChange={(e) => updateItem(idx, 'productId', e.target.value)}>
                  <option value="">Pilih Produk</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} - {p.color} (Rp{p.price.toLocaleString()})</option>
                  ))}
                </select>
                <select className="w-24 border rounded-lg p-2" value={item.size} onChange={(e) => updateItem(idx, 'size', e.target.value)}>
                  {SIZES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input type="number" className="w-24 border rounded-lg p-2" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', parseInt(e.target.value) || 0)} min="1" />
                <button onClick={() => removeItem(idx)} className="bg-gray-200 px-3 rounded-lg">🗑️</button>
              </div>
            ))}
            <button onClick={addItem} className="bg-pink-500 text-white px-4 py-2 rounded-lg text-sm">+ Tambah Produk</button>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">💰 Rincian Potongan:</h4>
            <div className="text-sm space-y-1">
              <div>Komisi: Rp {commission.toLocaleString()}</div>
              <div>Biaya Lain: Rp {(paymentFee + (selectedChannel?.flat_fee || 0) + (isCOD ? 5000 : 0)).toLocaleString()}</div>
              <div className="border-t pt-2 mt-2 font-semibold">Estimasi Omset Bersih: Rp {netAmount.toLocaleString()}</div>
            </div>
          </div>

          <button onClick={handleSubmit} disabled={loading} className="w-full bg-pink-500 text-white py-3 rounded-lg font-semibold disabled:opacity-50">
            {loading ? 'Menyimpan...' : 'Simpan Entri & Potong Stok'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default OrderModal;
