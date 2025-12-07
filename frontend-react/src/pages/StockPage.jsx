import React, { useCallback, useEffect, useState } from 'react';

function StockPage() {
    const [stocks, setStocks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newRawMaterial, setNewRawMaterial] = useState({
        item_name: '',
        raw_material_category: 'Bunga Segar', // Default category
        unit: '',
        total_stock: '',
        // cost_per_unit: '',
    });
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [currentStockItem, setCurrentStockItem] = useState(null);

    const formatRupiah = (amount) => {
        const num = typeof amount === 'number' ? amount : Number(amount ?? 0);
        if (!num || Number.isNaN(num)) return 'Rp 0';
        return num.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
    };

    const fetchStocks = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            // Assuming there was an existing API endpoint for general stock, or products with stock
            // For now, I'll mock some data or use a generic products endpoint if available.
            // If the /api/products endpoint had stock, we would use that.
            const response = await fetch('/api/raw-materials'); // Use raw-materials endpoint
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            setStocks(data.map(r => ({
                id: r.id,
                item_name: r.item_name,
                raw_material_category: r.raw_material_category, // Keep for potential future use or display
                unit: r.unit,
                total_stock: r.total_stock,
                status: r.total_stock === 0 ? 'Sold Out' : (r.total_stock > 10 ? 'Ready' : 'Low Stock')
            })));
        } catch (err) {
            console.error("Error fetching stocks:", err);
            setError('Failed to fetch stock data from server.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStocks();
    }, [fetchStocks]);

    const handleAddStock = () => {
        setIsAddModalOpen(true);
    };

    const closeAddModal = () => {
        setIsAddModalOpen(false);
        // Reset form fields when modal is closed
        setNewRawMaterial({
            item_name: '',
            raw_material_category: 'Bunga Segar',
            unit: '',
            total_stock: '',
            // cost_per_unit: '',
        });
    };

    const handleSubmitAddStock = async (materialData) => {
        setError(null);
        try {
            const response = await fetch('/api/raw-materials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...materialData,
                    total_stock: Number(materialData.total_stock),
                    // cost_per_unit: Number(materialData.cost_per_unit),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Gagal menambah stok bahan baku');
            }

            closeAddModal();
            fetchStocks(); // Refresh the list of stocks
        } catch (err) {
            console.error("Error adding raw material:", err);
            setError(err.message || 'Terjadi kesalahan saat menambah stok bahan baku');
        }
    };

    const handleEditStock = (stockItem) => {
        setCurrentStockItem(stockItem);
        setIsEditModalOpen(true);
    };

    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setCurrentStockItem(null);
    };

    const handleSubmitEditStock = async (updatedMaterial) => {
        setError(null);
        try {
            const response = await fetch(`/api/raw-materials/${updatedMaterial.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    item_name: updatedMaterial.item_name,
                    raw_material_category: updatedMaterial.raw_material_category,
                    unit: updatedMaterial.unit,
                    total_stock: Number(updatedMaterial.total_stock),
                }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Gagal mengupdate stok bahan baku');
            }

            closeEditModal();
            fetchStocks();
        } catch (err) {
            console.error("Error updating raw material:", err);
            setError(err.message || 'Terjadi kesalahan saat mengupdate stok bahan baku');
        }
    };

    const handleDeleteStock = async (stockId) => {
        if (window.confirm('Are you sure you want to delete this stock item?')) {
            try {
                const response = await fetch(`/api/raw-materials/${stockId}`, {
                    method: 'DELETE',
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Gagal menghapus stok bahan baku');
                }

                fetchStocks(); // Refresh the list of stocks
                alert('Stok bahan baku berhasil dihapus!');
            } catch (err) {
                console.error("Error deleting raw material:", err);
                setError(err.message || 'Terjadi kesalahan saat menghapus stok bahan baku');
            }
        }
    };

    if (loading) return <div className="text-center py-4">Loading...</div>;
    if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

    return (
        <div className="p-6">
            <h1 className="text-3xl font-bold mb-6">Stock Management Bahan Baku</h1>

            <div className="flex justify-between items-center mb-6">
                <button
                    onClick={handleAddStock}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg shadow hover:bg-purple-700 transition duration-300"
                >
                    + Add Stock
                </button>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Item Stok
                            </th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Kategori
                            </th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Satuan
                            </th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Stok Total
                            </th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Status
                            </th>
                            <th className="px-5 py-3 border-b-2 border-gray-200 bg-gray-100 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {stocks.map((stockItem) => (
                            <tr key={stockItem.id}>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <p className="text-gray-900 whitespace-no-wrap">{stockItem.item_name}</p>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <p className="text-gray-900 whitespace-no-wrap">{stockItem.raw_material_category}</p>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <p className="text-gray-900 whitespace-no-wrap">{stockItem.unit}</p>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <p className="text-gray-900 whitespace-no-wrap">{stockItem.total_stock}</p>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <span
                                        className={`relative inline-block px-3 py-1 font-semibold leading-tight ${
                                            stockItem.total_stock > 10 ? 'text-green-900' : 'text-red-900'
                                        }`}
                                    >
                                        <span
                                            aria-hidden
                                            className={`absolute inset-0 opacity-50 rounded-full ${
                                                stockItem.total_stock > 10 ? 'bg-green-200' : 'bg-red-200'
                                            }`}
                                        ></span>
                                        <span className="relative">{stockItem.status}</span>
                                    </span>
                                </td>
                                <td className="px-5 py-5 border-b border-gray-200 bg-white text-sm">
                                    <button
                                        onClick={() => handleEditStock(stockItem)}
                                        className="text-purple-600 hover:text-purple-900"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDeleteStock(stockItem.id)}
                                        className="text-red-600 hover:text-red-900 ml-2"
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <AddStockModal
                isOpen={isAddModalOpen}
                onClose={closeAddModal}
                onSubmit={handleSubmitAddStock}
                newRawMaterial={newRawMaterial}
                setNewRawMaterial={setNewRawMaterial}
            />

            <EditStockModal
                isOpen={isEditModalOpen}
                onClose={closeEditModal}
                onSubmit={handleSubmitEditStock}
                stockItem={currentStockItem}
            />
        </div>
    );
}

const AddStockModal = ({ isOpen, onClose, onSubmit, newRawMaterial, setNewRawMaterial }) => {
    const CATEGORIES = ['Bunga Segar', 'Isian Manis', 'Bahan Pembungkus', 'Aksesori', 'Uang'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        await onSubmit(newRawMaterial);
    };

    return (
        <div className={`fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full ${isOpen ? 'block' : 'hidden'}`}>
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                <h3 className="text-lg font-bold mb-4">Tambah Stok Bahan Baku Baru</h3>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="item_name" className="block text-gray-700 text-sm font-bold mb-2">Item Stok</label>
                        <input
                            type="text"
                            id="item_name"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={newRawMaterial.item_name}
                            onChange={(e) => setNewRawMaterial({ ...newRawMaterial, item_name: e.target.value })}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="raw_material_category" className="block text-gray-700 text-sm font-bold mb-2">Kategori</label>
                        <select
                            id="raw_material_category"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={newRawMaterial.raw_material_category}
                            onChange={(e) => setNewRawMaterial({ ...newRawMaterial, raw_material_category: e.target.value })}
                            required
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="unit" className="block text-gray-700 text-sm font-bold mb-2">Satuan Stok</label>
                        <input
                            type="text"
                            id="unit"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={newRawMaterial.unit}
                            onChange={(e) => setNewRawMaterial({ ...newRawMaterial, unit: e.target.value })}
                            placeholder="Contoh: Ikat (10 tangkai)"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="total_stock" className="block text-gray-700 text-sm font-bold mb-2">Stok Total</label>
                        <input
                            type="number"
                            id="total_stock"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={newRawMaterial.total_stock}
                            onChange={(e) => setNewRawMaterial({ ...newRawMaterial, total_stock: e.target.value })}
                            min="0"
                            required
                        />
                    </div>
                    {/* <div className="mb-4">
                        <label htmlFor="cost_per_unit" className="block text-gray-700 text-sm font-bold mb-2">Harga Modal/Satuan</label>
                        <input
                            type="number"
                            id="cost_per_unit"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={newRawMaterial.cost_per_unit}
                            onChange={(e) => setNewRawMaterial({ ...newRawMaterial, cost_per_unit: e.target.value })}
                            placeholder="Enter cost per unit"
                        /> */}
                        
                    <div className="flex items-center justify-end mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md mr-2 hover:bg-gray-400"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
                        >
                            Tambah Stok
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

const EditStockModal = ({ isOpen, onClose, onSubmit, stockItem }) => {
    const [formData, setFormData] = useState(stockItem || {});
    const CATEGORIES = ['Bunga Segar', 'Isian Manis', 'Bahan Pembungkus', 'Aksesori', 'Uang'];

    useEffect(() => {
        setFormData(stockItem || {});
    }, [stockItem]);

    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData(prev => ({ ...prev, [id]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.item_name || !formData.raw_material_category || !formData.unit || !formData.total_stock) {
            alert('Semua field harus diisi!');
            return;
        }
        await onSubmit(formData);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full block">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                <h3 className="text-lg font-bold mb-4">Edit Stok Bahan Baku</h3>
                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="item_name" className="block text-gray-700 text-sm font-bold mb-2">Item Stok</label>
                        <input
                            type="text"
                            id="item_name"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={formData.item_name}
                            onChange={handleChange}
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="raw_material_category" className="block text-gray-700 text-sm font-bold mb-2">Kategori</label>
                        <select
                            id="raw_material_category"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={formData.raw_material_category}
                            onChange={handleChange}
                            required
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>
                    <div className="mb-4">
                        <label htmlFor="unit" className="block text-gray-700 text-sm font-bold mb-2">Satuan Stok</label>
                        <input
                            type="text"
                            id="unit"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={formData.unit}
                            onChange={handleChange}
                            placeholder="Contoh: Ikat (10 tangkai)"
                            required
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="total_stock" className="block text-gray-700 text-sm font-bold mb-2">Stok Total</label>
                        <input
                            type="number"
                            id="total_stock"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            value={formData.total_stock}
                            onChange={handleChange}
                            min="0"
                            required
                        />
                    </div>
                    <div className="flex items-center justify-end mt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="bg-gray-300 text-gray-800 px-4 py-2 rounded-md mr-2 hover:bg-gray-400"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
                        >
                            Update Stok
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StockPage;
