import { useAccess } from '../../context/AccessContext';

// Bar across the full viewport width at the top of the screen. The colour tells you where you are:
// - Red:    localhost (always). Analytics is always untracked there: the server tags everything created from localhost as test data.
// - Orange: the live site with Dev mode on for you (Settings > Dev Mode): what you create there is untracked.
// Nothing is shown on the live site with Dev mode off.
export function DevModeLabel() {
  const { devModeActive } = useAccess();
  const isLocalhost = import.meta.env.DEV;
  if (!devModeActive && !isLocalhost) return null;
  const text = isLocalhost
    ? (devModeActive ? 'Localhost - Dev mode - analytics untracked' : 'Localhost - analytics untracked')
    : 'Dev mode - analytics untracked';
  return (
    <div className={`pointer-events-none fixed inset-x-0 top-0 z-[200] w-full py-[2px] text-center text-[11px] font-bold leading-[16px] text-white ${isLocalhost ? 'bg-[#d4183d]' : 'bg-[#e8710a]'}`}>
      {text}
    </div>
  );
}
