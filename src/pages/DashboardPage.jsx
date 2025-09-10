import React, { useState, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { collection, query, where, getDocs, addDoc, orderBy, onSnapshot, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user, clearUser } = useAuthStore();
  const navigate = useNavigate();
  
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [newTransaction, setNewTransaction] = useState({
    type: 'expense',
    category: '',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash'
  });
  
  const [monthlyBudget, setMonthlyBudget] = useState(user?.monthlyBudget || 0);
  const [categoryBudgets, setCategoryBudgets] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Statistik keuangan
  const [stats, setStats] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    monthlyBudget: user?.monthlyBudget || 0
  });

  // Fetch transactions dari Firestore
  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc')
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const transactionsData = [];
      let totalIncome = 0;
      let totalExpenses = 0;

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        transactionsData.push({ id: doc.id, ...data });
        
        if (data.type === 'income') {
          totalIncome += data.amount;
        } else {
          totalExpenses += data.amount;
        }
      });

      setTransactions(transactionsData);
      setStats({
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
        monthlyBudget: user.monthlyBudget || 0
      });
      setLoading(false);
      
      // Hitung budget per kategori
      calculateCategoryBudgets(transactionsData);
    });

    return () => unsubscribe();
  }, [user]);

  // Hitung budget per kategori
  const calculateCategoryBudgets = (transactionsData) => {
    const categoryMap = {};
    
    // Inisialisasi kategori dari user
    user.categories.forEach(cat => {
      if (cat.type === 'expense') {
        categoryMap[cat.name] = {
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          allocated: cat.budgetLimit || 0,
          spent: 0
        };
      }
    });
    
    // Hitung pengeluaran per kategori
    transactionsData.forEach(transaction => {
      if (transaction.type === 'expense' && categoryMap[transaction.category]) {
        categoryMap[transaction.category].spent += transaction.amount;
      }
    });
    
    setCategoryBudgets(Object.values(categoryMap));
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      clearUser();
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const formatTypeTransaksi = () =>{
    if(newTransaction.type === 'expense'){
      return 'Pengeluaran';
    }else{
      return 'Pemasukan';
    }
  }

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    
    try {
      await addDoc(collection(db, 'transactions'), {
        userId: user.uid,
        amount: parseFloat(newTransaction.amount),
        type: newTransaction.type,
        category: newTransaction.category,
        description: newTransaction.description,
        date: new Date(newTransaction.date),
        paymentMethod: newTransaction.paymentMethod,
        createdAt: new Date()
      });

      // Reset form
      setNewTransaction({
        type: 'expense',
        category: '',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'cash'
      });
      
      setShowAddTransaction(false);
      toast.success(`Berhasil menambahkan ${formatTypeTransaksi(transactions.type)}`);
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
  };

  const handleUpdateBudget = async () => {
    try {
      // Update budget di Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        monthlyBudget: monthlyBudget
      });
      
      // Update budget di state
      setStats(prev => ({ ...prev, monthlyBudget }));
      setShowBudgetModal(false);
    } catch (error) {
      console.error('Error updating budget:', error);
    }
  };

  const handleDeleteTransaction = async (transactionId) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
      try {
        await deleteDoc(doc(db, 'transactions', transactionId));
      } catch (error) {
        console.error('Error deleting transaction:', error);
      }
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: user?.currency || 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Date(date?.toDate?.() || date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // Filter transaksi berdasarkan bulan dan tahun
  const filteredTransactions = transactions.filter(transaction => {
    const transactionDate = new Date(transaction.date?.toDate?.() || transaction.date);
    return (
      transactionDate.getMonth() === selectedMonth && 
      transactionDate.getFullYear() === selectedYear
    );
  });

  // Group transactions by date for timeline view
  const groupTransactionsByDate = () => {
    const grouped = {};
    filteredTransactions.forEach(transaction => {
      const dateKey = formatDate(transaction.date);
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(transaction);
    });
    return grouped;
  };

  const groupedTransactions = groupTransactionsByDate();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if(showDialog) {
    return(
  <div class="bg-gray-100 max-w-sm mx-auto rounded shadow-md">
  <div class="text-center p-6">
    <p class="text-lg font-bold mb-0">
      Konfirmasi
    </p>
    <p class="text-sm mb-0">
      Apakah anda yakin ingin keluar?
    </p>
  </div>
  <div class="border-t border-gray-300 flex justify-center p-0">
    <div class="flex-1 text-center">
      <button
      onClick={() => setShowDialog(false)}
        class="text-red-600 hover:bg-white hover:rounded-bl-md w-full py-2"
        type="button"
      >
        Batal
      </button>
    </div>
    <div class="border-l border-gray-300"></div>
    <div class="flex-1 text-center">
      <button
      onClick={handleLogout}
        class="text-blue-600 font-bold hover:bg-white hover:rounded-br-md w-full py-2"
          type="button"
        >
          Ya
        </button>
      </div>
    </div>
  </div>

    );
  }

  return (
    <div className="min-h-screen bg-gray-300 rounded-2xl">
      {/* Header */}
      <header className="bg-white shadow-sm rounded-t-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-gray-900">FinTrack Dashboard</h1>
          </div>
          
          <div className="flex items-center space-x-4 ">
            <span className="text-sm text-gray-700">Halo, {user?.displayName}</span>
            <button
              onClick={() => setShowDialog(true)}
              className="text-sm bg-red-600 p-2 rounded-2xl text-white hover:text-blue-200 transition-colors hover:underline"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-medium text-gray-500">Saldo</h3>
                <p className={`text-2xl font-semibold ${stats.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(stats.balance)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-medium text-gray-500">Pemasukan</h3>
                <p className="text-2xl font-semibold text-green-600">
                  {formatCurrency(stats.totalIncome)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-medium text-gray-500">Pengeluaran</h3>
                <p className="text-2xl font-semibold text-red-600">
                  {formatCurrency(stats.totalExpenses)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-sm font-medium text-gray-500">Anggaran Bulanan</h3>
                <p className="text-2xl font-semibold text-purple-600">
                  {formatCurrency(stats.monthlyBudget)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="border-b border-gray-200">
            <nav className="flex -mb-px">
              <button
                onClick={() => setActiveTab('overview')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'overview'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Ringkasan
              </button>
              <button
                onClick={() => setActiveTab('transactions')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'transactions'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Transaksi
              </button>
              <button
                onClick={() => setActiveTab('budget')}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === 'budget'
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Anggaran
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'overview' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-medium text-gray-900">Ringkasan Keuangan</h2>
                  <button
                    onClick={() => setShowAddTransaction(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    + Tambah Transaksi
                  </button>
                </div>
                
                {/* Budget Progress Bar */}
                <div className="mb-8">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Penggunaan Anggaran</span>
                    <span className="text-sm text-gray-500">
                      {formatCurrency(stats.totalExpenses)} / {formatCurrency(stats.monthlyBudget)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-indigo-600 h-2.5 rounded-full"
                      style={{
                        width: `${stats.monthlyBudget > 0 ? Math.min((stats.totalExpenses / stats.monthlyBudget) * 100, 100) : 0}%`
                      }}
                    ></div>
                  </div>
                </div>

                {/* Recent Transactions */}
                <h3 className="text-md font-medium text-gray-900 mb-4">Transaksi Terbaru</h3>
                {transactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex justify-between items-center py-3 border-b border-gray-100">
                    <div className="flex items-center">
                      <div className={`p-2 rounded-lg ${transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'}`}>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`h-5 w-5 ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          {transaction.type === 'income' ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                          )}
                        </svg>
                      </div>
                      <div className="ml-4">
                        <p className="text-sm font-medium text-gray-900">{transaction.category}</p>
                        <p className="text-sm text-gray-500">{formatDate(transaction.date)}</p>
                      </div>
                    </div>
                    <p className={`text-sm font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                    </p>
                  </div>
                ))}
                {transactions.length === 0 && (
                  <p className="text-gray-500 text-center py-8">Belum ada transaksi</p>
                )}
              </div>
            )}

            {activeTab === 'transactions' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-medium text-gray-900">Daftar Transaksi</h2>
                  <div className="flex space-x-2">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                      className="border border-gray-300 rounded-md px-3 py-1 text-sm"
                    >
                      {[
                        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
                      ].map((month, index) => (
                        <option key={index} value={index}>{month}</option>
                      ))}
                    </select>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="border border-gray-300 rounded-md px-3 py-1 text-sm"
                    >
                      {[2022, 2023, 2024, 2025].map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => setShowAddTransaction(true)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm"
                    >
                      + Tambah
                    </button>
                  </div>
                </div>

                {Object.keys(groupedTransactions).length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Tidak ada transaksi untuk periode yang dipilih
                  </div>
                ) : (
                  <div className="space-y-6">
                    {Object.entries(groupedTransactions).map(([date, dateTransactions]) => (
                      <div key={date} className="border-l-2 border-indigo-200 pl-4 ml-2">
                        <div className="flex items-center mb-4">
                          <div className="w-3 h-3 bg-indigo-500 rounded-full -ml-[18px]"></div>
                          <h3 className="ml-2 font-medium text-gray-700">{date}</h3>
                          <div className="ml-auto text-sm text-gray-500">
                            Total: {formatCurrency(dateTransactions.reduce((sum, t) => 
                              t.type === 'income' ? sum + t.amount : sum - t.amount, 0))}
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          {dateTransactions.map(transaction => (
                            <div key={transaction.id} className="bg-gray-50 p-4 rounded-lg flex justify-between items-center hover:bg-gray-100 transition-colors">
                              <div className="flex items-center">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'}`}>
                                  <span className={transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}>
                                    {user.categories.find(c => c.name === transaction.category)?.icon || '💰'}
                                  </span>
                                </div>
                                <div className="ml-3">
                                  <p className="font-medium text-gray-900">{transaction.category}</p>
                                  <p className="text-sm text-gray-500">{transaction.description}</p>
                                  <p className="text-xs text-gray-400 capitalize">{transaction.paymentMethod}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                  {transaction.type === 'income' ? '+' : '-'} {formatCurrency(transaction.amount)}
                                </p>
                                <button
                                  onClick={() => handleDeleteTransaction(transaction.id)}
                                  className="text-red-500 hover:text-red-700 text-xs mt-1"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'budget' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-medium text-gray-900">Kelola Anggaran</h2>
                  <button
                    onClick={() => setShowBudgetModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    Atur Anggaran
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Anggaran Bulanan</h3>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Total Anggaran</span>
                      <span className="font-medium">{formatCurrency(stats.monthlyBudget)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-600">Terpakai</span>
                      <span className="font-medium text-red-600">{formatCurrency(stats.totalExpenses)}</span>
                    </div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-sm text-gray-600">Sisa</span>
                      <span className="font-medium text-green-600">
                        {formatCurrency(stats.monthlyBudget - stats.totalExpenses)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div
                        className="bg-indigo-600 h-2.5 rounded-full"
                        style={{
                          width: `${stats.monthlyBudget > 0 ? Math.min((stats.totalExpenses / stats.monthlyBudget) * 100, 100) : 0}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-lg shadow">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Anggaran per Kategori</h3>
                    <div className="space-y-4">
                      {categoryBudgets.map(category => (
                        <div key={category.name} className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium flex items-center">
                              <span className="mr-2">{category.icon}</span>
                              {category.name}
                            </span>
                            <span className="text-sm text-gray-600">
                              {formatCurrency(category.spent)} / {formatCurrency(category.allocated)}
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="h-2 rounded-full"
                              style={{
                                width: `${category.allocated > 0 ? Math.min((category.spent / category.allocated) * 100, 100) : 0}%`,
                                backgroundColor: category.allocated > 0 && category.spent > category.allocated 
                                  ? '#EF4444' : '#10B981'
                              }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Rekomendasi Pengeluaran</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-700">Harian</p>
                      <p className="text-xl font-bold text-blue-900">
                        {formatCurrency(stats.monthlyBudget / 30)}
                      </p>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <p className="text-sm text-green-700">Mingguan</p>
                      <p className="text-xl font-bold text-green-900">
                        {formatCurrency(stats.monthlyBudget / 4)}
                      </p>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <p className="text-sm text-purple-700">Hari Ini</p>
                      <p className="text-xl font-bold text-purple-900">
                        {formatCurrency((stats.monthlyBudget - stats.totalExpenses) / (30 - new Date().getDate()))}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Add Transaction Modal */}
      {showAddTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-6">Tambah Transaksi Baru</h2>
            <form onSubmit={handleAddTransaction}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Transaksi</label>
                  <div className="flex space-x-4">
                    <label className="inline-flex items-center">
                      <input
                        type="radio"
                        className="form-radio"
                        name="type"
                        value="expense"
                        checked={newTransaction.type === 'expense'}
                        onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                      />
                      <span className="ml-2">Pengeluaran</span>
                    </label>
                    <label className="inline-flex items-center">
                      <input
                        type="radio"
                        className="form-radio"
                        name="type"
                        value="income"
                        checked={newTransaction.type === 'income'}
                        onChange={(e) => setNewTransaction({...newTransaction, type: e.target.value})}
                      />
                      <span className="ml-2">Pemasukan</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Kategori</label>
                  <select
                    required
                    value={newTransaction.category}
                    onChange={(e) => setNewTransaction({...newTransaction, category: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Pilih Kategori</option>
                    {user?.categories
                      ?.filter(cat => cat.type === newTransaction.type)
                      .map(category => (
                        <option key={category.name} value={category.name}>
                          {category.icon} {category.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={newTransaction.amount}
                    onChange={(e) => setNewTransaction({...newTransaction, amount: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="0.00"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Deskripsi</label>
                  <input
                    type="text"
                    value={newTransaction.description}
                    onChange={(e) => setNewTransaction({...newTransaction, description: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Deskripsi transaksi"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={newTransaction.date}
                    onChange={(e) => setNewTransaction({...newTransaction, date: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Metode Pembayaran</label>
                  <select
                    required
                    value={newTransaction.paymentMethod}
                    onChange={(e) => setNewTransaction({...newTransaction, paymentMethod: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="cash">Tunai</option>
                    <option value="bank">Transfer Bank</option>
                    <option value="e-wallet">E-Wallet</option>
                    <option value="debit-card">Kartu Debit</option>
                    <option value="credit-card">Kartu Kredit</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddTransaction(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Budget Modal */}
      {showBudgetModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-6">Atur Anggaran Bulanan</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Anggaran Bulanan</label>
                <input
                  type="number"
                  min="0"
                  step="10000"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Masukkan anggaran bulanan"
                />
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Rekomendasi berdasarkan pengeluaran:</h3>
                <p className="text-lg font-bold text-indigo-600">
                  {formatCurrency(stats.totalExpenses * 1.2)}
                </p>
                <p className="text-xs text-gray-500">(120% dari pengeluaran bulan ini)</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowBudgetModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleUpdateBudget}
                className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700"
              >
                Simpan Anggaran
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;