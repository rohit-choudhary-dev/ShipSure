import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './DashboardPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function DashboardPage() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    const load = () => {
        const token = localStorage.getItem('access_token');
        if (!token) { navigate('/login'); return; }
        fetch(`${API_BASE}/orders/summary/`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (res) => {
                if (res.status === 401 || res.status === 403) { navigate('/login'); return null; }
                if (!res.ok) throw new Error('Could not load data');
                return res.json();
            })
            .then((d) => d && setData(d))
            .catch(() => setError('Could not load data from server. Is the backend running?'));
    };

    useEffect(load, [navigate]);

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    };

    const act = async (id, action) => {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${API_BASE}/orders/${id}/take_action/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ action_taken: action }),
        });
        if (!res.ok) {
            alert('Action failed. Backend check karo.');
            return;
        }
        load();
    };

    if (error) return <div className="dash-msg">{error}</div>;
    if (!data) return <div className="dash-msg">Loading...</div>;

    const total = Math.max(1, data.total_orders || 0);
    const highPct = Math.round(((data.high_risk || 0) / total) * 100);
    const medPct = Math.round(((data.medium_risk || 0) / total) * 100);
    const lowPct = Math.max(0, 100 - highPct - medPct);
    const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
    const barColor = (r) => (r >= 25 ? '#b91c1c' : r >= 12 ? '#f59e0b' : '#10b981');
    const highRiskOrders = data.recent_high_risk || [];

    return (
        <div className="dash">
            <header className="topbar">
                <div className="logo"><span className="logo-icon">⛨</span>ShipSure</div>
                <nav>
                    <a className="active">Dashboard</a>
                    <a onClick={() => navigate('/orders')}>Orders</a>
                    <a onClick={() => navigate('/upload')}>Upload</a>
                    <a onClick={() => navigate('/insights')}>Insights</a>
                </nav>
                <div className="top-right">Seller · <button className="logout" onClick={logout}>Log out</button></div>
            </header>

            <main className="dash-main">
                <div className="page-head">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Last 30 days · Meesho and Flipkart orders</p>
                    </div>
                    <button className="upload-btn" onClick={() => navigate('/upload')}>Upload orders (CSV)</button>
                </div>

                <section className="cards">
                    <div className="card"><span>Total orders</span><strong>{(data.total_orders || 0).toLocaleString('en-IN')}</strong></div>
                    <div className="card"><span>High-risk orders</span><strong className="red">{(data.high_risk || 0).toLocaleString('en-IN')}</strong></div>
                    <div className="card"><span>Estimated money saved</span><strong className="green">{money(data.estimated_money_saved)}</strong></div>
                </section>

                <section className="row">
                    <div className="panel">
                        <div className="donut-wrap">
                            <div className="donut" style={{ background: `conic-gradient(#b91c1c 0 ${highPct}%, #f59e0b ${highPct}% ${highPct + medPct}%, #10b981 ${highPct + medPct}% 100%)` }}>
                                <div className="donut-hole">Risk mix</div>
                            </div>
                            <ul className="legend">
                                <li><i className="sq red-bg" />High risk · {highPct}%</li>
                                <li><i className="sq amber-bg" />Medium risk · {medPct}%</li>
                                <li><i className="sq green-bg" />Low risk · {lowPct}%</li>
                            </ul>
                        </div>
                    </div>

                    <div className="panel">
                        <h2>Return rate by pincode</h2>
                        {(!data.pincode_rates || data.pincode_rates.length === 0) && <p className="empty">No orders yet.</p>}
                        {(data.pincode_rates || []).map((p) => (
                            <div className="pin-row" key={p.pincode}>
                                <span>{p.pincode} · {p.city}</span>
                                <div className="pin-track"><div className="pin-bar" style={{ width: `${p.rate}%`, background: barColor(p.rate) }} /></div>
                                <b>{p.rate}%</b>
                            </div>
                        ))}
                    </div>
                </section>

                <section className="panel table-panel">
                    <h2>High-risk orders to confirm before shipping</h2>
                    {highRiskOrders.length === 0 && <p className="empty">No high-risk orders.</p>}
                    {highRiskOrders.length > 0 && (
                        <table>
                            <thead><tr><th>Order</th><th>Pincode</th><th>Amount</th><th>Mode</th><th>Risk</th><th>Why it is risky</th><th>Action</th></tr></thead>
                            <tbody>
                                {highRiskOrders.map((o) => (
                                    <tr key={o.id}>
                                        <td><a style={{ cursor: 'pointer', color: '#b91c1c', fontWeight: 700 }} onClick={() => navigate(`/orders/${o.id}`)}>#{o.external_order_id}</a></td>
                                        <td>{o.pincode} · {o.city}</td>
                                        <td>{money(o.order_amount)}</td>
                                        <td>{o.payment_method}</td>
                                        <td><span className="badge">{o.risk_percent}% High</span></td>
                                        <td className="why">{(o.reasons || []).join(', ')}</td>
                                        <td>
                                            <button className="action-btn" onClick={() => act(o.id, 'CONFIRMED')}>Confirm by call</button>{' '}&nbsp;&nbsp;<button className="action-btn" onClick={() => act(o.id, 'CANCELLED')}>Cancel</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>
            </main>
        </div>
    );
}