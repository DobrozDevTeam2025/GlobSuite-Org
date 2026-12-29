import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Package,
  Layers,
  Share2,
  CheckCircle2,
  Shield,
  Search,
  Filter,
  Truck,
  Warehouse,
  Ship,
  Anchor,
  FileCheck2,
  Network,
  Receipt,
  Globe,
  Cpu,
  ArrowRight,
  Boxes,
  Grid,
  List
} from 'lucide-react';

export const ProductCatalogPage: React.FC = () => {
  const { user, portalType } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [allModules, setAllModules] = useState<any[]>([]);
  const [companies, setCompanies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'suites' | 'modules'>('suites');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isAllocateModalOpen, setIsAllocateModalOpen] = useState(false);
  const [allocForm, setAllocForm] = useState({
    recipient_company_id: '',
    allocated_licenses_quota: 10,
    can_redistribute: false,
    selected_modules: [] as string[],
  });

  const fetchData = async () => {
    try {
      const [prodRes, modRes, compRes] = await Promise.all([
        apiClient.get('/products/'),
        apiClient.get('/products/all-modules/'),
        apiClient.get('/companies/')
      ]);
      setProducts(prodRes.data.results || prodRes.data);
      setAllModules(modRes.data.results || []);
      setCompanies(compRes.data.results || compRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAllocateModal = (product: any) => {
    setSelectedProduct(product);
    const modCodes = (product.modules || []).map((m: any) => m.code);
    setAllocForm({
      recipient_company_id: companies[0]?.id ? String(companies[0].id) : '',
      allocated_licenses_quota: 10,
      can_redistribute: false,
      selected_modules: modCodes,
    });
    setIsAllocateModalOpen(true);
  };

  const handleModuleCheck = (code: string) => {
    setAllocForm(prev => {
      const exists = prev.selected_modules.includes(code);
      return {
        ...prev,
        selected_modules: exists
          ? prev.selected_modules.filter(c => c !== code)
          : [...prev.selected_modules, code]
      };
    });
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/products/allocate/', {
        recipient_company_id: parseInt(allocForm.recipient_company_id),
        product_id: selectedProduct.id,
        allocated_licenses_quota: allocForm.allocated_licenses_quota,
        allowed_modules: allocForm.selected_modules,
        can_redistribute: allocForm.can_redistribute,
      });
      alert(`Allocated ${allocForm.allocated_licenses_quota} licenses of ${selectedProduct.name} successfully.`);
      setIsAllocateModalOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Allocation failed');
    }
  };

  const categories = [
    { key: 'ALL', label: 'All Modules' },
    { key: 'Transport & Fleet', label: 'Transport & Fleet' },
    { key: 'Warehouse & Inventory', label: 'Warehouse & Inventory' },
    { key: 'Freight & Maritime', label: 'Freight & Forwarding' },
    { key: 'Port & Maritime', label: 'Port, TOS & Maritime' },
    { key: 'Customs & Trade', label: 'Customs & Trade' },
    { key: 'Supply Chain & Orders', label: 'SCM, OMS & 3PL' },
    { key: 'Billing & Finance', label: 'Billing & Finance' },
    { key: 'Portals & Tracking', label: 'Portals & Tracking' },
    { key: 'AI, IoT & Tech', label: 'AI, IoT & APIs' },
  ];

  const filteredModules = allModules.filter(m => {
    const matchesCategory = selectedCategory === 'ALL' || m.category === selectedCategory;
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.description && m.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const ALLOWED_VISIBLE_SUITES = ['GLOBSUITE_DMS', 'GLOBSUITE_FLEET', 'GLOBSUITE_OMS', 'GLOBSUITE_SCM', 'GLOBSUITE_LMS', 'GLOBSUITE_TMS', 'GLOBSUITE_WMS'];

  const filteredSuites = products.filter(p => {
    if (!ALLOWED_VISIBLE_SUITES.includes((p.code || '').toUpperCase())) {
      return false;
    }
    const matchesCategory =
      selectedCategory === 'ALL' ||
      p.category === selectedCategory ||
      (selectedCategory === 'Transport & Fleet' && p.category === 'Transportation & Fleet') ||
      (selectedCategory === 'Warehouse & Inventory' && p.category === 'Warehousing & Storage');
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getSuiteIcon = (code: string) => {
    const c = code.toUpperCase();
    if (c.includes('TMS')) return <Truck size={22} />;
    if (c.includes('WMS')) return <Warehouse size={22} />;
    if (c.includes('FMS')) return <Ship size={22} />;
    if (c.includes('MARITIME') || c.includes('TOS')) return <Anchor size={22} />;
    if (c.includes('CUSTOMS') || c.includes('TRADE')) return <FileCheck2 size={22} />;
    if (c.includes('SCM') || c.includes('OMS')) return <Network size={22} />;
    if (c.includes('BILLING') || c.includes('FINANCE')) return <Receipt size={22} />;
    if (c.includes('PORTAL')) return <Globe size={22} />;
    return <Cpu size={22} />;
  };

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>Loading Enterprise Products & 70 Modules...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              Products & Logistics Modules
            </h1>
            <span className="gs-badge gs-badge-info" style={{ fontSize: '13px', padding: '4px 10px' }}>
              70 Enterprise Modules
            </span>
          </div>
        </div>

        {/* Action Button: Manage Child User Modules */}
        {(user?.is_platform_admin || user?.is_company_admin) && (
          <button
            onClick={() => navigate('/rbac')}
            className="gs-btn gs-btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: 600 }}
          >
            <Shield size={18} />
            <span>Manage Child User Modules & RBAC</span>
            <ArrowRight size={16} />
          </button>
        )}
      </div>

      {/* Tabs & Search Controls */}
      <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          {/* View Mode Toggle */}
          <div style={{ display: 'flex', backgroundColor: 'var(--gs-hover-bg)', padding: '4px', borderRadius: '10px' }}>
            <button
              onClick={() => setActiveTab('suites')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: activeTab === 'suites' ? 'var(--gs-primary-blue)' : 'transparent',
                color: activeTab === 'suites' ? '#fff' : 'var(--gs-text-secondary)',
                transition: 'all 0.2s ease'
              }}
            >
              <Boxes size={16} />
              <span>Enterprise Product Suites</span>
            </button>
            <button
              onClick={() => setActiveTab('modules')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: activeTab === 'modules' ? 'var(--gs-primary-blue)' : 'transparent',
                color: activeTab === 'modules' ? '#fff' : 'var(--gs-text-secondary)',
                transition: 'all 0.2s ease'
              }}
            >
              <Grid size={16} />
              <span>All Modules Catalog</span>
            </button>
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', width: '320px', maxWidth: '100%' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
            <input
              type="text"
              placeholder="Search module or product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="gs-input"
              style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {categories.map(cat => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              style={{
                padding: '6px 12px',
                borderRadius: '20px',
                border: selectedCategory === cat.key ? '1px solid var(--gs-primary-blue)' : '1px solid var(--gs-border-color)',
                backgroundColor: selectedCategory === cat.key ? 'rgba(37, 99, 235, 0.1)' : 'transparent',
                color: selectedCategory === cat.key ? 'var(--gs-primary-blue)' : 'var(--gs-text-secondary)',
                fontSize: '12px',
                fontWeight: selectedCategory === cat.key ? 700 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* VIEW 1: ENTERPRISE PRODUCT SUITES */}
      {activeTab === 'suites' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '20px' }}>
          {filteredSuites.map(prod => (
            <div key={prod.id} className="gs-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '22px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(37, 99, 235, 0.12)',
                      color: 'var(--gs-primary-blue)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      {getSuiteIcon(prod.code)}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '17px', fontWeight: 700, margin: 0 }}>{prod.name.replace(/GlobSuite /gi, '')}</h3>
                      <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                        <code>{prod.code.replace(/^GLOBSUITE_/i, '')}</code> • v{prod.version}
                      </div>
                    </div>
                  </div>
                  <span className="gs-badge gs-badge-success">{prod.status}</span>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--gs-primary-blue)', fontWeight: 600, marginBottom: '8px' }}>
                  Category: {prod.category}
                </div>

                <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', lineHeight: 1.5, marginBottom: '18px' }}>
                  {prod.description}
                </p>

                {/* Modules in this Suite */}
                <div style={{ marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gs-text-secondary)' }}>
                      Included Modules:
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto', paddingRight: '4px' }}>
                    {(prod.modules || []).map((m: any) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '8px 12px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--gs-hover-bg)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          fontSize: '12px'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{m.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}><code>{m.code}</code></div>
                        </div>
                        <span className={`gs-badge ${m.is_core ? 'gs-badge-info' : 'gs-badge-warning'}`} style={{ fontSize: '10px' }}>
                          {m.is_core ? 'Core' : 'Add-on'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action */}
              <div style={{ borderTop: '1px solid var(--gs-border-color)', paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    const code = String(prod.code || '').toUpperCase();
                    if (code.includes('FMS') || code.includes('FREIGHT')) navigate('/freight');
                    else if (code.includes('DMS')) navigate('/dms');
                    else if (code.includes('LMS')) navigate('/lms');
                    else if (code.includes('FLEET')) navigate('/fms');
                    else if (code.includes('OMS')) navigate('/oms');
                    else if (code.includes('SCM')) navigate('/scm');
                    else if (code.includes('WMS')) navigate('/wms');
                    else if (code.includes('BOE') || code.includes('CUSTOMS')) navigate('/boe');
                    else navigate('/tms');
                  }}
                  className="gs-btn gs-btn-primary"
                  style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>Launch Workspace</span>
                  <ArrowRight size={13} />
                </button>
                {(user?.is_platform_admin || user?.company_role === 'MASTER_DIST_ADMIN' || user?.company_role === 'DIST_ADMIN') && (
                  <button
                    onClick={() => openAllocateModal(prod)}
                    className="gs-btn gs-btn-outline"
                    style={{ fontSize: '12px', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Share2 size={14} />
                    <span>Allocate Quota</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW 2: COMPLETE 70 MODULES CATALOG */}
      {activeTab === 'modules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '14px', color: 'var(--gs-text-secondary)' }}>
              Showing <strong>{filteredModules.length}</strong> of <strong>{allModules.length}</strong> logistics modules
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
            {filteredModules.map((m, index) => (
              <div
                key={m.id || index}
                className="gs-card"
                style={{
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  borderLeft: m.is_core ? '4px solid var(--gs-primary-blue)' : '4px solid var(--gs-accent-orange, #f59e0b)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                    <h4 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>{m.name}</h4>
                    <span className={`gs-badge ${m.is_core ? 'gs-badge-info' : 'gs-badge-warning'}`} style={{ fontSize: '10px' }}>
                      {m.is_core ? 'Core Module' : 'Add-on'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    <code style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', backgroundColor: 'var(--gs-hover-bg)' }}>
                      {m.code}
                    </code>
                    <span style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>• {m.category}</span>
                  </div>

                  <p style={{ fontSize: '12.5px', color: 'var(--gs-text-secondary)', lineHeight: 1.45, margin: 0 }}>
                    {m.description?.replace(/\[.*?\]\s*/, '') || 'Enterprise logistics capability.'}
                  </p>
                </div>

                <div style={{ borderTop: '1px solid var(--gs-border-color)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                    Suite: <strong>{(m.product_code || m.product_name || 'Standard').replace(/^GLOBSUITE_/i, '').replace(/_/g, ' ')}</strong>
                  </span>
                  <span className="gs-badge gs-badge-success" style={{ fontSize: '10px' }}>Active</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Allocation Modal */}
      {isAllocateModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="gs-card" style={{ width: '600px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Allocate Software Suite</h3>
                <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                  Product: <strong>{selectedProduct?.name?.replace(/GlobSuite /gi, '')}</strong>
                </p>
              </div>
              <button onClick={() => setIsAllocateModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '6px 10px' }}>
                ✕
              </button>
            </div>

            <form onSubmit={handleAllocateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="gs-label">Recipient Child Company</label>
                <select
                  className="gs-input"
                  value={allocForm.recipient_company_id}
                  onChange={e => setAllocForm({ ...allocForm, recipient_company_id: e.target.value })}
                  required
                >
                  <option value="">Select Child Company</option>
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.company_type?.name || 'Company'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="gs-label">License Quota Count</label>
                <input
                  type="number"
                  min="1"
                  max="10000"
                  className="gs-input"
                  value={allocForm.allocated_licenses_quota}
                  onChange={e => setAllocForm({ ...allocForm, allocated_licenses_quota: parseInt(e.target.value) || 1 })}
                  required
                />
              </div>

              <div>
                <label className="gs-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={allocForm.can_redistribute}
                    onChange={e => setAllocForm({ ...allocForm, can_redistribute: e.target.checked })}
                  />
                  <span>Allow Downstream Redistribution (Sub-Distribution Tier)</span>
                </label>
              </div>

              <div>
                <label className="gs-label" style={{ marginBottom: '8px' }}>
                  Authorized Modules for Recipient:
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', padding: '8px', border: '1px solid var(--gs-border-color)', borderRadius: '8px' }}>
                  {(selectedProduct?.modules || []).map((m: any) => (
                    <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={allocForm.selected_modules.includes(m.code)}
                        onChange={() => handleModuleCheck(m.code)}
                      />
                      <span><strong>{m.name}</strong> <code>{m.code}</code></span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                <button type="button" onClick={() => setIsAllocateModalOpen(false)} className="gs-btn gs-btn-outline">
                  Cancel
                </button>
                <button type="submit" className="gs-btn gs-btn-primary">
                  Confirm Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
