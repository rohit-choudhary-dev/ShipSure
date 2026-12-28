import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './OrdersPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function OrdersPage() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState('');
    const [risk, setRisk] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) { navigate('/login'); return; }
        fetch(`${API_BASE}/orders/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(async (res) => {
                if (res.status === 401 || res.status === 403) { navigate('/login'); return null; }
                if (!res.ok) throw new Error('Could not load orders.');
                return res.json();
            })
            .then((data) => data && setOrders(Array.isArray(data) ? data : data.results || []))
            .catch((err) => setError(err.message));
    }, [navigate]);

    const shown = orders.filter((o) => {
        const matchSearch = !search || o.external_order_id.toLowerCase().includes(search.toLowerCase()) || (o.pincode || '').includes(search);
        const matchRisk = !risk || o.risk_level === risk;
        return matchSearch && matchRisk;
    });

    const money = (n) => '₹' + Number(n).toLocaleString('en-IN');

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    };

    return (
        <div className="orders-page">
            <header className="orders-topbar">
                <div className="orders-logo"><span className="orders-logo-icon">⛨</span> ShipSure</div>
                <nav className="orders-nav">
                    <a onClick={() => navigate('/dashboard')}>Dashboard</a>
                    <a className="active">Orders</a>
                    <a onClick={() => navigate('/upload')}>Upload</a>
                    <a onClick={() => navigate('/insights')}>Insights</a>
                </nav>
                <div className="orders-top-right">Seller · <button className="orders-logout" onClick={logout}>Log out</button></div>
            </header>

            <main className="orders-main">
                <h1>Orders</h1>
                <p className="orders-sub">All your orders with their risk level</p>

                <div className="orders-toolbar">
                    <input placeholder="Search by order ID or pincode" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <select value={risk} onChange={(e) => setRisk(e.target.value)}>
                        <option value="">All risk levels</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                    </select>
                </div>

                <section className="orders-panel">
                    {error && <p className="orders-empty">{error}</p>}
                    <table className="orders-table">
                        <thead>
                            <tr><th>Order</th><th>Customer</th><th>Pincode</th><th>Amount</th><th>Mode</th><th>Risk</th><th>Why it is risky</th></tr>
                        </thead>
                        <tbody>
                            {shown.length === 0 && (
                                <tr><td colSpan="7" className="orders-empty">No orders yet. Upload a CSV file to see orders here.</td></tr>
                            )}
                            {shown.map((o) => (
                                <tr key={o.id}>
                                    <td>#{o.external_order_id}</td>
                                    <td>{o.customer_name}</td>
                                    <td>{o.pincode} · {o.city}</td>
                                    <td>{money(o.order_amount)}</td>
                                    <td>{o.payment_method}</td>
                                    <td><span className={`orders-badge ${(o.risk_level || '').toLowerCase()}`}>{o.risk_percent ?? Math.round((o.risk_score || 0) * 100)}% {o.risk_level}</span></td>
                                    <td className="orders-why">{(o.reasons || []).join(', ')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            </main>
        </div>
    );
}