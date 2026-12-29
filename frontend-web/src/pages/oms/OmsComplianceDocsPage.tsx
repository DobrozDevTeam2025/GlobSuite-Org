import React, { useEffect, useState } from 'react';
import { ShieldAlert, FileText } from 'lucide-react';
import { omsApi } from './oms_api';

export const OmsComplianceDocsPage: React.FC = () => {
  const [holds, setHolds] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  useEffect(() => {
    Promise.all([omsApi.getComplianceHolds(), omsApi.getDocuments()]).then(([h, d]) => { setHolds(h); setDocs(d); });
  }, []);

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-xl border border-[#D9E1E8] flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-[#C0392B] text-white"><ShieldAlert className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl font-bold text-[#172B4D]">Trade Compliance Screening &amp; Trade Documents Vault</h1>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#C0392B]">Compliance &amp; Export Screening Holds</div>
          {holds.map((h) => (
            <div key={h.id} className="p-3 rounded bg-red-50/70 text-xs flex justify-between">
              <div><strong>{h.order_number}</strong> • {h.check_type}<div>{h.reason}</div></div>
              <span className="font-bold">{h.status}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-[#D9E1E8] p-4 space-y-2">
          <div className="font-bold text-[#123456] flex items-center gap-1.5"><FileText className="w-4 h-4" /> Trade &amp; Order Documents</div>
          {docs.map((d) => (
            <div key={d.id} className="p-3 rounded bg-[#F4F6F8] text-xs flex justify-between">
              <div><strong>{d.document_number}</strong> ({d.document_type}) • {d.order_number}</div>
              <span>Customer Share: {d.shared_with_customer ? 'Yes' : 'No'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
