import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Network,
  Users,
  Plus,
  Building,
  UserCheck,
  FolderTree,
  X
} from 'lucide-react';

export const OrganizationPage: React.FC = () => {
  const { user } = useAuth();
  const [hierarchy, setHierarchy] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);

  // Forms
  const [empForm, setEmpForm] = useState({
    employee_code: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    job_title: '',
    department: 'Operations',
    date_of_joining: new Date().toISOString().split('T')[0],
    unit: '',
  });

  const [unitForm, setUnitForm] = useState({
    name: '',
    code: '',
    level: '',
    parent_unit: '',
  });

  const fetchData = async () => {
    try {
      const hRes = await apiClient.get('/organization/hierarchy/');
      setHierarchy(hRes.data);
      setLevels(hRes.data.levels || []);

      const empRes = await apiClient.get('/organization/employees/');
      setEmployees(empRes.data.results || empRes.data);

      const uRes = await apiClient.get('/organization/units/');
      setUnits(uRes.data.results || uRes.data);

      if (hRes.data.levels?.length > 0) {
        setUnitForm(prev => ({ ...prev, level: hRes.data.levels[0].id }));
      }
      if (uRes.data.length > 0) {
        setEmpForm(prev => ({ ...prev, unit: uRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...empForm };
      if (payload.unit) payload.unit = parseInt(payload.unit);
      await apiClient.post('/organization/employees/', payload);
      alert('Employee onboarded successfully!');
      setIsEmpModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to onboard employee');
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        name: unitForm.name,
        code: unitForm.code,
        level: parseInt(unitForm.level),
      };
      if (unitForm.parent_unit) payload.parent_unit = parseInt(unitForm.parent_unit);
      await apiClient.post('/organization/units/', payload);
      alert('Organization Unit created successfully!');
      setIsUnitModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to create unit');
    }
  };

  const renderUnitTree = (unit: any) => (
    <div key={unit.id} style={{ marginLeft: '24px', marginTop: '10px' }}>
      <div
        style={{
          padding: '10px 14px',
          borderRadius: '8px',
          backgroundColor: 'var(--gs-hover-bg)',
          border: '1px solid var(--gs-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          maxWidth: '450px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building size={16} color="var(--gs-primary-blue)" />
          <span style={{ fontWeight: 600, fontSize: '13px' }}>{unit.name}</span>
          <code style={{ fontSize: '11px', color: 'var(--gs-text-secondary)' }}>({unit.code})</code>
        </div>
        <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
          {unit.level_name} • {unit.employee_count} Staff
        </span>
      </div>
      {unit.children && unit.children.length > 0 && (
        <div style={{ borderLeft: '2px solid var(--gs-border)', marginLeft: '12px', marginTop: '6px' }}>
          {unit.children.map((ch: any) => renderUnitTree(ch))}
        </div>
      )}
    </div>
  );

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Loading Organization Structure...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Company Organization & Employees
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setIsUnitModalOpen(true)} className="gs-btn-secondary">
            <Plus size={16} /> Add Org Unit
          </button>
          <button onClick={() => setIsEmpModalOpen(true)} className="gs-btn-primary">
            <Plus size={16} /> Onboard Employee
          </button>
        </div>
      </div>

      {/* Grid: Hierarchy Tree vs Employee Roster */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
        {/* Structure Tree Card */}
        <div className="gs-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <FolderTree size={20} color="var(--gs-primary-blue)" />
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Organizational Tree</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {hierarchy?.units_tree?.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--gs-text-secondary)', padding: '16px', textAlign: 'center' }}>
                No units created yet. Click "Add Org Unit" to build your organization structure.
              </div>
            ) : (
              hierarchy?.units_tree?.map((u: any) => renderUnitTree(u))
            )}
          </div>
        </div>

        {/* Employee Roster Card */}
        <div className="gs-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--gs-border)' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 700 }}>Employee Directory ({employees.length})</h3>
          </div>

          <table className="gs-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee Code</th>
                <th>Job Title</th>
                <th>Unit / Branch</th>
                <th>Joined Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{emp.first_name} {emp.last_name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)' }}>{emp.email}</div>
                  </td>
                  <td><code>{emp.employee_code}</code></td>
                  <td>{emp.job_title}</td>
                  <td>{emp.unit_name || 'Corporate HQ'}</td>
                  <td>{emp.date_of_joining}</td>
                  <td>
                    <span className="gs-badge gs-badge-success">{emp.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal */}
      {isEmpModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Onboard New Employee</h2>
              <button onClick={() => setIsEmpModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>First Name *</label>
                  <input type="text" required value={empForm.first_name} onChange={e => setEmpForm({ ...empForm, first_name: e.target.value })} className="gs-input" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Last Name *</label>
                  <input type="text" required value={empForm.last_name} onChange={e => setEmpForm({ ...empForm, last_name: e.target.value })} className="gs-input" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Employee Code *</label>
                  <input type="text" required value={empForm.employee_code} onChange={e => setEmpForm({ ...empForm, employee_code: e.target.value })} className="gs-input" placeholder="EMP-2026-09" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Corporate Email *</label>
                  <input type="email" required value={empForm.email} onChange={e => setEmpForm({ ...empForm, email: e.target.value })} className="gs-input" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Job Title *</label>
                  <input type="text" required value={empForm.job_title} onChange={e => setEmpForm({ ...empForm, job_title: e.target.value })} className="gs-input" placeholder="Fleet Dispatcher" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Assigned Unit / Branch</label>
                  <select value={empForm.unit} onChange={e => setEmpForm({ ...empForm, unit: e.target.value })} className="gs-input">
                    <option value="">Corporate HQ</option>
                    {units.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.level_name})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setIsEmpModalOpen(false)} className="gs-btn-secondary">Cancel</button>
                <button type="submit" className="gs-btn-primary">Onboard Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Unit Modal */}
      {isUnitModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 60 }}>
          <div className="gs-card" style={{ width: '100%', maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 800 }}>Create Organization Unit</h2>
              <button onClick={() => setIsUnitModalOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gs-text-secondary)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateUnit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Unit Name *</label>
                <input type="text" required value={unitForm.name} onChange={e => setUnitForm({ ...unitForm, name: e.target.value })} className="gs-input" placeholder="Northern Dispatch Hub" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Unit Code *</label>
                  <input type="text" required value={unitForm.code} onChange={e => setUnitForm({ ...unitForm, code: e.target.value })} className="gs-input" placeholder="UNIT-NORTH-01" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Hierarchy Tier Level *</label>
                  <select value={unitForm.level} onChange={e => setUnitForm({ ...unitForm, level: e.target.value })} className="gs-input" required>
                    {levels.map(l => (
                      <option key={l.id} value={l.id}>L{l.level_order}: {l.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Parent Organization Node</label>
                <select value={unitForm.parent_unit} onChange={e => setUnitForm({ ...unitForm, parent_unit: e.target.value })} className="gs-input">
                  <option value="">None (Top-Level Root Unit)</option>
                  {units.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.level_name})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                <button type="button" onClick={() => setIsUnitModalOpen(false)} className="gs-btn-secondary">Cancel</button>
                <button type="submit" className="gs-btn-primary">Create Unit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

