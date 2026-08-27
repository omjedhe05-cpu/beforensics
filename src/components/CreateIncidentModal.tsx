import React, { useState } from 'react';
import { X, Plus, AlertCircle } from 'lucide-react';

interface CreateIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (incident: any) => void;
}

export const CreateIncidentModal: React.FC<CreateIncidentModalProps> = ({
  isOpen,
  onClose,
  onSubmit
}) => {
  if (!isOpen) return null;

  const [title, setTitle] = useState('');
  const [targetHost, setTargetHost] = useState('SRV-PROD-09');
  const [severity, setSeverity] = useState('Critical');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      title,
      targetHost,
      severity,
      description,
      createdAt: new Date().toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
      <div className="bg-[#182028] border border-[#45474b] rounded-lg max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center border-b border-[#45474b]/40 pb-3">
          <h3 className="text-base font-bold text-[#dae3ee]">Create Forensics Incident Case</h3>
          <button onClick={onClose} className="text-[#8f9095] hover:text-[#dae3ee]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs font-mono">
          <div>
            <label className="block text-[#8f9095] mb-1">Incident Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. LSASS Process Injection on Domain Controller"
              className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee] focus:outline-none focus:border-[#3081f7]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#8f9095] mb-1">Target Host</label>
              <select
                value={targetHost}
                onChange={e => setTargetHost(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              >
                <option value="SRV-PROD-09">SRV-PROD-09</option>
                <option value="SRV-DC-01">SRV-DC-01</option>
                <option value="SRV-DB-MASTER">SRV-DB-MASTER</option>
                <option value="WKSTN-4492">WKSTN-4492</option>
              </select>
            </div>
            <div>
              <label className="block text-[#8f9095] mb-1">Severity</label>
              <select
                value={severity}
                onChange={e => setSeverity(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              >
                <option value="Critical">Critical (P1)</option>
                <option value="High">High (P2)</option>
                <option value="Medium">Medium (P3)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[#8f9095] mb-1">Initial Forensic Notes</label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Summarize initial telemetry findings and memory acquisition objectives..."
              className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee] focus:outline-none focus:border-[#3081f7]"
            ></textarea>
          </div>

          <div className="pt-3 flex justify-end space-x-2 border-t border-[#45474b]/30">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 border border-[#45474b] text-[#8f9095] hover:text-[#dae3ee] rounded"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#3081f7] hover:bg-[#2071e7] text-white rounded font-bold"
            >
              Open Incident
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
