import React, { useState } from 'react';
import { FileCode, Plus, CheckCircle2, Shield, ToggleLeft, ToggleRight, AlertTriangle } from 'lucide-react';
import { Rule, PriorityTier } from '../types';
import { api } from '../api';

interface RulesPoliciesViewProps {
  rules: Rule[];
  onRefreshRules: () => void;
}

export const RulesPoliciesView: React.FC<RulesPoliciesViewProps> = ({
  rules,
  onRefreshRules
}) => {
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newMitre, setNewMitre] = useState('T1059.001');
  const [newSeverity, setNewSeverity] = useState<PriorityTier>('High');
  const [newScore, setNewScore] = useState(85);
  const [newField, setNewField] = useState('process_name');
  const [newValue, setNewValue] = useState('mimikatz.exe');

  const handleToggle = async (rule: Rule) => {
    await api.updateRule(rule.id, { enabled: !rule.enabled });
    onRefreshRules();
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addRule({
      name: newRuleName,
      description: newRuleDesc,
      category: 'Process',
      severity: newSeverity,
      base_score: newScore,
      mitre_id: newMitre,
      enabled: true,
      condition: {
        field: newField,
        operator: 'contains',
        value: newValue
      }
    });
    setShowAddModal(false);
    onRefreshRules();
  };

  return (
    <div id="rules-view" className="flex-1 flex flex-col overflow-y-auto bg-[#0A0B10] p-6 select-text">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2.5 tracking-tight">
            <FileCode className="w-7 h-7 text-cyan-400" />
            <span>Detection Rules &amp; Policies</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Configurable heuristic and behavioral signature detection engine mapped to MITRE ATT&amp;CK framework.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center space-x-2 bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-lg transition-colors shadow-[0_0_12px_rgba(6,182,212,0.2)]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Rule</span>
        </button>
      </div>

      {/* Rules Table / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rules.map(rule => {
          return (
            <div
              key={rule.id}
              className={`bg-[#0D1117] border rounded-xl p-5 flex flex-col justify-between transition-colors ${
                rule.enabled ? 'border-slate-800 hover:border-slate-700' : 'border-slate-800/40 opacity-50'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-[10px] font-mono text-cyan-400 font-bold uppercase tracking-widest">{rule.id} • {rule.mitre_id}</span>
                    <h3 className="text-base font-bold text-white mt-0.5">{rule.name}</h3>
                  </div>

                  <button
                    onClick={() => handleToggle(rule)}
                    className="text-slate-500 hover:text-white transition-colors p-1"
                    title={rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                  >
                    {rule.enabled ? (
                      <ToggleRight className="w-6 h-6 text-green-400" />
                    ) : (
                      <ToggleLeft className="w-6 h-6 text-slate-600" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-slate-400 mb-4 leading-relaxed font-sans">
                  {rule.description}
                </p>

                <div className="bg-slate-900/60 p-3.5 rounded-lg border border-slate-800 font-mono text-xs space-y-1.5 text-slate-400">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Target Field:</span>
                    <span className="text-white font-semibold">{rule.condition.field}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Condition:</span>
                    <span className="text-cyan-400">{rule.condition.operator} &apos;{rule.condition.value}&apos;</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Base Anomaly Score:</span>
                    <span className="text-red-400 font-bold">{rule.base_score} / 100 ({rule.severity})</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Rule Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0D1117] border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Create New Detection Rule</h3>
            <form onSubmit={handleCreateRule} className="space-y-3.5 text-xs font-mono">
              <div>
                <label className="block text-slate-400 mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  value={newRuleName}
                  onChange={e => setNewRuleName(e.target.value)}
                  placeholder="e.g. Mimikatz Credential Tool Launch"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Description</label>
                <input
                  type="text"
                  required
                  value={newRuleDesc}
                  onChange={e => setNewRuleDesc(e.target.value)}
                  placeholder="Detects execution of known credential harvesting utility"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">MITRE ATT&CK ID</label>
                  <input
                    type="text"
                    value={newMitre}
                    onChange={e => setNewMitre(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={e => setNewSeverity(e.target.value as PriorityTier)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Condition Field</label>
                  <input
                    type="text"
                    value={newField}
                    onChange={e => setNewField(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Match Value</label>
                  <input
                    type="text"
                    value={newValue}
                    onChange={e => setNewValue(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-700 text-slate-400 hover:text-white rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-[#0A0B10] rounded-lg font-bold transition-colors"
                >
                  Add Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
