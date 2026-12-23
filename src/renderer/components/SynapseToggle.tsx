import React from 'react';

interface SynapseToggleProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export const SynapseToggle: React.FC<SynapseToggleProps> = ({ checked, disabled, onChange }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center disabled:opacity-40 ${
        checked
          ? 'bg-studio-accent justify-end shadow-[0_0_10px_rgba(245,158,11,0.45)]'
          : 'bg-[#2E2E2E] border border-[#444] justify-start'
      }`}
    >
      <span
        className={`w-3.5 h-3.5 rounded-full transition-transform ${
          checked ? 'bg-black' : 'bg-[#9A9A9A]'
        }`}
      />
    </button>
  );
};
