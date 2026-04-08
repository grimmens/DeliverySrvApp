import { useState } from 'react';
import 'devextreme/dist/css/dx.light.css';
import './App.css';
import MenuItemsPage from './pages/MenuItemsPage';
import ToppingsPage from './pages/ToppingsPage';
import SidesPage from './pages/SidesPage';
import AllergensPage from './pages/AllergensPage';

const tabs = [
    { key: 'menu', label: 'Menu Items' },
    { key: 'toppings', label: 'Toppings' },
    { key: 'sides', label: 'Sides' },
    { key: 'allergens', label: 'Allergens' },
];

function App() {
    const [activeTab, setActiveTab] = useState('menu');

    return (
        <div>
            <h1>Delivery Service - Admin</h1>
            <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderBottom: '2px solid #ddd' }}>
                {tabs.map(tab => (
                    <button
                        key={tab.key}
                        onClick={() => setActiveTab(tab.key)}
                        style={{
                            padding: '10px 24px',
                            border: 'none',
                            borderBottom: activeTab === tab.key ? '3px solid #337ab7' : '3px solid transparent',
                            background: 'none',
                            cursor: 'pointer',
                            fontWeight: activeTab === tab.key ? 600 : 400,
                            fontSize: 15,
                            color: activeTab === tab.key ? '#337ab7' : '#666',
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>
            {activeTab === 'menu' && <MenuItemsPage />}
            {activeTab === 'toppings' && <ToppingsPage />}
            {activeTab === 'sides' && <SidesPage />}
            {activeTab === 'allergens' && <AllergensPage />}
        </div>
    );
}

export default App;
