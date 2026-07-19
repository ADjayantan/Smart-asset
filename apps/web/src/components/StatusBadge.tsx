import type { AssetCondition } from "@asset-monitor/shared";
import { Icon, type IconName } from "./Icon";

export function StatusBadge({ condition }: { condition: AssetCondition }) {
  const icons: Record<AssetCondition, IconName> = {
    healthy: "check",
    warning: "warning",
    critical: "report",
    maintenance: "maintenance"
  };
  const labels: Record<AssetCondition, string> = {
    healthy: "Healthy",
    warning: "Warning",
    critical: "Critical",
    maintenance: "Maintenance"
  };

  return <span className={`status status-${condition}`}><Icon name={icons[condition]} size={13} />{labels[condition]}</span>;
}
