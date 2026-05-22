import React, { useState } from 'react';
import Dashboard from './components/Dashboard';
import StockMatrix from './components/StockMatrix';
import OrderModal from './components/OrderModal';
import { Plus } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

function App() {
  const [showModal, setShowModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshData = () => setRefreshKey(prev => prev + 1);

  return (
    <div className="min-h-screen bg-gray-100">
      <Toaster position="top-right" />
      
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-gradient-to-br from-gray-900 to-gray-800 text-white p-4 z-10">
        <div className="flex items-center gap-2 text-xl font-bold mb-8">
          📦 OmniOrder <span className="text-xs bg-pink-500 px-2 py-1 rounded">Beta</span>
        </div>
        <nav className="space-y-2">
          <div className="flex items-center gap-3 p-3 bg-pink-500 rounded-lg cursor-pointer">
            📊 Dashboard
          </div>
          <div className="flex items-center gap-3 p-3 hover:bg-gray-700 rounded-lg cursor-pointer">
            📦 Manajemen Stok
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="ml-64 p-6">
        <Dashboard key={refreshKey} />
        <StockMatrix key={refreshKey} />
      </div>

      {/* Floating Action Button */}
      <button
        onClick={() => setShowModal(true)}
        className="fixed bottom-6 right-6 bg-pink-500 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg hover:bg-pink-600 transition-all z-20"
      >
        <Plus size={24} />
      </button>

      {/* Modal */}
      <OrderModal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)}
        onSuccess={refreshData}
      />
    </div>
  );
}

export default App;
