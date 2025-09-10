import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
const PersonalFinanceLanding = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
  }, []);

    const navigate = useNavigate();
  const navigateToRegister = () => {
    navigate('/register');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-4 rounded-2xl">
      {/* Header */}
      <header className="w-full max-w-6xl py-6 flex justify-between items-center">
        <div className="flex items-center">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-indigo-900">FinTrack</h1>
        </div>
        <nav className="hidden md:flex space-x-8">
          <a href="#features" className="text-indigo-700 hover:text-indigo-900 font-medium">Fitur</a>
          <a href="#how-it-works" className="text-indigo-700 hover:text-indigo-900 font-medium">Cara Kerja</a>
          <a href="#testimonials" className="text-indigo-700 hover:text-indigo-900 font-medium">Testimoni</a>
        </nav>
        <button onClick={navigateToRegister} className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-5 rounded-lg transition duration-300">
          Mulai Sekarang
        </button>
      </header>

      {/* Hero Section */}
      <main className="flex flex-col items-center justify-center text-center py-16 md:py-24 max-w-4xl">
        <div className={`transition-all duration-700 transform ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-indigo-900 mb-6">
            Kelola Keuangan Pribadi dengan Mudah
          </h1>
          <p className="text-lg md:text-xl text-indigo-700 mb-10 max-w-2xl mx-auto">
            FinTrack membantu Anda melacak pemasukan dan pengeluaran, mengatur anggaran, dan mencapai tujuan finansial dengan lebih baik.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-8 rounded-lg text-lg transition duration-300 shadow-lg">
              Coba Gratis
            </button>
            <button className="border border-indigo-600 text-indigo-600 hover:bg-indigo-50 font-medium py-3 px-8 rounded-lg text-lg transition duration-300">
              Pelajari Lebih Lanjut
            </button>
          </div>
        </div>

        {/* App Preview */}
        <div className={`mt-16 bg-white p-6 rounded-xl shadow-xl transition-all duration-1000 delay-300 transform ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Ringkasan Keuangan</h3>
            <span className="text-sm text-gray-500">September 2023</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-700">Pemasukan</p>
              <p className="text-2xl font-bold text-blue-900">Rp 8.500.000</p>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-sm text-red-700">Pengeluaran</p>
              <p className="text-2xl font-bold text-red-900">Rp 5.200.000</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-green-700">Saldo</p>
              <p className="text-2xl font-bold text-green-900">Rp 3.300.000</p>
            </div>
          </div>
          <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600" style={{ width: '65%' }}></div>
          </div>
          <p className="text-sm text-gray-600 mt-2">65% dari anggaran bulanan</p>
        </div>
      </main>

      {/* Features Section */}
      <section id="features" className="w-full max-w-6xl py-16">
        <h2 className="text-3xl font-bold text-center text-indigo-900 mb-12">Fitur Unggulan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: '📊',
              title: 'Laporan Keuangan',
              description: 'Visualisasi data keuangan Anda dengan grafik dan statistik yang mudah dipahami.'
            },
            {
              icon: '💰',
              title: 'Anggaran Bulanan',
              description: 'Atur anggaran untuk berbagai kategori dan pantau pengeluaran Anda.'
            },
            {
              icon: '🎯',
              title: 'Tujuan Finansial',
              description: 'Tetapkan tujuan keuangan dan lacak progres Anda mencapainya.'
            }
          ].map((feature, index) => (
            <div key={index} className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition duration-300">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold text-indigo-900 mb-2">{feature.title}</h3>
              <p className="text-gray-700">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-6xl py-8 mt-8 border-t border-indigo-200">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center mb-4 md:mb-0">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-lg font-bold text-indigo-900">FinTrack</span>
          </div>
          <div className="flex space-x-6">
            <a href="#" className="text-indigo-700 hover:text-indigo-900">Syarat & Ketentuan</a>
            <a href="#" className="text-indigo-700 hover:text-indigo-900">Privasi</a>
            <a href="#" className="text-indigo-700 hover:text-indigo-900">Kontak</a>
          </div>
        </div>
        <p className="text-center text-gray-600 mt-6">© 2023 FinTrack. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default PersonalFinanceLanding;