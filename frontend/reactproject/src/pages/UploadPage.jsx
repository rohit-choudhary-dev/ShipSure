import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './UploadPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function UploadPage() {
    const navigate = useNavigate();
    const [file, setFile] = useState(null);
    const [message, setMessage] = useState('');
    const [uploading, setUploading] = useState(false);

    const upload = async () => {
        const token = localStorage.getItem('access_token');
        if (!token) { navigate('/login'); return; }
        setUploading(true);
        setMessage('');
        const formData = new FormData();
        formData.append('file', file);
        try {
            const res = await fetch(`${API_BASE}/orders/upload_csv/`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}` },
                body: formData,
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Upload failed.');
            setMessage(`Done. ${data.created} new orders added, ${data.updated} updated.`);
            setTimeout(() => navigate('/dashboard'), 1200);
        } catch (err) {
            setMessage(err.message);
        } finally {
            setUploading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    };

    return (
        <div className="upload-page">
            <header className="upload-topbar">
                <div className="upload-logo"><span className="upload-logo-icon">⛨</span>ShipSure</div>
                <nav className="upload-nav">
                    <a onClick={() => navigate('/dashboard')}>Dashboard</a>
                    <a onClick={() => navigate('/orders')}>Orders</a>
                    <a className="active">Upload</a>
                    <a onClick={() => navigate('/insights')}>Insights</a>
                </nav>
                <div className="upload-top-right">Seller · <button className="upload-logout" onClick={logout}>Log out</button></div>
            </header>

            <main className="upload-main">
                <h1>Upload orders</h1>
                <p className="upload-sub">Upload your Meesho or Flipkart order file in CSV format</p>

                <section className="upload-box">
                    <div className="upload-icon">⬆</div>
                    <p className="upload-title">Choose a CSV file</p>
                    <p className="upload-hint">Maximum 500 orders in one file</p>
                    <label className="upload-choose">
                        Choose file
                        <input type="file" accept=".csv" hidden onChange={(e) => setFile(e.target.files[0])} />
                    </label>
                    {file && <p className="upload-file-name">Selected file: {file.name}</p>}
                    <button className="upload-btn" disabled={!file || uploading} onClick={upload}>
                        {uploading ? 'Uploading...' : 'Upload and check risk'}
                    </button>
                    {message && <p className="upload-message">{message}</p>}
                </section>

                <section className="upload-info">
                    <h2>What happens after upload?</h2>
                    <div className="upload-steps">
                        <div><strong>1</strong><p>Your orders are saved</p></div>
                        <div><strong>2</strong><p>Risk is checked for every order</p></div>
                        <div><strong>3</strong><p>Dashboard, Orders and Insights update</p></div>
                    </div>
                </section>
            </main>
        </div>
    );
}