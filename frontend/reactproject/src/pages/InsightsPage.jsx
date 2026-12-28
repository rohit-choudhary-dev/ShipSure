import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './InsightsPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function InsightsPage() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (!token) { navigate('/login'); return; }
        fetch(`${API_BASE}/orders/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(async (res) => {
                if (res.status === 401 || res.status === 403) { navigate('/login'); return null; }
                if (!res.ok) throw new Error('Could not load insights.');
                return res.json();
            })
            .then((data) => data && setOrders(Array.isArray(data) ? data : data.results || []))
            .catch((err) => setError(err.message));
    }, [navigate]);

    const group = (key) => {
        const map = {};
        orders.forEach((o) => {
            const name = o[key] || 'Unknown';
            if (!map[name]) map[name] = { name, total: 0, high: 0 };
            map[name].total += 1;
            if (o.risk_level === 'HIGH') map[name].high += 1;
        });
        return Object.values(map)
            .map((g) => ({ ...g, rate: Math.round((g.high * 100) / g.total) }))
            .sort((a, b) => b.rate - a.rate)
            .slice(0, 5);
    };

    const reasons = {};
    orders.forEach((o) => (o.reasons || []).forEach((r) => { reasons[r] = (reasons[r] || 0) + 1; }));
    const topReasons = Object.entries(reasons).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const barColor = (rate) => (rate >= 40 ? '#b91c1c' : rate >= 20 ? '#f59e0b' : '#10b981');

    const List = ({ items }) => (
        items.length === 0 ? <p className="insights-empty">No data yet.</p> :
            items.map((g) => (
                <div className="insights-row" key={g.name}>
                    <span>{g.name}</span>
                    <div className="insights-track">
                        <div className="insights-bar" style={{ width: `${g.rate}%`, background: barColor(g.rate) }} />
                    </div>
                    <b>{g.rate}%</b>
                </div>
            ))
    );

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    };

    return (
        <div className="insights-page">
            <header className="insights-topbar">
                <div className="insights-logo"><span className="insights-logo-icon">⛨</span>ShipSure</div>
                <nav className="insights-nav">
                    <a onClick={() => navigate('/dashboard')}>Dashboard</a>
                    <a onClick={() => navigate('/orders')}>Orders</a>
                    <a onClick={() => navigate('/upload')}>Upload</a>
                    <a className="active">Insights</a>
                </nav>
                <div className="insights-top-right">Seller · <button className="insights-logout" onClick={logout}>Log out</button></div>
            </header>

            <main className="insights-main">
                <h1>Insights</h1>
                <p className="insights-sub">Why returns are happening</p>
                {error && <p className="insights-empty">{error}</p>}

                <section className="insights-grid">
                    <div className="insights-panel">
                        <h2>High-risk orders by pincode</h2>
                        <List items={group('pincode')} />
                    </div>
                    <div className="insights-panel">
                        <h2>COD vs prepaid</h2>
                        <List items={group('payment_method')} />
                    </div>
                    <div className="insights-panel">
                        <h2>High-risk orders by category</h2>
                        <List items={group('product_category')} />
                    </div>
                    <div className="insights-panel">
                        <h2>Top reasons for risk</h2>
                        {topReasons.length === 0 && <p className="insights-empty">No data yet.</p>}
                        {topReasons.map(([reason, count]) => (
                            <p className="insights-reason" key={reason}>{reason} · {count} orders</p>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}