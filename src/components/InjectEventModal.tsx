import React, { useState } from 'react';
import { X, Send, Terminal } from 'lucide-react';
import { EventType } from '../types';

interface InjectEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInject: (event: any) => Promise<void>;
}

export const InjectEventModal: React.FC<InjectEventModalProps> = ({
  isOpen,
  onClose,
  onInject
}) => {
  if (!isOpen) return null;

  const [hostId, setHostId] = useState('SRV-PROD-09');
  const [eventType, setEventType] = useState<EventType>('Process Injection');
  const [processName, setProcessName] = useState('procdump.exe');
  const [parentProcess, setParentProcess] = useState('powershell.exe');
  const [user, setUser] = useState('CORP\\admin_svc');
  const [cmdLine, setCmdLine] = useState('procdump.exe -ma lsass.exe C:\\temp\\lsass.dmp');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onInject({
        host_id: hostId,
        event_type: eventType,
        process_name: processName,
        parent_process_name: parentProcess,
        user,
        timestamp: new Date().toISOString(),
        metadata: {
          command_line: cmdLine,
          raw_payload: `[MANUAL_INJECT] Process: ${processName} Cmd: ${cmdLine} User: ${user}`
        }
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-[#182028] border border-[#45474b] rounded-lg max-w-lg w-full p-6 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center border-b border-[#45474b]/40 pb-3">
          <div className="flex items-center space-x-2">
            <Terminal className="w-5 h-5 text-[#3081f7]" />
            <h3 className="text-base font-bold text-[#dae3ee]">Inject Simulated Forensic Event (POST /events)</h3>
          </div>
          <button onClick={onClose} className="text-[#8f9095] hover:text-[#dae3ee]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs font-mono">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#8f9095] mb-1">Target Host ID</label>
              <input
                type="text"
                required
                value={hostId}
                onChange={e => setHostId(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              />
            </div>
            <div>
              <label className="block text-[#8f9095] mb-1">Event Type</label>
              <select
                value={eventType}
                onChange={e => setEventType(e.target.value as EventType)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              >
                <option value="Process Injection">Process Injection</option>
                <option value="Process Launch">Process Launch</option>
                <option value="Failed Logon">Failed Logon</option>
                <option value="Successful Logon">Successful Logon</option>
                <option value="Network Connection">Network Connection</option>
                <option value="File Access">File Access</option>
                <option value="Privilege Escalation">Privilege Escalation</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#8f9095] mb-1">Process Name</label>
              <input
                type="text"
                required
                value={processName}
                onChange={e => setProcessName(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              />
            </div>
            <div>
              <label className="block text-[#8f9095] mb-1">Parent Process Name</label>
              <input
                type="text"
                value={parentProcess}
                onChange={e => setParentProcess(e.target.value)}
                className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#8f9095] mb-1">User Context</label>
            <input
              type="text"
              required
              value={user}
              onChange={e => setUser(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
            />
          </div>

          <div>
            <label className="block text-[#8f9095] mb-1">Command Line / Metadata</label>
            <textarea
              rows={2}
              value={cmdLine}
              onChange={e => setCmdLine(e.target.value)}
              className="w-full bg-[#0d1117] border border-[#45474b] rounded p-2 text-[#dae3ee]"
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
              disabled={submitting}
              className="px-4 py-1.5 bg-[#3081f7] hover:bg-[#2071e7] text-white rounded font-bold flex items-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Ingesting...' : 'Ingest to Pipeline'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
