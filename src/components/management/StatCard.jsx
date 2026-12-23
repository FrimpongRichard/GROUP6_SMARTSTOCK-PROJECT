import { ArrowDownRight, ArrowUpRight, AlertTriangle } from "lucide-react";

// Summary card used at the top of each management page.
// trend: "positive" | "negative" | "attention" | "neutral"
function StatCard({ icon: Icon, tone = "green", label, value, change, trend = "neutral", note }) {
  const TrendIcon =
    trend === "positive" ? ArrowUpRight : trend === "negative" ? ArrowDownRight : trend === "attention" ? AlertTriangle : null;

  return (
    <div className="mgmt-stat">
      <div className={`mgmt-stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <span className="mgmt-stat-label">{label}</span>
      <strong className="mgmt-stat-value">{value}</strong>
      <div className="mgmt-stat-foot">
        {change && (
          <span className={`mgmt-trend ${trend}`}>
            {TrendIcon && <TrendIcon size={13} />}
            {change}
          </span>
        )}
        {note && <small>{note}</small>}
      </div>
    </div>
  );
}

export default StatCard;
