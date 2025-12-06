import React, { useEffect, useState } from 'react'

const CATEGORIES = ['Supplier', 'Operational', 'Logistics', 'Marketing', 'Utilities', 'Other']

function ExpensesPage() {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [currentExpense, setCurrentExpense] = useState(null) // For edit mode

  const fetchExpenses = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch('/api/expenses') // Assuming /api/expenses exists
      if (!response.ok) {
        throw new Error('Failed to fetch expenses from server')
      }

      const data = await response.json()
      setExpenses(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setError(err.message || 'Error loading expenses')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [])

  const handleAddExpense = async () => {
    setCurrentExpense(null)
    setIsModalOpen(true)
  }

  const handleSearch = (event) => {
    setSearchTerm(event.target.value)
  }

  const handleFilterCategory = (event) => {
    setFilterCategory(event.target.value)
  }

  const handleEditExpense = async (expense) => {
    setCurrentExpense(expense)
    setIsModalOpen(true)
  }

  const handleSubmitExpense = async (expenseData, isEditMode) => {
    try {
      setError('')
      const method = isEditMode ? 'PATCH' : 'POST'
      const url = isEditMode ? `/api/expenses/${expenseData.id}` : '/api/expenses'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expenseData),
      })

      if (!response.ok) {
        throw new Error(`Failed to ${isEditMode ? 'update' : 'add'} expense`)
      }

      const resultExpense = await response.json()
      setExpenses((prev) =>
        isEditMode
          ? prev.map((e) => (e.id === resultExpense.id ? resultExpense : e))
          : [resultExpense, ...prev],
      )
      window.alert(
        `Pengeluaran '${resultExpense.description}' berhasil ${isEditMode ? 'diperbarui' : 'ditambahkan'}!`,
      )
      setIsModalOpen(false)
    } catch (err) {
      console.error(err)
      setError(err.message || 'Terjadi kesalahan saat memproses pengeluaran')
    }
  }

  // Modal Component
  const ExpenseFormModal = ({ isOpen, onClose, onSubmit, expense }) => {
    const [date, setDate] = useState(expense?.date || new Date().toISOString().split('T')[0])
    const [description, setDescription] = useState(expense?.description || '')
    const [category, setCategory] = useState(expense?.category || CATEGORIES[0])
    const [amount, setAmount] = useState(expense?.amount || 0)

    if (!isOpen) return null

    const isEditMode = !!expense

    const handleSubmit = (e) => {
      e.preventDefault()
      if (!date || !description || !category || amount <= 0) {
        window.alert('Harap isi semua bidang yang diperlukan dan pastikan jumlahnya positif.')
        return
      }
      onSubmit({ ...expense, date, description, category, amount: Number(amount) }, isEditMode)
    }

    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full" onClick={onClose}>
        <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white" onClick={e => e.stopPropagation()}>
          <h3 className="text-lg font-bold mb-4">{isEditMode ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Tanggal</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Deskripsi</label>
              <input
                type="text"
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Kategori</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Jumlah</label>
              <input
                type="number"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                required
                min="0"
              />
            </div>
            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-pink-500 text-white rounded-md hover:bg-pink-600"
              >
                {isEditMode ? 'Simpan Perubahan' : 'Tambah Pengeluaran'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  const filteredExpenses = expenses.filter(expense => {
    const matchesCategory = filterCategory === 'all' || expense.category.toLowerCase() === filterCategory.toLowerCase()
    const matchesSearch = expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (expense.supplier && expense.supplier.toLowerCase().includes(searchTerm.toLowerCase()))
    return matchesCategory && matchesSearch
  })

  const totalToday = expenses.filter(e => new Date(e.date).toDateString() === new Date().toDateString()).reduce((sum, e) => sum + e.amount, 0)
  const totalThisWeek = expenses.filter(e => {
    const expenseDate = new Date(e.date)
    const today = new Date()
    const firstDayOfWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay())
    return expenseDate >= firstDayOfWeek
  }).reduce((sum, e) => sum + e.amount, 0)
  const totalThisMonth = expenses.filter(e => {
    const expenseDate = new Date(e.date)
    const todayMonth = new Date().getMonth()
    const todayYear = new Date().getFullYear()
    return expenseDate.getMonth() === todayMonth && expenseDate.getFullYear() === todayYear
  }).reduce((sum, e) => sum + e.amount, 0)

  const formatRupiah = (amount) => {
    return Math.round(amount).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-text-primary-light dark:text-text-primary-dark">
          Expenses Management
        </h1>
        <button
          className="flex items-center gap-2 bg-pink-500 text-white px-4 py-2 rounded-lg shadow hover:bg-pink-600"
          onClick={handleAddExpense}
        >
          <span className="material-symbols-outlined">add</span>
          Add Expense
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-container-light dark:bg-container-dark shadow">
          <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">Today's Expense</p>
          <h2 className="text-xl font-bold mt-1">{formatRupiah(totalToday)}</h2>
        </div>
        <div className="p-4 rounded-xl bg-container-light dark:bg-container-dark shadow">
          <p className="text-sm text-text-secondary-light dark:text-text-secondary-dark">This Month</p>
          <h2 className="text-xl font-bold mt-1">{formatRupiah(totalThisMonth)}</h2>
        </div>
      </div>

      <div className="bg-container-light dark:bg-container-dark p-6 rounded-xl shadow">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Expense List</h2>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search..."
              className="border rounded-lg px-3 py-2 w-48"
              onChange={handleSearch}
            />
            <select className="border rounded-lg px-3 py-2" onChange={handleFilterCategory}>
              <option value="all">All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat.toLowerCase()}>{cat}</option>
              ))}
            </select>
          </div>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-light dark:border-border-dark text-sm text-text-secondary-light dark:text-text-secondary-dark">
              <th className="py-3">Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Amount</th>
              <th className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {loading && (
              <tr>
                <td colSpan="5" className="py-3 text-center text-gray-600">
                  Memuat pengeluaran...
                </td>
              </tr>
            )}

            {error && (
              <tr>
                <td colSpan="5" className="py-3 text-center text-red-700">
                  {error}
                </td>
              </tr>
            )}

            {!loading && !error && filteredExpenses.length === 0 && (
              <tr>
                <td colSpan="5" className="py-3 text-center text-gray-600">
                  Tidak ada pengeluaran yang ditemukan.
                </td>
              </tr>
            )}

            {filteredExpenses.map((expense) => (
              <tr key={expense.id} className="border-b border-border-light dark:border-border-dark">
                <td className="py-3">{new Date(expense.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td>{expense.description}</td>
                <td>{expense.category}</td>
                <td>{formatRupiah(expense.amount)}</td>
                <td className="text-center">
                  <button className="text-primary" onClick={() => handleEditExpense(expense)}>
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {isModalOpen && (
        <ExpenseFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleSubmitExpense}
          expense={currentExpense}
        />
      )}
    </div>
  )
}

export default ExpensesPage
