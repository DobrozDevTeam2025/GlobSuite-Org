import React, { useState, useEffect } from 'react';
import { apiClient } from '../../api/client';
import {
  GitFork,
  ChevronDown,
  ChevronRight,
  Building2,
  Package,
  KeyRound,
  Search,
  CheckCircle2,
  AlertTriangle,
  FolderOpen,
  Folder
} from 'lucide-react';

interface TreeNode {
  id: number;
  name: string;
  code: string;
  company_type: string;
  company_type_name: string;
  distribution_level: number;
  status: string;
  active_licenses: number;
  expired_licenses: number;
  products: { product__code: string; product__name: string }[];
  children: TreeNode[];
}

export const DistributionTreePage: React.FC = () => {
  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

  const fetchTree = async () => {
    try {
      const res = await apiClient.get('/companies/tree/');
      setTreeData(res.data.tree || []);

      // Auto expand root nodes
      const initialExpanded: Record<number, boolean> = {};
      const expandAll = (nodes: TreeNode[]) => {
        nodes.forEach(n => {
          initialExpanded[n.id] = true;
          if (n.children && n.children.length > 0) {
            expandAll(n.children);
          }
        });
      };
      expandAll(res.data.tree || []);
      setExpandedNodes(initialExpanded);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, []);

  const toggleExpand = (id: number) => {
    setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<number, boolean> = {};
    const traverse = (nodes: TreeNode[]) => {
      nodes.forEach(n => {
        next[n.id] = true;
        if (n.children) traverse(n.children);
      });
    };
    traverse(treeData);
    setExpandedNodes(next);
  };

  const collapseAll = () => {
    setExpandedNodes({});
  };

  const renderNode = (node: TreeNode, depth: number = 0) => {
    const isExpanded = expandedNodes[node.id];
    const hasChildren = node.children && node.children.length > 0;
    const matchesSearch = searchTerm === '' ||
      node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.company_type_name.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch && !hasChildren) return null;

    return (
      <div key={node.id} style={{ marginLeft: `${depth * 28}px`, marginBottom: '12px' }}>
        <div
          className="gs-card"
          style={{
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderLeft: `4px solid ${
              node.distribution_level === 0 ? '#142B4A' :
              node.distribution_level === 1 ? '#2563EB' :
              node.distribution_level === 2 ? '#3B82F6' : '#0D9488'
            }`,
            backgroundColor: 'var(--gs-card-bg)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(node.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--gs-text-secondary)' }}
              >
                {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
              </button>
            ) : (
              <div style={{ width: '26px' }} />
            )}

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '15px', fontWeight: 700 }}>{node.name}</span>
                <span className="gs-badge gs-badge-info" style={{ fontSize: '11px' }}>
                  Level {node.distribution_level}: {node.company_type_name}
                </span>
                <span className={`gs-badge ${node.status === 'active' ? 'gs-badge-success' : 'gs-badge-warning'}`} style={{ fontSize: '11px' }}>
                  {node.status}
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--gs-text-secondary)', marginTop: '4px' }}>
                Reg ID: <code>{node.code}</code> • Direct Sub-Branches: {node.children.length}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            {/* Products Badges */}
            <div style={{ display: 'flex', gap: '6px' }}>
              {(node.products || []).map((p, idx) => (
                <span key={idx} style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: 'var(--gs-hover-bg)', border: '1px solid var(--gs-border)', fontSize: '11px', fontWeight: 600 }}>
                  <Package size={11} style={{ display: 'inline', marginRight: '4px' }} /> {p.product__code}
                </span>
              ))}
            </div>

            {/* License Stats */}
            <div style={{ fontSize: '13px', fontWeight: 600 }}>
              <span style={{ color: '#16A34A' }}>{node.active_licenses} Active</span>
              {node.expired_licenses > 0 && (
                <span style={{ color: '#DC2626', marginLeft: '8px' }}>({node.expired_licenses} Expired)</span>
              )}
            </div>
          </div>
        </div>

        {/* Children Recursion */}
        {hasChildren && isExpanded && (
          <div style={{ marginTop: '10px', borderLeft: '2px dashed var(--gs-border)', marginLeft: '12px' }}>
            {node.children.map(ch => renderNode(ch, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.5px' }}>
            Multi-Tier Distribution Hierarchy
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={expandAll} className="gs-btn-secondary" style={{ fontSize: '13px' }}>
            Expand All
          </button>
          <button onClick={collapseAll} className="gs-btn-secondary" style={{ fontSize: '13px' }}>
            Collapse All
          </button>
        </div>
      </div>

      {/* Search Filter Bar */}
      <div className="gs-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <Search size={18} color="var(--gs-text-secondary)" />
        <input
          type="text"
          className="gs-input"
          placeholder="Filter tree by company name, registration code, or tier..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ border: 'none', backgroundColor: 'transparent', padding: '4px' }}
        />
      </div>

      {/* Tree View */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px' }}>Loading distribution tree...</div>
      ) : (
        <div>{treeData.map(rootNode => renderNode(rootNode, 0))}</div>
      )}
    </div>
  );
};

