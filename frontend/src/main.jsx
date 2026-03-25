import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './styles/global.css';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <App />
                <Toaster
                    position="top-right"
                    toastOptions={{
                        style: {
                            background: '#1a1a2e',
                            color: '#f1f5f9',
                            border: '1px solid rgba(255,255,255,0.1)',
                            fontFamily: 'Inter, sans-serif',
                            borderRadius: '12px',
                        },
                        success: { iconTheme: { primary: '#22c55e', secondary: '#f1f5f9' } },
                        error: { iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' } },
                    }}
                />
            </AuthProvider>
        </BrowserRouter>
    </React.StrictMode>
);
