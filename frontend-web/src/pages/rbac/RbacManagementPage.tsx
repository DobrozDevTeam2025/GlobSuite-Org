import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Shield,
  ShieldCheck,
  Users,
  Key,
  Layers,
  Search,
  CheckCircle2,
  AlertCircle,
  Check,
  X,
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  Sparkles,
  Sliders,
  RotateCcw,
  Building2,
  Save
} from 'lucide-react';

export const RbacManagementPage: React.FC = () => {
  const { user, portalType } = useAuth();
  const [activeTab, setActiveTab] = useState<'child_users' | 'roles' | 'permissions'>('child_users');
  const [loading, setLoading] = useState(true);

  // Data states
  const [childUsers, setChildUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [allModules, setAllModules] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);

  // Search & Filter
  const [userSearch, setUserSearch] = useState('');
  const [roleSearch, setRoleSearch] = useState('');
  const [permSearch, setPermSearch] = useState('');

  // Selected User Module Modal
  const [isModuleModalOpen, setIsModuleModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userSelectedModules, setUserSelectedModules] = useState<string[]>([]);
  const [moduleModalCategory, setModuleModalCategory] = useState<string>('ALL');
  const [moduleModalSearch, setModuleModalSearch] = useState('');
  const [savingModules, setSavingModules] = useState(false);

  // Selected User Role Modal
  const [isUserRoleModalOpen, setIsUserRoleModalOpen] = useState(false);
  const [userSelectedRoleIds, setUserSelectedRoleIds] = useState<number[]>([]);
  const [savingUserRoles, setSavingUserRoles] = useState(false);

  // Create / Edit Role Modal
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    code: '',
    description: '',
    permission_ids: [] as number[],
  });
  const [savingRole, setSavingRole] = useState(false);

  // Fetch all initial data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes, modsRes, permsRes] = await Promise.all([
        apiClient.get('/roles/child-users/'),
        apiClient.get('/roles/'),
        apiClient.get('/products/all-modules/'),
        apiClient.get('/roles/permissions/')
      ]);

      setChildUsers(usersRes.data.results || []);
      setRoles(rolesRes.data.results || rolesRes.data || []);
      setAllModules(modsRes.data.results || []);
      setPermissions(permsRes.data.results || permsRes.data || []);
    } catch (err) {
      console.error('Error fetching RBAC data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Preset Configurations for Modules
  const applyPreset = (presetName: string) => {
    if (presetName === 'ALL') {
      setUserSelectedModules(allModules.map(m => m.code));
    } else if (presetName === 'CLEAR') {
      setUserSelectedModules([]);
    } else if (presetName === 'TMS') {
      const tmsCodes = allModules
        .filter(m => m.category === 'Transport & Fleet')
        .map(m => m.code);
      setUserSelectedModules(Array.from(new Set([...tmsCodes, 'REALTIME_SHIPMENT_TRACKING', 'SHIPMENT_TRACKING_PORTAL'])));
    } else if (presetName === 'WMS') {
      const wmsCodes = allModules
        .filter(m => m.category === 'Warehouse & Inventory')
        .map(m => m.code);
      setUserSelectedModules(wmsCodes);
    } else if (presetName === 'CUSTOMS') {
      const customsCodes = allModules
        .filter(m => m.category === 'Customs & Trade')
        .map(m => m.code);
      setUserSelectedModules(customsCodes);
    } else if (presetName === 'FORWARDING') {
      const fwdCodes = allModules
        .filter(m => m.category === 'Freight & Maritime' || m.category === 'Port & Maritime')
        .map(m => m.code);
      setUserSelectedModules(fwdCodes);
    } else if (presetName === 'FINANCE') {
      const finCodes = allModules
        .filter(m => m.category === 'Billing & Finance')
        .map(m => m.code);
      setUserSelectedModules(finCodes);
    } else if (presetName === 'DRIVER') {
      setUserSelectedModules(['DRIVER_MOBILE_APP', 'ELECTRONIC_POD', 'DELIVERY_MGMT', 'LAST_MILE_APP', 'IOT_GPS_TRACKING']);
    }
  };

  // Open Module Config Modal
  const openModuleConfig = (targetUser: any) => {
    setSelectedUser(targetUser);
    setUserSelectedModules(targetUser.allowed_modules || targetUser.effective_modules || []);
    setModuleModalCategory('ALL');
    setModuleModalSearch('');
    setIsModuleModalOpen(true);
  };

  // Save Modules for Child User
  const handleSaveUserModules = async () => {
    if (!selectedUser) return;
    setSavingModules(true);
    try {
      const res = await apiClient.post(`/roles/child-users/${selectedUser.id}/modules/`, {
        allowed_modules: userSelectedModules
      });
      alert(res.data.message || 'Updated modules successfully!');
      setIsModuleModalOpen(false);
      // Refresh list
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update user modules.');
    } finally {
      setSavingModules(false);
    }
  };

  // Open Role Assignment Modal
  const openRoleAssignment = (targetUser: any) => {
    setSelectedUser(targetUser);
    const assignedIds = (targetUser.assigned_roles || []).map((r: any) => r.id);
    setUserSelectedRoleIds(assignedIds);
    setIsUserRoleModalOpen(true);
  };

  // Save Assigned Roles for User
  const handleSaveUserRoles = async () => {
    if (!selectedUser) return;
    setSavingUserRoles(true);
    try {
      const res = await apiClient.post(`/roles/child-users/${selectedUser.id}/roles/`, {
        role_ids: userSelectedRoleIds
      });
      alert(res.data.message || 'Roles updated successfully!');
      setIsUserRoleModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update user roles.');
    } finally {
      setSavingUserRoles(false);
    }
  };

  // Open Role Create/Edit Modal
  const openRoleModal = (roleToEdit?: any) => {
    if (roleToEdit) {
      setEditingRole(roleToEdit);
      setRoleForm({
        name: roleToEdit.name,
        code: roleToEdit.code,
        description: roleToEdit.description || '',
        permission_ids: (roleToEdit.permissions || []).map((p: any) => p.id),
      });
    } else {
      setEditingRole(null);
      setRoleForm({
        name: '',
        code: '',
        description: '',
        permission_ids: [],
      });
    }
    setIsRoleModalOpen(true);
  };

  // Save Role
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRole(true);
    try {
      if (editingRole) {
        await apiClient.put(`/roles/${editingRole.id}/`, roleForm);
        alert('Role updated successfully.');
      } else {
        await apiClient.post('/roles/', roleForm);
        alert('Custom role created successfully.');
      }
      setIsRoleModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to save role.');
    } finally {
      setSavingRole(false);
    }
  };

  // Delete Role
  const handleDeleteRole = async (roleId: number, roleName: string) => {
    if (!confirm(`Are you sure you want to delete role "${roleName}"?`)) return;
    try {
      await apiClient.delete(`/roles/${roleId}/`);
      alert('Role deleted successfully.');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to delete role.');
    }
  };

  // Categories list
  const moduleCategories = [
    'ALL',
    'Transport & Fleet',
    'Warehouse & Inventory',
    'Freight & Maritime',
    'Port & Maritime',
    'Customs & Trade',
    'Supply Chain & Orders',
    'Billing & Finance',
    'Portals & Tracking',
    'AI, IoT & Tech'
  ];

  // Filtered Users
  const filteredUsers = childUsers.filter(u => {
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.company_name && u.company_name.toLowerCase().includes(q)) ||
      (u.company_role && u.company_role.toLowerCase().includes(q))
    );
  });

  // Filtered Roles
  const filteredRoles = roles.filter(r => {
    const q = roleSearch.toLowerCase();
    return (
      r.name.toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q) ||
      (r.description && r.description.toLowerCase().includes(q))
    );
  });

  // Filtered Modules in Modal
  const modalFilteredModules = allModules.filter(m => {
    const matchesCat = moduleModalCategory === 'ALL' || m.category === moduleModalCategory;
    const matchesQ =
      m.name.toLowerCase().includes(moduleModalSearch.toLowerCase()) ||
      m.code.toLowerCase().includes(moduleModalSearch.toLowerCase());
    return matchesCat && matchesQ;
  });

  if (loading) {
    return <div style={{ padding: '60px', textAlign: 'center', color: 'var(--gs-text-secondary)' }}>Loading RBAC & Access Control System...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
              RBAC & Access Control Engine
            </h1>
            <span className="gs-badge gs-badge-primary" style={{ fontSize: '13px', padding: '4px 10px' }}>
              Enterprise Grade
            </span>
          </div>
        </div>

        {/* Global Quick Stats */}
        <div style={{ display: 'flex', gap: '12px' }}>
          <div className="gs-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Users size={18} style={{ color: 'var(--gs-primary-blue)' }} />
            <div>
              <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>CHILD USERS</div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{childUsers.length}</div>
            </div>
          </div>
          <div className="gs-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ShieldCheck size={18} style={{ color: '#10b981' }} />
            <div>
              <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>ACTIVE ROLES</div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{roles.length}</div>
            </div>
          </div>
          <div className="gs-card" style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={18} style={{ color: '#f59e0b' }} />
            <div>
              <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', fontWeight: 600 }}>MODULES</div>
              <div style={{ fontSize: '16px', fontWeight: 800 }}>{allModules.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--gs-border-color)', gap: '8px' }}>
        <button
          onClick={() => setActiveTab('child_users')}
          style={{
            padding: '12px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: activeTab === 'child_users' ? 700 : 500,
            color: activeTab === 'child_users' ? 'var(--gs-primary-blue)' : 'var(--gs-text-secondary)',
            borderBottom: activeTab === 'child_users' ? '3px solid var(--gs-primary-blue)' : '3px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Users size={18} />
          <span>Child User Module Management</span>
        </button>

        <button
          onClick={() => setActiveTab('roles')}
          style={{
            padding: '12px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: activeTab === 'roles' ? 700 : 500,
            color: activeTab === 'roles' ? 'var(--gs-primary-blue)' : 'var(--gs-text-secondary)',
            borderBottom: activeTab === 'roles' ? '3px solid var(--gs-primary-blue)' : '3px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Shield size={18} />
          <span>Enterprise Roles Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('permissions')}
          style={{
            padding: '12px 20px',
            border: 'none',
            background: 'none',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: activeTab === 'permissions' ? 700 : 500,
            color: activeTab === 'permissions' ? 'var(--gs-primary-blue)' : 'var(--gs-text-secondary)',
            borderBottom: activeTab === 'permissions' ? '3px solid var(--gs-primary-blue)' : '3px solid transparent',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Key size={18} />
          <span>Granular Permissions Directory</span>
        </button>
      </div>

      {/* TAB 1: CHILD USERS & MODULE ENTITLEMENTS */}
      {activeTab === 'child_users' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Search bar */}
          <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '380px', maxWidth: '100%' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                placeholder="Search by username, email, company, or role..."
                value={userSearch}
                onChange={e => setUserSearch(e.target.value)}
                className="gs-input"
                style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
              />
            </div>
            <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
              Showing <strong>{filteredUsers.length}</strong> child users
            </div>
          </div>

          {/* Users Table */}
          <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--gs-hover-bg)', textAlign: 'left', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    <th style={{ padding: '14px 16px' }}>User & Email</th>
                    <th style={{ padding: '14px 16px' }}>Company Organization</th>
                    <th style={{ padding: '14px 16px' }}>Assigned RBAC Roles</th>
                    <th style={{ padding: '14px 16px' }}>Active Modules</th>
                    <th style={{ padding: '14px 16px' }}>Status</th>
                    <th style={{ padding: '14px 16px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 700, fontSize: '14px' }}>{u.username}</div>
                        <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>{u.email}</div>
                        {u.is_platform_admin && (
                          <span className="gs-badge gs-badge-primary" style={{ fontSize: '10px', marginTop: '4px' }}>
                            Sovereign Root Admin
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{u.company_name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>Role: {u.company_role}</div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {(u.assigned_roles || []).map((r: any) => (
                            <span key={r.id} className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                              {r.name}
                            </span>
                          ))}
                          {(!u.assigned_roles || u.assigned_roles.length === 0) && (
                            <span style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>No role assigned</span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            className="gs-badge"
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              backgroundColor: u.allowed_modules_count > 30 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(37, 99, 235, 0.15)',
                              color: u.allowed_modules_count > 30 ? '#10b981' : 'var(--gs-primary-blue)'
                            }}
                          >
                            {u.allowed_modules_count} / {allModules.length} Modules
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span className={`gs-badge ${u.is_active ? 'gs-badge-success' : 'gs-badge-danger'}`} style={{ fontSize: '11px' }}>
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => openModuleConfig(u)}
                            className="gs-btn gs-btn-primary"
                            style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Sliders size={14} />
                            <span>Configure Modules</span>
                          </button>
                          <button
                            onClick={() => openRoleAssignment(u)}
                            className="gs-btn gs-btn-outline"
                            style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            <Shield size={14} />
                            <span>Roles</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ENTERPRISE ROLES MATRIX */}
      {activeTab === 'roles' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Header Controls */}
          <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ position: 'relative', width: '340px', maxWidth: '100%' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                placeholder="Search roles..."
                value={roleSearch}
                onChange={e => setRoleSearch(e.target.value)}
                className="gs-input"
                style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
              />
            </div>

            <button
              onClick={() => openRoleModal()}
              className="gs-btn gs-btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}
            >
              <Plus size={16} />
              <span>Create Custom Role</span>
            </button>
          </div>

          {/* Roles Cards Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '18px' }}>
            {filteredRoles.map(r => (
              <div key={r.id} className="gs-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0 }}>{r.name}</h3>
                      <code style={{ fontSize: '12px', color: 'var(--gs-primary-blue)', marginTop: '2px', display: 'inline-block' }}>
                        {r.code}
                      </code>
                    </div>
                    <span className={`gs-badge ${r.is_system ? 'gs-badge-info' : 'gs-badge-warning'}`} style={{ fontSize: '10px' }}>
                      {r.is_system ? 'System Role' : 'Custom'}
                    </span>
                  </div>

                  <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', lineHeight: 1.45, marginBottom: '14px' }}>
                    {r.description || 'Pre-configured enterprise role profile.'}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                    <Key size={14} style={{ color: 'var(--gs-primary-blue)' }} />
                    <span>Granted Permissions: <strong>{r.permissions?.length || 0}</strong></span>
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--gs-border-color)', paddingTop: '12px', display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  <button
                    onClick={() => openRoleModal(r)}
                    className="gs-btn gs-btn-outline"
                    style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <Edit2 size={13} />
                    <span>Edit Permissions</span>
                  </button>
                  {!r.is_system && (
                    <button
                      onClick={() => handleDeleteRole(r.id, r.name)}
                      className="gs-btn gs-btn-outline"
                      style={{ fontSize: '12px', padding: '6px 10px', color: '#ef4444' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: GRANULAR PERMISSIONS DIRECTORY */}
      {activeTab === 'permissions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="gs-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '380px', maxWidth: '100%' }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
              <input
                type="text"
                placeholder="Search permissions by code, name or category..."
                value={permSearch}
                onChange={e => setPermSearch(e.target.value)}
                className="gs-input"
                style={{ paddingLeft: '36px', height: '38px', fontSize: '13px' }}
              />
            </div>
            <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)' }}>
              Total Permissions: <strong>{permissions.length}</strong>
            </div>
          </div>

          <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="gs-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--gs-hover-bg)', textAlign: 'left', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>
                  <th style={{ padding: '12px 16px' }}>Permission Code</th>
                  <th style={{ padding: '12px 16px' }}>Category</th>
                  <th style={{ padding: '12px 16px' }}>Display Name</th>
                  <th style={{ padding: '12px 16px' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {permissions
                  .filter(p =>
                    p.code.toLowerCase().includes(permSearch.toLowerCase()) ||
                    p.name.toLowerCase().includes(permSearch.toLowerCase()) ||
                    p.category.toLowerCase().includes(permSearch.toLowerCase())
                  )
                  .map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--gs-border-color)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <code style={{ fontSize: '12px', color: 'var(--gs-primary-blue)', fontWeight: 600 }}>{p.code}</code>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>{p.category}</span>
                      </td>
                      <td style={{ padding: '12px 16px', fontWeight: 600, fontSize: '13px' }}>{p.name}</td>
                      <td style={{ padding: '12px 16px', fontSize: '12px', color: 'var(--gs-text-secondary)' }}>{p.description}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: CONFIGURE MODULES FOR CHILD USER */}
      {isModuleModalOpen && selectedUser && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div className="gs-card" style={{ width: '850px', maxWidth: '100%', maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '24px' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', borderBottom: '1px solid var(--gs-border-color)', paddingBottom: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={22} style={{ color: 'var(--gs-primary-blue)' }} />
                  <h3 style={{ fontSize: '19px', fontWeight: 800, margin: 0 }}>Configure Module Entitlements</h3>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
                  User: <strong>{selectedUser.username}</strong> ({selectedUser.email}) • Company: <strong>{selectedUser.company_name}</strong>
                </div>
              </div>
              <button onClick={() => setIsModuleModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '6px 10px' }}>✕</button>
            </div>

            {/* Quick Presets Bar */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--gs-text-secondary)', marginBottom: '6px', textTransform: 'uppercase' }}>
                Quick Presets:
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => applyPreset('ALL')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  ⭐ All Modules
                </button>
                <button type="button" onClick={() => applyPreset('TMS')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  🚚 TMS Specialist
                </button>
                <button type="button" onClick={() => applyPreset('WMS')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  🏭 WMS Specialist
                </button>
                <button type="button" onClick={() => applyPreset('FORWARDING')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  🚢 Freight Forwarding
                </button>
                <button type="button" onClick={() => applyPreset('CUSTOMS')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  📋 Customs Broker
                </button>
                <button type="button" onClick={() => applyPreset('FINANCE')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  💳 Finance & Billing
                </button>
                <button type="button" onClick={() => applyPreset('DRIVER')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px' }}>
                  📱 Driver Mobile
                </button>
                <button type="button" onClick={() => applyPreset('CLEAR')} className="gs-btn gs-btn-outline" style={{ fontSize: '11px', padding: '4px 10px', color: '#ef4444' }}>
                  Clear All
                </button>
              </div>
            </div>

            {/* Category Filter & Search */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <select
                className="gs-input"
                value={moduleModalCategory}
                onChange={e => setModuleModalCategory(e.target.value)}
                style={{ width: '220px', height: '36px', fontSize: '12px' }}
              >
                {moduleCategories.map(c => (
                  <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
                ))}
              </select>

              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gs-text-secondary)' }} />
                <input
                  type="text"
                  placeholder="Filter modules..."
                  value={moduleModalSearch}
                  onChange={e => setModuleModalSearch(e.target.value)}
                  className="gs-input"
                  style={{ paddingLeft: '32px', height: '36px', fontSize: '12px' }}
                />
              </div>
            </div>

            {/* Modules Checkbox Grid */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              border: '1px solid var(--gs-border-color)',
              borderRadius: '8px',
              padding: '12px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '8px',
              maxHeight: '380px'
            }}>
              {modalFilteredModules.map(m => {
                const isChecked = userSelectedModules.includes(m.code);
                return (
                  <label
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: isChecked ? 'rgba(37, 99, 235, 0.08)' : 'var(--gs-hover-bg)',
                      border: isChecked ? '1px solid var(--gs-primary-blue)' : '1px solid transparent',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '10px',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setUserSelectedModules(prev =>
                          isChecked ? prev.filter(c => c !== m.code) : [...prev, m.code]
                        );
                      }}
                      style={{ marginTop: '3px' }}
                    />
                    <div style={{ flex: 1, fontSize: '12px' }}>
                      <div style={{ fontWeight: 700, color: isChecked ? 'var(--gs-primary-blue)' : 'inherit' }}>
                        {m.name}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                        <code>{m.code}</code>
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--gs-text-secondary)', marginTop: '2px' }}>
                        {m.category}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div style={{
              marginTop: '16px',
              paddingTop: '14px',
              borderTop: '1px solid var(--gs-border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>
                Selected: <span style={{ color: 'var(--gs-primary-blue)', fontSize: '15px', fontWeight: 800 }}>{userSelectedModules.length}</span> of {allModules.length} Modules
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsModuleModalOpen(false)}
                  className="gs-btn gs-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveUserModules}
                  disabled={savingModules}
                  className="gs-btn gs-btn-primary"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={16} />
                  <span>{savingModules ? 'Saving...' : 'Save Module Access'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: ASSIGN ROLES TO USER */}
      {isUserRoleModalOpen && selectedUser && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div className="gs-card" style={{ width: '560px', maxWidth: '100%', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>Assign Roles to User</h3>
              <button onClick={() => setIsUserRoleModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '6px 10px' }}>✕</button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', marginBottom: '16px' }}>
              Select one or more RBAC roles for <strong>{selectedUser.username}</strong> ({selectedUser.company_name}):
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '300px', overflowY: 'auto', marginBottom: '20px', paddingRight: '4px' }}>
              {roles.map(r => {
                const isSelected = userSelectedRoleIds.includes(r.id);
                return (
                  <label
                    key={r.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'var(--gs-hover-bg)',
                      border: isSelected ? '1px solid var(--gs-primary-blue)' : '1px solid var(--gs-border-color)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {
                        setUserSelectedRoleIds(prev =>
                          isSelected ? prev.filter(id => id !== r.id) : [...prev, r.id]
                        );
                      }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>{r.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>
                        <code>{r.code}</code> • {r.permissions?.length || 0} Permissions
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setIsUserRoleModalOpen(false)} className="gs-btn gs-btn-outline">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveUserRoles}
                disabled={savingUserRoles}
                className="gs-btn gs-btn-primary"
              >
                {savingUserRoles ? 'Saving...' : 'Save Roles'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: CREATE / EDIT ROLE */}
      {isRoleModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div className="gs-card" style={{ width: '700px', maxWidth: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0 }}>
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create Custom Role'}
              </h3>
              <button onClick={() => setIsRoleModalOpen(false)} className="gs-btn gs-btn-outline" style={{ padding: '6px 10px' }}>✕</button>
            </div>

            <form onSubmit={handleSaveRole} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label className="gs-label">Role Display Name</label>
                <input
                  type="text"
                  className="gs-input"
                  value={roleForm.name}
                  onChange={e => setRoleForm({ ...roleForm, name: e.target.value })}
                  placeholder="e.g. Cross-Border Customs Auditor"
                  required
                />
              </div>

              <div>
                <label className="gs-label">Role Identifier Code</label>
                <input
                  type="text"
                  className="gs-input"
                  value={roleForm.code}
                  onChange={e => setRoleForm({ ...roleForm, code: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                  placeholder="e.g. CUSTOMS_AUDITOR"
                  disabled={!!editingRole?.is_system}
                  required
                />
              </div>

              <div>
                <label className="gs-label">Description</label>
                <textarea
                  className="gs-input"
                  rows={2}
                  value={roleForm.description}
                  onChange={e => setRoleForm({ ...roleForm, description: e.target.value })}
                  placeholder="Responsibilities and access scope..."
                />
              </div>

              {/* Permission Selection */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="gs-label" style={{ margin: 0 }}>
                    Granted Permissions:
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setRoleForm({ ...roleForm, permission_ids: permissions.map(p => p.id) })}
                      className="gs-btn gs-btn-outline"
                      style={{ fontSize: '11px', padding: '2px 8px' }}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleForm({ ...roleForm, permission_ids: [] })}
                      className="gs-btn gs-btn-outline"
                      style={{ fontSize: '11px', padding: '2px 8px' }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div style={{
                  maxHeight: '260px',
                  overflowY: 'auto',
                  border: '1px solid var(--gs-border-color)',
                  borderRadius: '8px',
                  padding: '10px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '6px'
                }}>
                  {permissions.map(p => {
                    const isSelected = roleForm.permission_ids.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '6px',
                          backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'var(--gs-hover-bg)',
                          border: isSelected ? '1px solid var(--gs-primary-blue)' : '1px solid transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '12px'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            setRoleForm(prev => ({
                              ...prev,
                              permission_ids: isSelected
                                ? prev.permission_ids.filter(id => id !== p.id)
                                : [...prev.permission_ids, p.id]
                            }));
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: '10px', color: 'var(--gs-text-secondary)' }}><code>{p.code}</code></div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setIsRoleModalOpen(false)} className="gs-btn gs-btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={savingRole} className="gs-btn gs-btn-primary">
                  {savingRole ? 'Saving...' : 'Save Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

