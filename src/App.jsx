import { useEffect, useState } from 'react'
import './App.css'
import PersonalFinanceLanding from './pages/LandingPage'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import RegistrationPage from './pages/RegistrationPage'
import { useAuthStore } from './store/useAuthStore'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase/config'
import LoginPage from './pages/LoginPages'
import ProtectedRoute from './component/ProtectedRoute'
import Dashboard from './pages/DashboardPage'
import { Toaster } from 'react-hot-toast'

function App() {
  const { setUser, clearUser, setLoading } = useAuthStore();
  const user = useAuthStore((state) => state.user);
  useEffect(() => {
    // Listen for auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        console.log("User is signed in:", user);
        // User is signed in
        try {
          // Get additional user data from Firestore
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          const userData = userDoc.exists() ? userDoc.data() : {};
          
          // Set user data in Zustand store
          setUser({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || userData.displayName || '',
            currency: userData.currency || 'IDR',
            monthlyBudget: userData.monthlyBudget || 0,
            categories: userData.categories || []
          });
        } catch (error) {
          console.error('Error fetching user data:', error);
          setUser({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || '',
            currency: 'IDR',
            monthlyBudget: 0,
            categories: []
          });
        }
      } else {
        // User is signed out
        clearUser();
      }
    });

    return () => unsubscribe();
  }, [setUser, clearUser, setLoading]);

  return (
    <>
    <Toaster position='top-right'/>
    <BrowserRouter>
    <Routes>
        <Route path="/" element={<PersonalFinanceLanding />} />
        {/* <Route path="/about" element={<About />} /> */}
        
         <Route 
        path="/login" 
        element={user ? <Navigate to="/dashboard" /> : <LoginPage />} 
      />
      <Route 
        path="/register" 
        element={user ? <Navigate to="/dashboard" /> : <RegistrationPage />} 
      />
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
      </Routes>
    </BrowserRouter>
    </>
  )
}

export default App
